import type { Config, Context } from "@netlify/functions";
import { getDatabase } from "@netlify/database";
import crypto from "node:crypto";
import {
  ensureSelectTables,
  getCurrentUser,
  jsonResponse,
  sendSelectEmail,
  sha256String,
  verifyPassword,
} from "./_lib/auth.mts";

const CADENCE_ADMIN_URL = "https://cadenceclinical-admin.netlify.app";

function getBaseOrigin(req: Request): string {
  const u = new URL(req.url);
  const proto = req.headers.get("x-forwarded-proto") || u.protocol.replace(":", "");
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || u.host;
  return `${proto}://${host}`;
}

export default async (req: Request, _context: Context) => {
  if (req.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);
  await ensureSelectTables();
  const user = await getCurrentUser(req);
  if (!user) return jsonResponse({ error: "Unauthorized" }, 401);

  const db = getDatabase();
  const url = new URL(req.url);
  const path = url.pathname;
  const origin = getBaseOrigin(req);

  try {
    // =========================================================================
    // 1. CADENCE e-SIGN (21 CFR Part 11-Ready Re-Auth: CDA Counter-Sign, SFQ Sign-Off, SQV Waiver)
    // =========================================================================
    if (path === "/api/esign") {
      const body = (await req.json()) as Record<string, string>;
      const recordType = String(body.recordType || "").trim(); // CDA_SPONSOR_COUNTERSIGN | SFQ_APPROVAL | SQV_WAIVER_APPROVAL
      const studyId = String(body.studyId || "").trim();
      const studyCode = String(body.studyCode || "STUDY").trim();
      const recordId = String(body.recordId || "").trim();
      const enteredEmail = String(body.email || "").trim().toLowerCase();
      const enteredPassword = String(body.password || "");
      const signerRole = String(body.signerRole || user.functionalTitle || "Sponsor Signatory").trim();
      const signatureMeaning = String(body.signatureMeaning || "Sponsor Electronic Approval").trim();
      const docContent = String(body.docContent || `${studyCode}:${recordType}:${recordId}`);

      if (!enteredEmail || !enteredPassword) {
        return jsonResponse({ error: "Cadence e-Sign (21 CFR §11.200) requires both Email ID and Password re-authentication." }, 400);
      }
      if (enteredEmail !== user.email.toLowerCase()) {
        return jsonResponse({ error: `Identity mismatch: signed in as ${user.email}, cannot execute signature for ${enteredEmail} (21 CFR §11.100).` }, 403);
      }
      if (recordType === "SQV_WAIVER_APPROVAL" && !user.canApproveSqvWaiver) {
        return jsonResponse({ error: "Governance Restriction: Only designated Sponsor SQV Waiver Approvers may authorize Remote or Waived Qualification Visits." }, 403);
      }

      const uRows = await db.sql`SELECT password_hash FROM users WHERE id = ${user.id} LIMIT 1`;
      const storedHash = String((uRows[0] as Record<string, unknown>)?.password_hash || "");
      let verified = verifyPassword(enteredPassword, storedHash);

      if (!verified) {
        try {
          const ssoResp = await fetch(`${CADENCE_ADMIN_URL}/api/auth/login`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ email: enteredEmail, password: enteredPassword }),
          });
          if (ssoResp.ok) verified = true;
        } catch { /* ignore */ }
      }

      if (!verified) {
        return jsonResponse({ error: "Cadence e-Sign re-authentication failed: invalid password (21 CFR §11.200)." }, 401);
      }

      const sigId = "cesign-" + crypto.randomUUID();
      const docSha256 = sha256String(docContent);
      const printedName = `${user.firstName} ${user.lastName}`.trim();
      const signedAtUtc = new Date().toISOString();

      await db.sql`
        INSERT INTO cadence_esign_audit_log (
          id, study_id, study_code, record_type, record_id, doc_sha256,
          signer_printed_name, signer_email, signer_role, signature_meaning, auth_method, signed_at_utc
        ) VALUES (
          ${sigId}, ${studyId}, ${studyCode}, ${recordType}, ${recordId}, ${docSha256},
          ${printedName}, ${user.email}, ${signerRole}, ${signatureMeaning},
          ${"Cadence e-Sign Dual-Component Re-Auth (21 CFR 11.200)"}, ${signedAtUtc}
        )
      `;

      // If Sponsor Counter-Signed CDA -> automatically email PI the Protocol Synopsis + Electronic Questionnaire Link!
      let autoDispatchedSynopsis = false;
      if (recordType === "CDA_SPONSOR_COUNTERSIGN" && body.piEmail && body.portalToken) {
        const portalLink = `${origin}/portal.html?token=${encodeURIComponent(body.portalToken)}&step=sfq`;
        const pixelUrl = `${origin}/api/public/pi-portal?action=pixel&token=${encodeURIComponent(body.portalToken)}`;
        await sendSelectEmail({
          to: body.piEmail,
          subject: `[${studyCode}] Fully Executed CDA + Confidential Protocol Synopsis & Site Feasibility Questionnaire`,
          html: `
            <div style="font-family:Inter,Arial,sans-serif;max-width:620px;color:#0f172a;">
              <h2 style="color:#0b1528;">Mutual CDA Fully Executed — Protocol Synopsis &amp; Feasibility Questionnaire Unlocked</h2>
              <p>Dear Investigator,</p>
              <p>${printedName} (${signerRole}) has counter-signed your Confidentiality Disclosure Agreement via <strong>Cadence e-Sign</strong> (Cert <code>${sigId}</code>).</p>
              <p>You may now review the confidential <strong>${studyCode} Protocol Synopsis</strong> and complete the electronic <strong>Site Feasibility Questionnaire</strong> directly at your secure link below:</p>
              <p style="margin:20px 0;">
                <a href="${portalLink}" style="background:#059669;color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:700;">Open Protocol Synopsis &amp; Electronic Questionnaire &rarr;</a>
              </p>
              <img src="${pixelUrl}" width="1" height="1" alt="" style="display:block;" />
            </div>
          `,
        });
        autoDispatchedSynopsis = true;
      }

      return jsonResponse({
        ok: true,
        autoDispatchedSynopsis,
        signature: {
          id: sigId,
          recordType,
          printedName,
          email: user.email,
          role: signerRole,
          meaning: signatureMeaning,
          docSha256,
          signedAtUtc,
        },
      }, 201);
    }

    // =========================================================================
    // 2. CRM OUTREACH DISPATCHER (Interest Campaign, CDA Send, SQV Poll Send)
    // =========================================================================
    if (path === "/api/outreach") {
      const body = (await req.json()) as {
        studyId: string;
        studyCode: string;
        campaignType: "interest" | "cda" | "synopsis_sfq" | "sqv_poll";
        subject: string;
        messageBody: string;
        recipients: { siteId: string; piName: string; piEmail: string; portalToken?: string }[];
      };

      const dispatched: { siteId: string; token: string; emailSent: boolean }[] = [];
      for (const rec of body.recipients || []) {
        const token = rec.portalToken || ("pitok_" + crypto.randomBytes(16).toString("base64url"));
        await db.sql`
          INSERT INTO pi_portal_tokens (token, study_id, site_id, pi_email)
          VALUES (${token}, ${body.studyId}, ${rec.siteId}, ${rec.piEmail})
          ON CONFLICT (token) DO NOTHING
        `;

        const portalUrl = `${origin}/portal.html?token=${encodeURIComponent(token)}&step=${encodeURIComponent(body.campaignType)}`;
        const declineUrl = `${origin}/portal.html?token=${encodeURIComponent(token)}&step=decline`;
        const pixelUrl = `${origin}/api/public/pi-portal?action=pixel&token=${encodeURIComponent(token)}`;

        const ctaLabel =
          body.campaignType === "interest"
            ? "Yes, I Am Interested — Review & Sign CDA for Synopsis →"
            : body.campaignType === "cda"
            ? "Review & Sign CDA via Cadence e-Sign →"
            : body.campaignType === "synopsis_sfq"
            ? "Review Protocol Synopsis & Complete Feasibility Questionnaire →"
            : "Select Preferred Qualification Visit (SQV) Date & Time →";

        const mailRes = await sendSelectEmail({
          to: rec.piEmail,
          subject: body.subject || `[${body.studyCode}] Clinical Trial Investigator Opportunity`,
          html: `
            <div style="font-family:Inter,Arial,sans-serif;max-width:640px;color:#0f172a;line-height:1.55;">
              <p style="font-size:11px;font-weight:700;color:#059669;letter-spacing:0.06em;">CADENCE CLINICAL · PODIUM SELECT</p>
              <div style="white-space:pre-wrap;">${body.messageBody.replace(/\{\{PI_NAME\}\}/g, rec.piName)}</div>
              <div style="margin:22px 0;display:flex;gap:12px;flex-wrap:wrap;">
                <a href="${portalUrl}" style="background:#059669;color:#ffffff;padding:12px 18px;border-radius:8px;text-decoration:none;font-weight:700;">${ctaLabel}</a>
                <a href="${declineUrl}" style="background:#f1f5f9;color:#475569;padding:12px 16px;border-radius:8px;text-decoration:none;font-weight:600;">Unable to Participate / Decline</a>
              </div>
              <img src="${pixelUrl}" width="1" height="1" alt="" style="display:block;" />
            </div>
          `,
        });

        dispatched.push({ siteId: rec.siteId, token, emailSent: mailRes.sent });
      }

      return jsonResponse({ ok: true, dispatched });
    }

    return jsonResponse({ error: "Not found" }, 404);
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : "Outreach / e-Sign error" }, 500);
  }
};

export const config: Config = {
  path: ["/api/esign", "/api/outreach"],
};
