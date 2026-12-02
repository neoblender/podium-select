import type { Config, Context } from "@netlify/functions";
import Anthropic from "@anthropic-ai/sdk";
import { ensureSelectTables, getCurrentUser, jsonResponse } from "./_lib/auth.mts";

function extractJson(rawText: string): Record<string, unknown> {
  const trimmed = rawText.trim();
  const fence = /```(?:json)?\s*([\s\S]*?)```/i.exec(trimmed);
  const cand = fence ? fence[1].trim() : trimmed;
  const first = cand.indexOf("{");
  const last = cand.lastIndexOf("}");
  if (first === -1 || last <= first) throw new Error("AI did not return valid JSON.");
  return JSON.parse(cand.slice(first, last + 1)) as Record<string, unknown>;
}

export default async (req: Request, _context: Context) => {
  if (req.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);
  await ensureSelectTables();
  const user = await getCurrentUser(req);
  if (!user) return jsonResponse({ error: "Unauthorized" }, 401);

  if (!Netlify.env.get("ANTHROPIC_API_KEY") && !Netlify.env.get("ANTHROPIC_BASE_URL")) {
    return jsonResponse({ aiPowered: false, error: "Netlify AI Gateway not configured yet." }, 503);
  }

  try {
    const body = (await req.json()) as {
      mode?: "draft_interest_email" | "generate_sfq" | "propose_sqv_slots";
      payload?: Record<string, unknown>;
    };
    const mode = body.mode;
    const payload = body.payload || {};
    const anthropic = new Anthropic();
    const encoder = new TextEncoder();

    let statusLabel = "Claude Opus 5.5 Feasibility Advisor is working...";
    let systemPrompt = "";

    if (mode === "draft_interest_email") {
      statusLabel = "Claude Opus 5.5 is drafting a high-response Investigator Trial Interest Outreach Email...";
      systemPrompt = [
        "You are an elite Clinical Operations & Site Engagement Lead (Claude Opus 5.5).",
        "Draft a concise, scientifically compelling, non-coercive GCP-compliant Investigator Trial Interest Email inviting a Principal Investigator ({{PI_NAME}}) to evaluate interest in the trial without disclosing confidential non-public compound details prior to CDA.",
        "Return ONLY valid JSON: {\"subject\":\"...\",\"body\":\"Dear {{PI_NAME}},\\n\\n...\"}",
      ].join("\n");
    } else if (mode === "generate_sfq") {
      statusLabel = "Claude Opus 5.5 is building a weighted (1–3 Criticality) Site Feasibility Questionnaire from your Protocol & Sponsor Q&A...";
      systemPrompt = [
        "You are an elite Global Site Feasibility Architect (Claude Opus 5.5).",
        "Based on the Protocol Synopsis and the Sponsor Capability Q&A answers, generate 8 structured multiple-choice Site Feasibility Questionnaire (SFQ) items spanning: Clinical Expertise, Equipment & Pharmacy, Patient Population, Internal Staff/IRB Resources, and Competing Trials.",
        "Assign each question a recommended criticality weight from 1 (Standard) to 3 (Critical / Knock-Out).",
        "Return ONLY valid JSON matching:",
        '{"questions":[{"id":"sfq_1","category":"Clinical Expertise|Equipment & Pharmacy|Patient Population|Internal Staff & IRB|Competing Trials","question":"...","criticality":3,"options":[{"label":"Strong capability","points":100},{"label":"Moderate capability","points":65},{"label":"Lacks capability","points":0,"knockout":true}]}]}',
      ].join("\n");
    } else if (mode === "propose_sqv_slots") {
      statusLabel = "Claude Opus 5.5 Scheduling Agent is aligning CRA availability & proposing 4 SQV poll slots...";
      systemPrompt = [
        "You are an AI Clinical Visit Scheduling Coordinator.",
        "Given the CRA's availability window and the site's city/country and SQV modality (On-Site vs Remote Video), propose 4 realistic 2-hour date/time polling slots over the next 2–3 weeks.",
        "Return ONLY valid JSON: {\"slots\":[\"Tue Dec 15, 2026 · 09:30–11:30 Local\",\"Thu Dec 17, 2026 · 13:00–15:00 Local\",\"Mon Dec 21, 2026 · 10:00–12:00 Local\",\"Wed Dec 23, 2026 · 14:00–16:00 Local\"]}",
      ].join("\n");
    } else {
      return jsonResponse({ error: "Invalid mode" }, 400);
    }

    const readable = new ReadableStream({
      async start(controller) {
        const send = (o: Record<string, unknown>) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(o)}\n\n`));
        send({ type: "status", message: statusLabel });
        try {
          const stream = anthropic.messages.stream({
            model: "claude-opus-5-5",
            max_tokens: 3200,
            system: systemPrompt,
            messages: [{ role: "user", content: JSON.stringify(payload).slice(0, 70000) }],
          });
          let full = "";
          for await (const ev of stream) {
            if (ev.type === "content_block_delta" && ev.delta.type === "text_delta") full += ev.delta.text;
          }
          send({ type: "result", aiPowered: true, result: extractJson(full) });
          controller.close();
        } catch (err) {
          send({ type: "fallback", aiPowered: false, reason: err instanceof Error ? err.message : "AI unavailable" });
          controller.close();
        }
      },
    });

    return new Response(readable, {
      status: 200,
      headers: { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-cache" },
    });
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : "AI Select error" }, 500);
  }
};

export const config: Config = {
  path: "/api/ai/select",
  method: ["POST"],
};
