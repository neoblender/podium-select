import type { Config, Context } from "@netlify/functions";
import { getDatabase } from "@netlify/database";
import crypto from "node:crypto";
import { ensureSelectTables, jsonResponse, sendSelectEmail, sha256String } from "./_lib/auth.mts";

// 1x1 Transparent GIF for HubSpot-style Email Open Tracking
const TRANSPARENT_GIF = Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64");

function computeWeightedScore(questions: Record<string, unknown>[], answers: Record<string, string>) {
  let earned = 0;
  let maxPossible = 0;
  let criticalKnockout = false;

  for (const q of questions) {
    const qid = String(q.id || "");
    const weight = Number(q.criticality) || 2; // 1, 2, or 3
    maxPossible += weight * 100;
    const ans = String(answers[qid] || "");
    const opts = (Array.isArray(q.options) ? q.options : []) as { label: string; points: number; knockout?: boolean }[];
    const matched = opts.find((o) => o.label === ans) || opts[0];
    const pts = matched ? Number(matched.points || 0) : 50;
    if (matched && matched.knockout && weight === 3) criticalKnockout = true;
    earned += weight * pts;
  }

  const pct = maxPossible > 0 ? Math.round(earned / (maxPossible / 100)) : 0;
  const tier = criticalKnockout || pct < 55 ? "Red" : pct >= 78 ? "Green" : "Yellow";
  return { scorePct: pct, tier, criticalKnockout };
}

export default async (req: Request, _context: Context) => {
  await ensureSelectTables();
  const db = getDatabase();
  const url = new URL(req.url);
  const action = (url.searchParams.get("action") || "").trim();
  const token = (url.searchParams.get("token") || "").trim();

  // 1. 1x1 Tracking Pixel Handler
  if (req.method === "GET" && action === "pixel") {
    if (token) {
      try {
        const tRows = await db.sql`
          UPDATE pi_portal_tokens
          SET open_count = open_count + 1, last_opened_at = NOW()
          WHERE token = ${token}
          RETURNING study_id, site_id, open_count
        `;
        if (tRows && tRows.length > 0) {
          const { study_id, site_id, open_count } = tRows[0] as Record<string, unknown>;
          const sRows = await db.sql`SELECT payload FROM feasibility_studies WHERE id = ${String(study_id)} LIMIT 1`;
          if (sRows && sRows.length > 0) {
            const p = typeof sRows[0].payload === "string" ? JSON.parse(sRows[0].payload) : sRows[0].payload;
            const site = (p.sites || []).find((x: Record<string, unknown>) => x.id === site_id);
            if (site) {
              site.emailTelemetry = site.emailTelemetry || {};
              site.emailTelemetry.status = "Opened";
              site.emailTelemetry.openCount = Number(open_count) || 1;
              site.emailTelemetry.lastOpenedAt = new Date().toISOString();
              await db.sql`UPDATE feasibility_studies SET payload = ${JSON.stringify(p)}::jsonb, updated_at = NOW() WHERE id = ${String(study_id)}`;
            }
          }
        }
      } catch { /* ignore pixel errors */ }
    }
    return new Response(TRANSPARENT_GIF, {
      status: 200,
      headers: { "content-type": "image/gif", "cache-control": "no-store, no-cache, must-revalidate" },
    });
  }

  try {
    // 2. Load Sanitized PI Portal Context
    if (req.method === "GET") {
      if (!token) return jsonResponse({ error: "Missing investigator portal token." }, 400);
      const tRows = await db.sql`SELECT * FROM pi_portal_tokens WHERE token = ${token} LIMIT 1`;
      if (!tRows || tRows.length === 0) return jsonResponse({ error: "Invalid or expired PI invitation link." }, 404);
      const tr = tRows[0] as Record<string, unknown>;
      const sRows = await db.sql`SELECT id, code, sponsor, payload FROM feasibility_studies WHERE id = ${String(tr.study_id)} LIMIT 1`;
      if (!sRows || sRows.length === 0) return jsonResponse({ error: "Study not found." }, 404);

      const study = typeof sRows[0].payload === "string" ? JSON.parse(sRows[0].payload) : sRows[0].payload;
      const site = (study.sites || []).find((x: Record<string, unknown>) => x.id === tr.site_id);
      if (!site) return jsonResponse({ error: "Site record not found." }, 404);

      site.emailTelemetry = site.emailTelemetry || {};
      site.emailTelemetry.status = "Clicked Portal";
      site.emailTelemetry.lastClickedAt = new Date().toISOString();
      await db.sql`UPDATE feasibility_studies SET payload = ${JSON.stringify(study)}::jsonb WHERE id = ${String(tr.study_id)}`;

      const cdaFullyExecuted = Boolean(site.cda?.piSigned && site.cda?.sponsorCounterSigned);

      return jsonResponse({
        studyId: study.id,
        studyCode: study.code,
        acronym: study.acronym,
        sponsor: study.sponsor,
        phase: study.phase,
        indication: study.indication,
        site: {
          id: site.id,
          piFirstName: site.piFirstName,
          piLastName: site.piLastName,
          institution: site.institution,
          piEmail: site.piEmail,
          stage: site.stage,
          cda: site.cda || {},
          sfqCompleted: Boolean(site.sfqCompleted),
          sqv: site.sqv || {},
        },
        cdaText: study.cdaTemplateText || "",
        // Confidentiality Gate: Synopsis & Questionnaire ONLY exposed after Mutual CDA is executed!
        synopsisText: cdaFullyExecuted ? study.synopsisText || "" : null,
        questionnaire: cdaFullyExecuted && study.questionnaire?.approved ? study.questionnaire : null,
      });
    }

    // 3. Handle PI Interactive Submissions (Interest, Decline, PI CDA e-Sign, Questionnaire Submit, SQV Poll Pick)
    if (req.method === "POST") {
      const body = (await req.json()) as Record<string, unknown>;
      const tok = String(body.token || token).trim();
      const stepAction = String(body.action || "").trim();

      const tRows = await db.sql`SELECT * FROM pi_portal_tokens WHERE token = ${tok} LIMIT 1`;
      if (!tRows || tRows.length === 0) return jsonResponse({ error: "Invalid PI portal token." }, 404);
      const tr = tRows[0] as Record<string, unknown>;
      const studyId = String(tr.study_id);

      const sRows = await db.sql`SELECT payload FROM feasibility_studies WHERE id = ${studyId} LIMIT 1`;
      if (!sRows || sRows.length === 0) return jsonResponse({ error: "Study not found." }, 404);
      const study = typeof sRows[0].payload === "string" ? JSON.parse(sRows[0].payload) : sRows[0].payload;
      const site = (study.sites || []).find((x: Record<string, unknown>) => x.id === tr.site_id);
      if (!site) return jsonResponse({ error: "Site not found." }, 404);

      const piFull = `Dr. ${site.piFirstName} ${site.piLastName} (${site.institution})`;
      let notifHeadline = "";
      let notifDetail = "";

      if (stepAction === "interest_yes") {
        site.stage = "3. CDA Sent";
        site.interestResponse = "Interested — Requested CDA & Synopsis";
        site.cda = site.cda || {};
        site.cda.sentAt = new Date().toISOString();
        notifHeadline = `${piFull} responded INTERESTED in ${study.code}!`;
        notifDetail = "AI Agent automatically presented Mutual CDA via Cadence e-Sign.";
      } else if (stepAction === "decline") {
        site.stage = "Declined";
        site.emailTelemetry = { ...(site.emailTelemetry || {}), status: "Declined" };
        site.interestResponse = `Declined: ${String(body.reason || "Competing trial / capacity")}`;
        notifHeadline = `${piFull} declined participation in ${study.code}.`;
        notifDetail = site.interestResponse;
      } else if (stepAction === "pi_sign_cda") {
        const printedName = String(body.printedName || `${site.piFirstName} ${site.piLastName}`).trim();
        const title = String(body.title || "Principal Investigator").trim();
        const sigId = "cesign-pi-" + crypto.randomUUID();
        const docHash = sha256String(String(study.cdaTemplateText || study.code));
        const nowIso = new Date().toISOString();

        await db.sql`
          INSERT INTO cadence_esign_audit_log (
            id, study_id, study_code, record_type, record_id, doc_sha256,
            signer_printed_name, signer_email, signer_role, signature_meaning, auth_method, signed_at_utc
          ) VALUES (
            ${sigId}, ${studyId}, ${study.code}, ${"CDA_PI"}, ${site.id}, ${docHash},
            ${printedName}, ${site.piEmail}, ${title}, ${"Investigator / Institution Confidentiality Execution"},
            ${"PI Unique Token + Identity Attestation (Cadence e-Sign)"}, ${nowIso}
          )
        `;

        site.cda = {
          ...(site.cda || {}),
          piSigned: true,
          piSignedBy: printedName,
          piSignedAt: nowIso,
          piCertId: sigId,
          docSha256: docHash,
        };
        site.stage = "3. CDA Sent"; // Ready for Sponsor Counter-Sign to complete Stage 4
        notifHeadline = `🔏 CDA Signed by ${piFull} — Sponsor Counter-Signature Required!`;
        notifDetail = `Log in to Podium Select to counter-sign via Cadence e-Sign so the AI Agent releases the ${study.code} Synopsis & Questionnaire.`;

        // Alert Sponsor CDA Signatory via email if configured
        if (study.cdaSignatoryEmail) {
          await sendSelectEmail({
            to: study.cdaSignatoryEmail,
            subject: `[Action Required] Counter-Sign CDA for ${piFull} — Study ${study.code}`,
            html: `<p><strong>${piFull}</strong> has executed the Confidentiality Disclosure Agreement via <strong>Cadence e-Sign</strong>.</p><p>Please log into <strong>Podium Select</strong> to counter-sign; upon counter-signature, the AI Agent will automatically deliver the Protocol Synopsis and Feasibility Questionnaire.</p>`,
          });
        }
      } else if (stepAction === "submit_sfq") {
        const answers = (body.answers || {}) as Record<string, string>;
        const qs = (study.questionnaire?.questions || []) as Record<string, unknown>[];
        const scored = computeWeightedScore(qs, answers);
        site.sfqCompleted = true;
        site.sfqAnswers = answers;
        site.sfqSubmittedAt = new Date().toISOString();
        site.feasibilityScore = scored.scorePct;
        site.feasibilityTier = scored.tier; // Green | Yellow | Red
        site.stage = "6. Questionnaire Completed";
        notifHeadline = `📊 Questionnaire Submitted by ${piFull} — Score: ${scored.scorePct}% (${scored.tier.toUpperCase()})`;
        notifDetail = `Ready for Site Qualifier review in ${study.code}.`;
      } else if (stepAction === "select_sqv_slot") {
        const chosenSlot = String(body.slot || "").trim();
        site.sqv = {
          ...(site.sqv || {}),
          confirmedSlot: chosenSlot,
          scheduledAt: new Date().toISOString(),
        };
        site.stage = "7. Qualification Visit Scheduled";
        notifHeadline = `📅 SQV Slot Confirmed by ${piFull}: ${chosenSlot}`;
        notifDetail = `CRA ${site.sqv.assignedCra || "Lead CRA"} aligned (${site.sqv.modality || "On-Site"} SQV).`;
      } else {
        return jsonResponse({ error: "Unknown portal action." }, 400);
      }

      await db.sql`UPDATE feasibility_studies SET payload = ${JSON.stringify(study)}::jsonb, updated_at = NOW() WHERE id = ${studyId}`;
      await db.sql`
        INSERT INTO select_notifications (id, study_id, study_code, site_id, event_type, headline, detail)
        VALUES (${"ntf-" + crypto.randomUUID()}, ${studyId}, ${study.code}, ${site.id}, ${stepAction}, ${notifHeadline}, ${notifDetail})
      `;

      return jsonResponse({ ok: true, site });
    }

    return jsonResponse({ error: "Method not allowed" }, 405);
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : "PI Portal error" }, 500);
  }
};

export const config: Config = {
  path: "/api/public/pi-portal",
};
