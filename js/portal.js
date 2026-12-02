/* ============================================================================
 * Podium Select — External Principal Investigator Self-Service Portal
 * Supports both Cloud (/api/public/pi-portal) and Local Preview (localStorage)
 * ============================================================================ */
(function () {
  const LS_STUDIES = "podium_select_studies_v1";
  const LS_NOTIFS = "podium_select_notifs_v1";

  function esc(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function computeLocalScore(questions, answers) {
    let earned = 0;
    let maxPossible = 0;
    let knockout = false;
    (questions || []).forEach((q) => {
      const w = Number(q.criticality) || 2;
      maxPossible += w * 100;
      const ans = answers[q.id];
      const matched = (q.options || []).find((o) => o.label === ans) || q.options[0];
      const pts = matched ? Number(matched.points || 0) : 50;
      if (matched && matched.knockout && w === 3) knockout = true;
      earned += w * pts;
    });
    const pct = maxPossible > 0 ? Math.round(earned / (maxPossible / 100)) : 0;
    const tier = knockout || pct < 55 ? "Red" : pct >= 78 ? "Green" : "Yellow";
    return { scorePct: pct, tier };
  }

  function loadLocalByToken(token) {
    let studies = [];
    try {
      studies = JSON.parse(localStorage.getItem(LS_STUDIES) || "null") || window.PSEL_SAMPLES || [];
    } catch (_e) {
      studies = window.PSEL_SAMPLES || [];
    }
    for (const st of studies) {
      const site = (st.sites || []).find((s) => s.portalToken === token || s.id === token);
      if (site) {
        site.emailTelemetry = site.emailTelemetry || {};
        site.emailTelemetry.status = "Opened";
        site.emailTelemetry.openCount = Number(site.emailTelemetry.openCount || 0) + 1;
        site.emailTelemetry.lastOpenedAt = new Date().toISOString();
        localStorage.setItem(LS_STUDIES, JSON.stringify(studies));
        const cdaDone = Boolean(site.cda?.piSigned && site.cda?.sponsorCounterSigned);
        return {
          mode: "local",
          studiesRef: studies,
          studyRef: st,
          siteRef: site,
          data: {
            studyId: st.id,
            studyCode: st.code,
            acronym: st.acronym,
            sponsor: st.sponsor,
            phase: st.phase,
            indication: st.indication,
            site,
            cdaText: st.cdaTemplateText,
            synopsisText: cdaDone ? st.synopsisText : null,
            questionnaire: cdaDone && st.questionnaire?.approved ? st.questionnaire : null,
          },
        };
      }
    }
    return null;
  }

  function addLocalNotif(studyCode, headline, detail) {
    try {
      const list = JSON.parse(localStorage.getItem(LS_NOTIFS) || "[]");
      list.unshift({
        id: "ntf_" + Date.now().toString(36),
        study_code: studyCode,
        headline,
        detail,
        unread: true,
        created_at: new Date().toISOString(),
      });
      localStorage.setItem(LS_NOTIFS, JSON.stringify(list));
    } catch (_e) { /* ignore */ }
  }

  async function loadPortalContext(token) {
    try {
      const res = await fetch(`/api/public/pi-portal?token=${encodeURIComponent(token)}`);
      if (res.ok && (res.headers.get("content-type") || "").includes("application/json")) {
        return { mode: "cloud", data: await res.json() };
      }
    } catch (_e) { /* fallback to local */ }
    return loadLocalByToken(token);
  }

  async function submitPortalAction(ctx, token, payload) {
    if (ctx.mode === "cloud") {
      const res = await fetch("/api/public/pi-portal", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token, ...payload }),
      });
      if (!res.ok) throw new Error("Submission failed.");
      return;
    }

    // Local preview mutation
    const st = ctx.studyRef;
    const site = ctx.siteRef;
    const piName = `Dr. ${site.piFirstName} ${site.piLastName} (${site.institution})`;

    if (payload.action === "interest_yes") {
      site.stage = "3. CDA Sent";
      site.interestResponse = "Interested — Requested CDA & Synopsis";
      site.cda = { ...(site.cda || {}), sentAt: new Date().toISOString() };
      addLocalNotif(st.code, `${piName} responded INTERESTED in ${st.code}!`, "Mutual CDA presented via Cadence e-Sign.");
    } else if (payload.action === "decline") {
      site.stage = "Declined";
      site.emailTelemetry = { ...(site.emailTelemetry || {}), status: "Declined" };
      site.interestResponse = `Declined: ${payload.reason || "Capacity / Competing trial"}`;
      addLocalNotif(st.code, `${piName} declined participation in ${st.code}.`, site.interestResponse);
    } else if (payload.action === "pi_sign_cda") {
      site.cda = {
        ...(site.cda || {}),
        piSigned: true,
        piSignedBy: payload.printedName,
        piSignedAt: new Date().toISOString(),
        piCertId: "cesign-pi-" + Date.now().toString(36),
        sponsorCounterSigned: false,
      };
      site.stage = "3. CDA Sent";
      site.interestResponse = "Signed CDA — Awaiting Sponsor Counter-Signature!";
      addLocalNotif(st.code, `🔏 CDA Signed by ${piName} — Counter-Sign Required!`, "Counter-sign in Podium Select to release Synopsis & SFQ.");
    } else if (payload.action === "submit_sfq") {
      const scored = computeLocalScore(st.questionnaire?.questions || [], payload.answers || {});
      site.sfqCompleted = true;
      site.sfqAnswers = payload.answers;
      site.feasibilityScore = scored.scorePct;
      site.feasibilityTier = scored.tier;
      site.stage = "6. Questionnaire Completed";
      addLocalNotif(st.code, `📊 SFQ Completed by ${piName} — ${scored.scorePct}% (${scored.tier.toUpperCase()})`, "Ready for Site Qualifier review.");
    } else if (payload.action === "select_sqv_slot") {
      site.sqv = { ...(site.sqv || {}), confirmedSlot: payload.slot };
      site.stage = "7. Qualification Visit Scheduled";
      addLocalNotif(st.code, `📅 SQV Slot Confirmed by ${piName}: ${payload.slot}`, `CRA: ${site.sqv.assignedCra || "Assigned CRA"}`);
    }

    localStorage.setItem(LS_STUDIES, JSON.stringify(ctx.studiesRef));
  }

  async function render() {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("token") || "pitok_demo_onc_108";
    const root = document.getElementById("portalRoot");
    const ctx = await loadPortalContext(token);

    if (!ctx || !ctx.data) {
      root.innerHTML = `<div class="panel"><div class="panel-body"><h2>Invalid or Expired Investigator Link</h2><p>Please contact the Sponsor Feasibility Team for a refreshed invitation.</p></div></div>`;
      return;
    }

    const d = ctx.data;
    const site = d.site;
    document.getElementById("portalStudyTag").textContent = `${d.studyCode} (${d.acronym || d.phase}) · ${d.sponsor}`;

    const cdaPiSigned = Boolean(site.cda?.piSigned);
    const cdaFullySigned = Boolean(site.cda?.piSigned && site.cda?.sponsorCounterSigned);
    const hasSqvPoll = Array.isArray(site.sqv?.proposedSlots) && site.sqv.proposedSlots.length > 0 && !site.sqv.confirmedSlot;

    let bodyHtml = "";

    if (site.stage === "Declined") {
      bodyHtml = `
        <div class="panel"><div class="panel-body">
          <h2>Response Recorded — Thank You</h2>
          <p>We have recorded that <strong>${esc(site.institution)}</strong> is unable to participate in <strong>${esc(d.studyCode)}</strong> at this time (${esc(site.interestResponse)}).</p>
        </div></div>
      `;
    } else if (!cdaPiSigned && (site.stage.startsWith("0.") || site.stage.startsWith("1.") || site.stage.startsWith("2."))) {
      // STEP 1: INTEREST CONFIRMATION CHECKBOX / FORM
      bodyHtml = `
        <div class="panel">
          <div class="panel-header">
            <div>
              <h2>Step 1 of 4: Confirm Trial Interest — Study ${esc(d.studyCode)} (${esc(d.acronym || "")})</h2>
              <p>Principal Investigator: <strong>Dr. ${esc(site.piFirstName)} ${esc(site.piLastName)}</strong> · ${esc(site.institution)}</p>
            </div>
          </div>
          <div class="panel-body">
            <p><strong>Sponsor:</strong> ${esc(d.sponsor)} &nbsp;|&nbsp; <strong>Phase:</strong> ${esc(d.phase)} &nbsp;|&nbsp; <strong>Indication:</strong> ${esc(d.indication)}</p>
            <form id="interestForm" style="margin-top:16px;">
              <label style="display:flex;gap:10px;align-items:flex-start;padding:14px;background:#ecfdf5;border:1.5px solid #10b981;border-radius:10px;cursor:pointer;margin-bottom:14px;">
                <input type="checkbox" id="chkInterested" checked style="margin-top:4px;" />
                <span><strong>Yes — I am interested in evaluating ${esc(d.studyCode)}</strong> and wish to review &amp; electronically sign the Mutual Confidentiality Disclosure Agreement (CDA) via <strong>Cadence e-Sign</strong> to receive the Protocol Synopsis and Feasibility Questionnaire.</span>
              </label>
              <div style="display:flex;gap:10px;flex-wrap:wrap;">
                <button type="submit" class="btn btn-primary">Proceed to Mutual CDA (Cadence e-Sign) &rarr;</button>
                <button type="button" id="btnDeclineTrial" class="btn btn-outline">Not Interested / Decline</button>
              </div>
            </form>
          </div>
        </div>
      `;
    } else if (!cdaPiSigned) {
      // STEP 2: CADENCE e-SIGN CDA BY PI
      bodyHtml = `
        <div class="panel">
          <div class="panel-header">
            <div>
              <h2>Step 2 of 4: Review &amp; Execute Mutual CDA via Cadence e-Sign</h2>
              <p>21 CFR Part 11–Ready Electronic Execution · Study ${esc(d.studyCode)}</p>
            </div>
          </div>
          <div class="panel-body">
            <div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;padding:14px;white-space:pre-wrap;font-size:13px;margin-bottom:16px;">${esc(d.cdaText)}</div>
            <form id="piCdaForm">
              <div class="grid-2">
                <label class="field"><span>Investigator Printed Name (21 CFR §11.50)</span><input type="text" id="piSignName" value="Dr. ${esc(site.piFirstName)} ${esc(site.piLastName)}" required /></label>
                <label class="field"><span>Title &amp; Institution</span><input type="text" id="piSignTitle" value="Principal Investigator — ${esc(site.institution)}" required /></label>
              </div>
              <label style="display:flex;gap:8px;align-items:flex-start;font-size:12.5px;margin:10px 0 14px;">
                <input type="checkbox" required style="margin-top:3px;" />
                <span>Pursuant to 21 CFR Part 11, I execute this Confidentiality Disclosure Agreement electronically and confirm my authority to receive confidential study materials.</span>
              </label>
              <button type="submit" class="btn btn-primary">✍️ Sign CDA via Cadence e-Sign &amp; Alert Sponsor Signatory &rarr;</button>
            </form>
          </div>
        </div>
      `;
    } else if (!cdaFullySigned) {
      // AWAITING SPONSOR COUNTER-SIGN
      bodyHtml = `
        <div class="panel">
          <div class="panel-body" style="text-align:center;padding:34px 24px;">
            <div style="font-size:36px;margin-bottom:8px;">🔏</div>
            <h2>CDA Signed by Investigator — Sponsor Signatory Alerted!</h2>
            <p style="color:#475569;max-width:560px;margin:8px auto 0;">
              Your signature (<code>${esc(site.cda?.piCertId || "Recorded")}</code>) has been logged in <strong>Cadence e-Sign</strong> and an automatic alert has been sent to <strong>${esc(d.sponsor)}</strong> for counter-signature. The moment the Sponsor counter-signs, you will automatically receive the <strong>Protocol Synopsis</strong> and <strong>Electronic Feasibility Questionnaire</strong>.
            </p>
          </div>
        </div>
      `;
    } else if (!site.sfqCompleted && d.questionnaire) {
      // STEP 3: PROTOCOL SYNOPSIS + ELECTRONIC FEASIBILITY QUESTIONNAIRE
      bodyHtml = `
        <div class="panel" style="margin-bottom:18px;">
          <div class="panel-header">
            <div>
              <h2>📘 Confidential Protocol Synopsis — ${esc(d.studyCode)} (${esc(d.acronym || "")})</h2>
              <p>Unlocked following Dual-Executed Mutual CDA (PI Cert <code>${esc(site.cda.piCertId)}</code> · Sponsor Cert <code>${esc(site.cda.sponsorCertId)}</code>)</p>
            </div>
          </div>
          <div class="panel-body">
            <div style="background:#f0fdf4;border:1px solid #86efac;border-radius:8px;padding:14px;white-space:pre-wrap;font-size:13px;">${esc(d.synopsisText || "")}</div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-header">
            <div>
              <h2>📋 Electronic Site Feasibility Questionnaire (v${esc(d.questionnaire.version)})</h2>
              <p>Approved by ${esc(d.questionnaire.approvedBy)} · Please answer all ${d.questionnaire.questions.length} capability questions below.</p>
            </div>
          </div>
          <div class="panel-body">
            <form id="sfqForm">
              ${(d.questionnaire.questions || [])
                .map(
                  (q, idx) => `
                <div style="border:1px solid #e2e8f0;border-radius:10px;padding:14px;margin-bottom:12px;">
                  <div style="font-size:11px;font-weight:700;color:#2563eb;margin-bottom:4px;">Q${idx + 1} &middot; ${esc(q.category)}</div>
                  <div style="font-weight:600;font-size:14px;margin-bottom:8px;">${esc(q.question)}</div>
                  ${(q.options || [])
                    .map(
                      (opt, oIdx) => `
                    <label style="display:flex;gap:8px;align-items:center;font-size:13px;padding:5px 0;cursor:pointer;">
                      <input type="radio" name="ans_${esc(q.id)}" value="${esc(opt.label)}" ${oIdx === 0 ? "required" : ""} />
                      <span>${esc(opt.label)}</span>
                    </label>
                  `
                    )
                    .join("")}
                </div>
              `
                )
                .join("")}
              <button type="submit" class="btn btn-primary">Submit Completed Feasibility Questionnaire &rarr;</button>
            </form>
          </div>
        </div>
      `;
    } else if (hasSqvPoll) {
      // STEP 4: CRA AVAILABILITY POLLING TOOL FOR QUALIFICATION VISIT
      bodyHtml = `
        <div class="panel">
          <div class="panel-header">
            <div>
              <h2>📅 Step 4 of 4: Schedule Site Qualification Visit (SQV)</h2>
              <p>Congratulations — <strong>${esc(site.institution)}</strong> has been selected for a <strong>${esc(site.sqv.modality || "On-Site")} Qualification Visit</strong> with ${esc(site.sqv.assignedCra || "Lead CRA")}.</p>
            </div>
          </div>
          <div class="panel-body">
            <p style="font-size:13px;color:#475569;">Please select your preferred date &amp; time from the CRA-aligned availability options below:</p>
            <form id="sqvPollForm">
              ${site.sqv.proposedSlots
                .map(
                  (slot, idx) => `
                <label style="display:flex;gap:10px;align-items:center;padding:12px 14px;border:1px solid #cbd5e1;border-radius:9px;margin-bottom:8px;cursor:pointer;background:#ffffff;">
                  <input type="radio" name="sqvSlot" value="${esc(slot)}" ${idx === 0 ? "checked" : ""} />
                  <strong>${esc(slot)} (${esc(site.sqv.modality || "On-Site")} SQV)</strong>
                </label>
              `
                )
                .join("")}
              <button type="submit" class="btn btn-primary" style="margin-top:8px;">Confirm Qualification Visit Date &amp; Time &rarr;</button>
            </form>
          </div>
        </div>
      `;
    } else {
      bodyHtml = `
        <div class="panel">
          <div class="panel-body" style="text-align:center;padding:32px;">
            <div style="font-size:36px;margin-bottom:8px;">✅</div>
            <h2>Investigator Feasibility Status: ${esc(site.stage)}</h2>
            <p style="color:#475569;">Thank you, Dr. ${esc(site.piLastName)}. All current investigator actions for <strong>${esc(d.studyCode)}</strong> are up to date.${site.sqv?.confirmedSlot ? `<br/><strong>Confirmed SQV:</strong> ${esc(site.sqv.confirmedSlot)} (${esc(site.sqv.modality || "On-Site")})` : ""}</p>
          </div>
        </div>
      `;
    }

    root.innerHTML = bodyHtml;

    root.querySelector("#interestForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!document.getElementById("chkInterested").checked) return;
      await submitPortalAction(ctx, token, { action: "interest_yes" });
      render();
    });

    root.querySelector("#btnDeclineTrial")?.addEventListener("click", async () => {
      const reason = window.prompt("Optional brief reason (e.g., competing trial, staffing capacity):", "Competing trial in same line of therapy");
      if (reason === null) return;
      await submitPortalAction(ctx, token, { action: "decline", reason });
      render();
    });

    root.querySelector("#piCdaForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      await submitPortalAction(ctx, token, {
        action: "pi_sign_cda",
        printedName: document.getElementById("piSignName").value.trim(),
        title: document.getElementById("piSignTitle").value.trim(),
      });
      render();
    });

    root.querySelector("#sfqForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const answers = {};
      (d.questionnaire.questions || []).forEach((q) => {
        const sel = root.querySelector(`input[name="ans_${q.id}"]:checked`);
        if (sel) answers[q.id] = sel.value;
      });
      await submitPortalAction(ctx, token, { action: "submit_sfq", answers });
      render();
    });

    root.querySelector("#sqvPollForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const sel = root.querySelector('input[name="sqvSlot"]:checked');
      if (!sel) return;
      await submitPortalAction(ctx, token, { action: "select_sqv_slot", slot: sel.value });
      render();
    });
  }

  document.addEventListener("DOMContentLoaded", render);
})();
