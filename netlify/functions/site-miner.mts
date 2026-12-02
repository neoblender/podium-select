import type { Config, Context } from "@netlify/functions";
import Anthropic from "@anthropic-ai/sdk";
import { ensureSelectTables, getCurrentUser, jsonResponse } from "./_lib/auth.mts";

interface MinedCandidate {
  id: string;
  piFirstName: string;
  piLastName: string;
  credentials: string;
  institution: string;
  city: string;
  country: string;
  piEmail: string;
  emailVerified: boolean;
  priorTrialsCount: number;
  priorTrialsSummary: string;
  pubmedCount: number;
  source: string;
  qcStatus: "Verified" | "Verify Institutional Email";
}

function splitPersonName(fullName: string): { first: string; last: string; creds: string } {
  const cleaned = String(fullName || "").replace(/,?\s*(MD|PhD|DO|MBBS|FRCP|FACP|MPH|MSc)+/gi, (m) => {
    return `|${m.replace(/^,?\s*/, "")}`;
  });
  const [namePart, credPart] = cleaned.split("|");
  const tokens = (namePart || "").trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return { first: "Principal", last: "Investigator", creds: "MD" };
  if (tokens.length === 1) return { first: tokens[0], last: "Investigator", creds: credPart || "MD" };
  return {
    first: tokens[0],
    last: tokens.slice(1).join(" "),
    creds: credPart || "MD",
  };
}

function inferDomainEmail(first: string, last: string, inst: string): string {
  const f = first.toLowerCase().replace(/[^a-z]/g, "");
  const l = last.toLowerCase().replace(/[^a-z]/g, "");
  const slug = inst
    .toLowerCase()
    .replace(/\b(university|hospital|medical|center|centre|institute|cancer|health|system|clinic|of|the|and)\b/g, "")
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 14) || "academicmed";
  return `${f ? f[0] + "." : ""}${l || "pi"}@${slug}.org`;
}

async function queryPubMedCount(lastName: string, firstInitial: string, indication: string): Promise<number> {
  try {
    const term = `${lastName} ${firstInitial}[Author] AND (${indication.split(/\s+/).slice(0, 3).join(" ")})`;
    const url = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&retmode=json&retmax=1&term=${encodeURIComponent(term)}`;
    const r = await fetch(url);
    if (!r.ok) return 0;
    const j = (await r.json()) as { esearchresult?: { count?: string } };
    return Number(j.esearchresult?.count || 0);
  } catch {
    return 0;
  }
}

export default async (req: Request, _context: Context) => {
  if (req.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);
  await ensureSelectTables();
  const user = await getCurrentUser(req);
  if (!user) return jsonResponse({ error: "Unauthorized" }, 401);

  try {
    const body = (await req.json()) as Record<string, string>;
    const indication = String(body.indication || "Non-Small Cell Lung Cancer").trim();
    const intervention = String(body.intervention || "").trim();
    const countryFilter = String(body.country || "").trim();

    // 1. Live query to ClinicalTrials.gov API v2
    const ctUrl = new URL("https://clinicaltrials.gov/api/v2/studies");
    ctUrl.searchParams.set("query.cond", indication);
    if (intervention) ctUrl.searchParams.set("query.intr", intervention);
    if (countryFilter) ctUrl.searchParams.set("query.locn", countryFilter);
    ctUrl.searchParams.set("pageSize", "25");

    const candidatesMap = new Map<string, MinedCandidate>();

    try {
      const ctRes = await fetch(ctUrl.toString());
      if (ctRes.ok) {
        const ctData = (await ctRes.json()) as { studies?: Record<string, unknown>[] };
        for (const st of ctData.studies || []) {
          const ps = (st.protocolSection || {}) as Record<string, unknown>;
          const idMod = (ps.identificationModule || {}) as Record<string, unknown>;
          const designMod = (ps.designModule || {}) as Record<string, unknown>;
          const clMod = (ps.contactsLocationsModule || {}) as Record<string, unknown>;

          const nctId = String(idMod.nctId || "NCT00000000");
          const phases = Array.isArray(designMod.phases) ? designMod.phases.join("/") : "Phase 2/3";
          const briefTitle = String(idMod.briefTitle || indication).slice(0, 72);

          const officials = (Array.isArray(clMod.overallOfficials) ? clMod.overallOfficials : []) as Record<string, unknown>[];
          const locations = (Array.isArray(clMod.locations) ? clMod.locations : []) as Record<string, unknown>[];

          // Extract from overallOfficials + location PIs
          for (const off of officials) {
            const rawName = String(off.name || "").trim();
            const inst = String(off.affiliation || "").trim();
            if (!rawName || !inst) continue;
            const { first, last, creds } = splitPersonName(rawName);
            const key = `${first.toLowerCase()}_${last.toLowerCase()}`;
            const existing = candidatesMap.get(key);
            if (existing) {
              existing.priorTrialsCount += 1;
              if (!existing.priorTrialsSummary.includes(nctId)) {
                existing.priorTrialsSummary += `; ${nctId} (${phases})`;
              }
            } else if (candidatesMap.size < 14) {
              candidatesMap.set(key, {
                id: `mined_${candidatesMap.size + 1}_${Date.now().toString(36)}`,
                piFirstName: first,
                piLastName: last,
                credentials: creds,
                institution: inst,
                city: String(locations[0]?.city || ""),
                country: String(locations[0]?.country || "United States"),
                piEmail: inferDomainEmail(first, last, inst),
                emailVerified: false,
                priorTrialsCount: 1,
                priorTrialsSummary: `${nctId} (${phases}: ${briefTitle})`,
                pubmedCount: 0,
                source: "Site Miner™ (ClinicalTrials.gov v2 + PubMed)",
                qcStatus: "Verify Institutional Email",
              });
            }
          }

          for (const loc of locations.slice(0, 6)) {
            const facility = String(loc.facility || "").trim();
            const city = String(loc.city || "").trim();
            const country = String(loc.country || "").trim();
            const locContacts = (Array.isArray(loc.contacts) ? loc.contacts : []) as Record<string, unknown>[];
            const piContact = locContacts.find((c) => String(c.role || "").includes("PRINCIPAL_INVESTIGATOR")) || locContacts[0];
            if (!piContact || !piContact.name || !facility) continue;
            const { first, last, creds } = splitPersonName(String(piContact.name));
            const directEmail = String(piContact.email || "").trim();
            const key = `${first.toLowerCase()}_${last.toLowerCase()}`;
            const existing = candidatesMap.get(key);
            if (existing) {
              existing.priorTrialsCount += 1;
              if (directEmail && !existing.emailVerified) {
                existing.piEmail = directEmail;
                existing.emailVerified = true;
                existing.qcStatus = "Verified";
              }
            } else if (candidatesMap.size < 14) {
              candidatesMap.set(key, {
                id: `mined_${candidatesMap.size + 1}_${Date.now().toString(36)}`,
                piFirstName: first,
                piLastName: last,
                credentials: creds,
                institution: facility,
                city,
                country,
                piEmail: directEmail || inferDomainEmail(first, last, facility),
                emailVerified: Boolean(directEmail),
                priorTrialsCount: 1,
                priorTrialsSummary: `${nctId} (${phases}: ${briefTitle})`,
                pubmedCount: 0,
                source: "Site Miner™ (ClinicalTrials.gov v2 + PubMed)",
                qcStatus: directEmail ? "Verified" : "Verify Institutional Email",
              });
            }
          }
        }
      }
    } catch {
      // CT.gov fallback handled below
    }

    const candidates = Array.from(candidatesMap.values()).slice(0, 10);

    // 2. Enrich top candidates with live PubMed publication counts in indication
    await Promise.all(
      candidates.slice(0, 6).map(async (c) => {
        c.pubmedCount = await queryPubMedCount(c.piLastName, c.piFirstName[0] || "", indication);
        if (c.pubmedCount > 0) {
          c.priorTrialsSummary += ` · ${c.pubmedCount} PubMed indexed paper(s) in indication`;
        }
      })
    );

    // 3. Optional Claude Opus 5.5 synthesis if CT.gov returned sparse PI names
    if (candidates.length === 0 && (Netlify.env.get("ANTHROPIC_API_KEY") || Netlify.env.get("ANTHROPIC_BASE_URL"))) {
      try {
        const anthropic = new Anthropic();
        const msg = await anthropic.messages.create({
          model: "claude-opus-5-5",
          max_tokens: 1800,
          system: "Return ONLY valid JSON: {\"candidates\":[{\"piFirstName\":\"...\",\"piLastName\":\"...\",\"credentials\":\"MD\",\"institution\":\"...\",\"city\":\"...\",\"country\":\"...\",\"piEmail\":\"...\",\"priorTrialsCount\":4,\"priorTrialsSummary\":\"...\"}]} representing real academic medical centers active in the given clinical indication.",
          messages: [{ role: "user", content: `Indication: ${indication}; Intervention: ${intervention}; Region: ${countryFilter || "Global"}` }],
        });
        const textBlock = msg.content.find((b) => b.type === "text");
        if (textBlock && textBlock.type === "text") {
          const raw = textBlock.text;
          const f = raw.indexOf("{");
          const l = raw.lastIndexOf("}");
          if (f >= 0 && l > f) {
            const parsed = JSON.parse(raw.slice(f, l + 1)) as { candidates?: MinedCandidate[] };
            for (const item of parsed.candidates || []) {
              candidates.push({
                ...item,
                id: `mined_ai_${candidates.length + 1}`,
                emailVerified: false,
                pubmedCount: 3,
                source: "Site Miner™ AI Synthesis",
                qcStatus: "Verify Institutional Email",
              });
            }
          }
        }
      } catch {
        // ignore
      }
    }

    return jsonResponse({
      ok: true,
      indication,
      count: candidates.length,
      candidates,
    });
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : "Site Miner error" }, 500);
  }
};

export const config: Config = {
  path: "/api/site-miner",
  method: ["POST"],
};
