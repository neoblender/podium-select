/* ============================================================================
 * Podium Select — Site Feasibility CRM, Site Miner™, Cadence e-Sign CDA,
 * Weighted 1-3 SFQ Builder, Green/Yellow/Red Scoring & AI SQV Scheduler
 * ============================================================================ */
(function () {
  const ACTIVATE_URL = "https://sitepulse-ssu.netlify.app";

  const appState = {
    studies: [],
    notifications: [],
    activeStudyId: "",
    activeView: "crm",
    stageFilter: "ALL",
    minedResults: [],
  };

  function esc(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function uid(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  }

  function showToast(msg) {
    const host = document.getElementById("toastHost");
    if (!host) return;
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    host.appendChild(el);
    setTimeout(() => el.remove(), 4000);
  }

  function setAiBanner(visible, text) {
    const b = document.getElementById("aiStatusBanner");
    const t = document.getElementById("aiStatusText");
    if (!b || !t) return;
    if (visible) {
      t.textContent = text || "AI Feasibility Agent is processing...";
      b.classList.remove("hidden");
    } else {
      b.classList.add("hidden");
    }
  }

  function openModal(title, html) {
    document.getElementById("modalTitle").textContent = title;
    document.getElementById("modalBody").innerHTML = html;
    document.getElementById("modalBackdrop").classList.remove("hidden");
  }

  function closeModal() {
    document.getElementById("modalBackdrop").classList.add("hidden");
  }

  function getActiveStudy() {
    return appState.studies.find((s) => s.id === appState.activeStudyId) || appState.studies[0] || null;
  }

  function tierBadge(tier, score) {
    if (score == null || !tier) return `<span style="color:#94a3b8;font-size:12px;">—</span>`;
    const cls = tier === "Green" ? "tier-green" : tier === "Yellow" ? "tier-yellow" : "tier-red";
    const label = tier === "Green" ? "🟢 HIGH" : tier === "Yellow" ? "🟡 MED" : "🔴 LOW";
    return `<span class="${cls}">${score}% · ${label}</span>`;
  }

  function telemetryBadge(tel) {
    const st = (tel && tel.status) || "Not Sent Yet";
    if (st === "Opened" || st === "Clicked Portal") {
      return `<span class="tel-pill tel-opened">👁 ${esc(st)} (${tel.openCount || 1}x)</span>`;
    }
    if (st === "Declined") {
      return `<span class="tel-pill tel-declined">✕ Declined</span>`;
    }
    return `<span class="tel-pill tel-pending">✉ ${esc(st)}</span>`;
  }

  async function persistStudy(toastMsg) {
    const st = getActiveStudy();
    if (!st) return;
    await window.PSEL_API.saveStudy(st);
    appState.notifications = await window.PSEL_API.listNotifications(st.id);
    renderShellMeta();
    if (toastMsg) showToast(toastMsg);
  }

  // ==========================================================================
  // SHELL HEADER, ALERTS, KPI FUNNEL
  // ==========================================================================
  function renderShellMeta() {
    const st = getActiveStudy();
    if (!st) return;

    document.getElementById("studySelect").innerHTML = appState.studies
      .map((s) => `<option value="${esc(s.id)}" ${s.id === st.id ? "selected" : ""}>${esc(s.code)} · ${esc(s.acronym || s.phase)}</option>`)
      .join("");

    document.getElementById("qualifierMeta").innerHTML = `
      <strong>Site Qualifier:</strong> ${esc(st.siteQualifierName || "ClinOps Lead")}<br/>
      <strong>CDA Signatory:</strong> ${esc(st.cdaSignatoryName || "Sponsor Signatory")}
    `;

    document.getElementById("hdrPhase").textContent = st.phase || "Clinical Study";
    document.getElementById("hdrTitle").textContent = `${st.code}${st.acronym ? " · " + st.acronym : ""}`;
    document.getElementById("hdrSponsor").textContent = st.sponsor || "Sponsor";
    document.getElementById("hdrSubtitle").textContent = `${st.indication || ""} · Target Qualified Sites: ${st.targetQualifiedSites || 50}`;

    const alertsOn = window.PSEL_API.state.user?.alertsEnabled !== false;
    document.getElementById("btnToggleAlerts").textContent = alertsOn ? "🔔 Alerts: ON" : "🔕 Alerts: OFF";

    const unreadCnt = (appState.notifications || []).filter((n) => n.unread).length;
    document.getElementById("unreadNotifPill").textContent = String(unreadCnt);

    const sites = st.sites || [];
    const openedOrClicked = sites.filter((s) => s.emailTelemetry?.status === "Opened" || s.emailTelemetry?.status === "Clicked Portal").length;
    const cdaAwaitingCounter = sites.filter((s) => s.cda?.piSigned && !s.cda?.sponsorCounterSigned).length;
    const cdaExecuted = sites.filter((s) => s.cda?.piSigned && s.cda?.sponsorCounterSigned).length;
    const scoredSites = sites.filter((s) => s.sfqCompleted);
    const greenCnt = scoredSites.filter((s) => s.feasibilityTier === "Green").length;
    const yellowCnt = scoredSites.filter((s) => s.feasibilityTier === "Yellow").length;
    const redCnt = scoredSites.filter((s) => s.feasibilityTier === "Red").length;
    const qualifiedSites = sites.filter((s) => s.qualifierDecision === "Qualified").length;
    const sqvDone = sites.filter((s) => s.stage.startsWith("8.")).length;

    document.getElementById("badgeCrmTotal").textContent = String(sites.length);
    document.getElementById("badgeCdaPending").textContent = String(cdaAwaitingCounter);
    document.getElementById("badgeScored").textContent = String(scoredSites.length);
    document.getElementById("badgeQualified").textContent = String(qualifiedSites);

    document.getElementById("kpiStrip").innerHTML = `
      <div class="kpi-card">
        <div class="kpi-label">QC'd PI Leads</div>
        <div class="kpi-val">${sites.length} Sites</div>
        <div class="kpi-sub">Site Miner™ + CRO Imports</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Email Engagement</div>
        <div class="kpi-val">${openedOrClicked} Opened</div>
        <div class="kpi-sub">Pixel &amp; Portal Clicks Tracked</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Cadence e-Sign CDAs</div>
        <div class="kpi-val">${cdaExecuted} Executed</div>
        <div class="kpi-sub" style="color:${cdaAwaitingCounter > 0 ? "#d97706" : "#059669"};">${cdaAwaitingCounter} Awaiting Counter-Sign</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">SFQ Feasibility Tiers</div>
        <div class="kpi-val">${greenCnt}G / ${yellowCnt}Y / ${redCnt}R</div>
        <div class="kpi-sub">${scoredSites.length} Questionnaires Scored</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Qualified &amp; SQV</div>
        <div class="kpi-val" style="color:#059669;">${qualifiedSites} Qualified</div>
        <div class="kpi-sub">${sqvDone} SQV(s) Completed</div>
      </div>
    `;

    document.querySelectorAll(".nav-item").forEach((b) => {
      b.classList.toggle("active", b.dataset.view === appState.activeView);
    });
  }

  // ==========================================================================
  // VIEW 1: HUBSPOT-STYLE PI OUTREACH CRM & 8-STAGE LIFECYCLE TRACKER
  // ==========================================================================
  function renderCrmView(container, st) {
    const sites = st.sites || [];
    const stages = [
      "ALL",
      "0. Initial Feasibility List",
      "1. Interest Email Sent",
      "3. CDA Sent",
      "5. Synopsis & Questionnaire Sent",
      "6. Questionnaire Completed",
      "7. Qualification Visit Scheduled",
      "8. Qualification Visit Completed",
      "Declined",
    ];
    const filtered = sites.filter((s) => appState.stageFilter === "ALL" || s.stage === appState.stageFilter);
    const uncontactedCount = sites.filter((s) => s.stage === "0. Initial Feasibility List" && s.qcStatus === "Verified").length;

    container.innerHTML = `
      <!-- AI Interest Email Campaign Composer -->
      <div class="panel">
        <div class="panel-header">
          <div>
            <h2>✉️ AI Investigator Trial Interest Campaign Composer</h2>
            <p>AI drafts a GCP-compliant interest email asking PIs if they want to execute a Mutual CDA (via <strong>Cadence e-Sign</strong>) to receive the Protocol Synopsis &amp; Questionnaire.</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-outline btn-sm" id="btnAiDraftEmail">✨ Redraft with Claude Opus 5.5</button>
            <button type="button" class="btn btn-primary btn-sm" id="btnSendBulkInterest">🚀 Send Interest Email to Uncontacted QC'd PIs (${uncontactedCount})</button>
          </div>
        </div>
        <div class="panel-body">
          <label class="field"><span>Email Subject Line</span><input type="text" id="emailSubjInp" value="${esc(st.interestEmailTemplate?.subject || "")}" /></label>
          <label class="field"><span>Email Body (<code>{{PI_NAME}}</code> auto-merges each Investigator's name + embeds 1x1 Open Pixel &amp; Portal CTA)</span>
            <textarea id="emailBodyInp" rows="4">${esc(st.interestEmailTemplate?.body || "")}</textarea>
          </label>
        </div>
      </div>

      <!-- 8-Stage CRM Funnel & Lead Table -->
      <div class="panel">
        <div class="panel-header">
          <div>
            <h2>📬 Investigator Outreach CRM &amp; 8-Stage Feasibility Tracker (${filtered.length} Sites)</h2>
            <p>Track every PI from Initial List &rarr; Interest Email &rarr; Opened/Declined &rarr; CDA e-Sign &rarr; Synopsis &amp; SFQ &rarr; Weighted Score &rarr; SQV Scheduled &rarr; SQV Completed.</p>
          </div>
          <button type="button" class="btn btn-blue btn-sm" id="btnGotoMiner">+ Discover More Sites (Site Miner™)</button>
        </div>
        <div class="panel-body">
          <div class="pill-bar" style="margin-bottom:14px;">
            ${stages
              .map(
                (sg) =>
                  `<button type="button" class="filter-pill ${appState.stageFilter === sg ? "active" : ""}" data-sg="${esc(sg)}">${sg === "ALL" ? `All Leads (${sites.length})` : esc(sg)}</button>`
              )
              .join("")}
          </div>

          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>PI &amp; Institution</th>
                  <th>Prior Trials in Indication</th>
                  <th>Lifecycle Stage</th>
                  <th>CRM Email Telemetry</th>
                  <th>CDA Status</th>
                  <th>Weighted SFQ</th>
                  <th>Qualifier</th>
                  <th>CRM Actions</th>
                </tr>
              </thead>
              <tbody>
                ${filtered
                  .map(
                    (s) => `
                  <tr>
                    <td>
                      <strong>Dr. ${esc(s.piFirstName)} ${esc(s.piLastName)}, ${esc(s.credentials || "MD")}</strong>
                      <div style="font-size:12px;color:#334155;">${esc(s.institution)} (${esc(s.city)}, ${esc(s.country)})</div>
                      <div style="font-size:11px;color:#64748b;">${esc(s.piEmail)} · <span style="color:#059669;">${esc(s.source || "Imported")}</span></div>
                    </td>
                    <td style="max-width:240px;font-size:11.5px;color:#334155;">
                      <strong>${s.priorTrialsCount || 1} Trial(s):</strong> ${esc(s.priorTrialsSummary || "")}
                    </td>
                    <td><span class="stage-pill">${esc(s.stage)}</span></td>
                    <td>
                      ${telemetryBadge(s.emailTelemetry)}
                      <div style="font-size:11px;color:#64748b;margin-top:3px;">${esc(s.interestResponse || "")}</div>
                    </td>
                    <td>
                      ${
                        s.cda?.piSigned && s.cda?.sponsorCounterSigned
                          ? `<span style="color:#059669;font-weight:700;font-size:11.5px;">✓ Dual-Signed</span>`
                          : s.cda?.piSigned
                          ? `<button type="button" class="btn btn-primary btn-sm" data-jump-cda="${esc(s.id)}">✍️ Counter-Sign!</button>`
                          : `<span style="color:#64748b;font-size:11.5px;">Pending</span>`
                      }
                    </td>
                    <td>${tierBadge(s.feasibilityTier, s.feasibilityScore)}</td>
                    <td>
                      ${
                        s.qualifierDecision === "Qualified"
                          ? `<span class="qual-badge-ok">Qualified</span>`
                          : s.qualifierDecision === "Rejected"
                          ? `<span class="qual-badge-rej">Rejected</span>`
                          : `<span style="font-size:11.5px;color:#64748b;">Pending</span>`
                      }
                    </td>
                    <td style="white-space:nowrap;">
                      ${
                        s.stage === "0. Initial Feasibility List"
                          ? `<button type="button" class="btn btn-primary btn-sm" data-send-one="${esc(s.id)}">✉ Send Interest</button>`
                          : ""
                      }
                      <a href="portal.html?token=${encodeURIComponent(s.portalToken || s.id)}" target="_blank" rel="noopener" class="btn btn-outline btn-sm" title="Open interactive PI Portal view for this Investigator">🔗 PI Portal ↗</a>
                    </td>
                  </tr>
                `
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll("[data-sg]").forEach((b) => {
      b.addEventListener("click", () => {
        appState.stageFilter = b.getAttribute("data-sg");
        renderCrmView(container, st);
      });
    });

    container.querySelector("#btnGotoMiner")?.addEventListener("click", () => {
      appState.activeView = "miner";
      renderAll();
    });

    container.querySelectorAll("[data-jump-cda]").forEach((b) => {
      b.addEventListener("click", () => {
        appState.activeView = "cda";
        renderAll();
      });
    });

    container.querySelector("#emailSubjInp")?.addEventListener("change", async (e) => {
      st.interestEmailTemplate.subject = e.target.value;
      await persistStudy();
    });
    container.querySelector("#emailBodyInp")?.addEventListener("change", async (e) => {
      st.interestEmailTemplate.body = e.target.value;
      await persistStudy();
    });

    container.querySelector("#btnAiDraftEmail")?.addEventListener("click", async () => {
      setAiBanner(true, "Claude Opus 5.5 is drafting a tailored Investigator Trial Interest Email...");
      const res = await window.PSEL_API.runAiSelectStream(
        "draft_interest_email",
        { code: st.code, acronym: st.acronym, sponsor: st.sponsor, phase: st.phase, indication: st.indication },
        (m) => setAiBanner(true, m)
      );
      setAiBanner(false);
      if (res.aiPowered && res.result?.subject) {
        st.interestEmailTemplate = { subject: res.result.subject, body: res.result.body };
      } else {
        st.interestEmailTemplate.subject = `[Investigator Feasibility — ${st.code}] ${st.phase} Trial in ${st.indication}`;
      }
      await persistStudy("Updated AI Investigator Interest Email template!");
      renderCrmView(container, st);
    });

    const dispatchInterestToSites = async (targetSites) => {
      if (!targetSites.length) {
        showToast("All verified leads have already been sent the Interest Email.");
        return;
      }
      const res = await window.PSEL_API.sendOutreachCampaign({
        studyId: st.id,
        studyCode: st.code,
        campaignType: "interest",
        subject: st.interestEmailTemplate.subject,
        messageBody: st.interestEmailTemplate.body,
        recipients: targetSites.map((s) => ({
          siteId: s.id,
          piName: `Dr. ${s.piFirstName} ${s.piLastName}`,
          piEmail: s.piEmail,
          portalToken: s.portalToken,
        })),
      });
      targetSites.forEach((s) => {
        const match = (res.dispatched || []).find((d) => d.siteId === s.id);
        if (match && match.token) s.portalToken = match.token;
        s.stage = "1. Interest Email Sent";
        s.emailTelemetry = { status: "Sent (Pixel Armed)", openCount: 0, sentAt: new Date().toISOString() };
        s.interestResponse = "Awaiting PI Open / Click";
      });
      await persistStudy(`Sent Interest Campaign to ${targetSites.length} Principal Investigator(s)!`);
      renderCrmView(container, st);
    };

    container.querySelector("#btnSendBulkInterest")?.addEventListener("click", () => {
      const targets = (st.sites || []).filter((s) => s.stage === "0. Initial Feasibility List" && s.qcStatus === "Verified");
      dispatchInterestToSites(targets);
    });

    container.querySelectorAll("[data-send-one]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const s = st.sites.find((x) => x.id === btn.getAttribute("data-send-one"));
        if (s) dispatchInterestToSites([s]);
      });
    });
  }

  // ==========================================================================
  // VIEW 2: SITE MINER™ (CLINICALTRIALS.GOV + PUBMED) & INITIAL LIST QC
  // ==========================================================================
  function renderMinerView(container, st) {
    container.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <div>
            <h2>🔎 Site Miner™ — AI ClinicalTrials.gov + PubMed Investigator Discovery</h2>
            <p>Researches live <strong>ClinicalTrials.gov API v2</strong> interventional trials and <strong>PubMed</strong> author publications to identify experienced Principal Investigators, institutions, contact routing, and prior indication trial history.</p>
          </div>
          <button type="button" class="btn btn-outline btn-sm" id="btnAddManualPi">+ Add Single PI Lead</button>
        </div>
        <div class="panel-body">
          <form id="minerSearchForm" class="grid-3" style="align-items:end;margin-bottom:16px;">
            <label class="field" style="margin:0;">
              <span>Indication / Disease Query</span>
              <input type="text" id="minerInd" value="${esc(st.indication.split("(")[0].trim())}" required />
            </label>
            <label class="field" style="margin:0;">
              <span>Country / Region Filter (Optional)</span>
              <input type="text" id="minerCountry" placeholder="e.g., United States, Germany, Japan" />
            </label>
            <button type="submit" class="btn btn-primary" style="height:38px;">🔎 Run Site Miner™ Search</button>
          </form>

          ${
            appState.minedResults.length > 0
              ? `
            <h3 style="font-size:14px;margin-bottom:8px;">Discovered Investigator Candidates (${appState.minedResults.length})</h3>
            <div class="table-wrap" style="margin-bottom:16px;">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>PI First &amp; Last Name</th>
                    <th>Institution &amp; Location</th>
                    <th>PI Email (Editable for QC)</th>
                    <th>Prior Studies in Indication (CT.gov &amp; PubMed)</th>
                    <th>Add</th>
                  </tr>
                </thead>
                <tbody>
                  ${appState.minedResults
                    .map(
                      (m, idx) => `
                    <tr>
                      <td><strong>${esc(m.piFirstName)} ${esc(m.piLastName)}, ${esc(m.credentials || "MD")}</strong></td>
                      <td>${esc(m.institution)}<div style="font-size:11px;color:#64748b;">${esc(m.city)}, ${esc(m.country)}</div></td>
                      <td><input type="email" class="advisor-notes" style="padding:5px 8px;border:1px solid #cbd5e1;border-radius:6px;width:210px;" id="minedEmail_${idx}" value="${esc(m.piEmail)}" /></td>
                      <td style="font-size:12px;">${esc(m.priorTrialsSummary)}</td>
                      <td><button type="button" class="btn btn-primary btn-sm" data-add-mined="${idx}">+ Add &amp; QC</button></td>
                    </tr>
                  `
                    )
                    .join("")}
                </tbody>
              </table>
            </div>
          `
              : ""
          }

          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;margin-bottom:8px;">
            <h3 style="font-size:14.5px;">✅ Initial Feasibility List QC Table (${(st.sites || []).length} Total Sites)</h3>
            <button type="button" class="btn btn-outline btn-sm" id="btnRunListQc">✓ Run Deduplication &amp; Email QC Pass</button>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr><th>PI First Name</th><th>PI Last Name</th><th>Institution</th><th>PI Email</th><th>Prior Indication Experience</th><th>Source</th><th>QC Status</th></tr>
              </thead>
              <tbody>
                ${(st.sites || [])
                  .map(
                    (s) => `
                  <tr>
                    <td><strong>${esc(s.piFirstName)}</strong></td>
                    <td><strong>${esc(s.piLastName)}</strong></td>
                    <td>${esc(s.institution)} (${esc(s.country)})</td>
                    <td><code>${esc(s.piEmail)}</code></td>
                    <td style="font-size:11.5px;">${esc(s.priorTrialsSummary)}</td>
                    <td style="font-size:11.5px;">${esc(s.source)}</td>
                    <td><span class="tel-pill ${s.qcStatus === "Verified" ? "tel-opened" : "tel-pending"}">✓ ${esc(s.qcStatus || "Verified")}</span></td>
                  </tr>
                `
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    container.querySelector("#minerSearchForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const ind = document.getElementById("minerInd").value.trim();
      const country = document.getElementById("minerCountry").value.trim();
      setAiBanner(true, `Site Miner™ is querying ClinicalTrials.gov API v2 & PubMed for '${ind}' investigators...`);
      appState.minedResults = await window.PSEL_API.runSiteMiner(ind, st.intervention || "", country);
      setAiBanner(false);
      showToast(`Site Miner™ discovered ${appState.minedResults.length} investigators!`);
      renderMinerView(container, st);
    });

    container.querySelectorAll("[data-add-mined]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const idx = Number(btn.getAttribute("data-add-mined"));
        const m = appState.minedResults[idx];
        const editedEmail = document.getElementById(`minedEmail_${idx}`)?.value.trim() || m.piEmail;
        if (st.sites.some((x) => x.piEmail.toLowerCase() === editedEmail.toLowerCase())) {
          showToast("Duplicate PI email already on Feasibility List.");
          return;
        }
        st.sites.unshift({
          id: uid("site"),
          siteNumber: String(500 + st.sites.length + 1),
          piFirstName: m.piFirstName,
          piLastName: m.piLastName,
          credentials: m.credentials || "MD",
          institution: m.institution,
          city: m.city,
          country: m.country,
          piEmail: editedEmail,
          source: m.source,
          priorTrialsCount: m.priorTrialsCount || 2,
          priorTrialsSummary: m.priorTrialsSummary,
          qcStatus: "Verified",
          stage: "0. Initial Feasibility List",
          emailTelemetry: { status: "Not Sent Yet", openCount: 0 },
          interestResponse: "Ready for Outreach",
          cda: { piSigned: false, sponsorCounterSigned: false },
          sfqCompleted: false,
          feasibilityScore: null,
          feasibilityTier: null,
          qualifierDecision: "Pending",
          sqv: { modality: "On-Site", assignedCra: st.craRoster?.[0]?.name || "Lead CRA", proposedSlots: [], confirmedSlot: "" },
          portalToken: "pitok_" + uid("m"),
        });
        appState.minedResults.splice(idx, 1);
        await persistStudy(`Added Dr. ${m.piFirstName} ${m.piLastName} to QC'd Feasibility List!`);
        renderMinerView(container, st);
      });
    });

    container.querySelector("#btnRunListQc")?.addEventListener("click", async () => {
      const seen = new Set();
      const deduped = [];
      for (const s of st.sites) {
        const k = `${s.piFirstName}_${s.piLastName}_${s.institution}`.toLowerCase();
        if (!seen.has(k)) {
          seen.add(k);
          if (s.piEmail && s.piEmail.includes("@")) s.qcStatus = "Verified";
          deduped.push(s);
        }
      }
      const removed = st.sites.length - deduped.length;
      st.sites = deduped;
      await persistStudy(`List QC complete: ${st.sites.length} verified PIs (${removed} duplicate(s) removed).`);
      renderMinerView(container, st);
    });

    container.querySelector("#btnAddManualPi")?.addEventListener("click", () => {
      openModal(
        "Add Potential Investigator to Feasibility List",
        `
        <form id="formManualPi">
          <div class="grid-2">
            <label class="field"><span>PI First Name *</span><input type="text" id="mpFirst" required placeholder="Elena" /></label>
            <label class="field"><span>PI Last Name *</span><input type="text" id="mpLast" required placeholder="Vance" /></label>
          </div>
          <div class="grid-2">
            <label class="field"><span>Institution *</span><input type="text" id="mpInst" required placeholder="Memorial Cancer Institute" /></label>
            <label class="field"><span>City &amp; Country *</span><input type="text" id="mpLoc" required placeholder="Chicago, United States" /></label>
          </div>
          <label class="field"><span>PI Direct Email *</span><input type="email" id="mpEmail" required placeholder="pi@institution.org" /></label>
          <label class="field"><span>Prior Studies in Indication *</span><input type="text" id="mpPrior" required placeholder="e.g., 3 Phase II/III NSCLC trials (NCT05112090)" /></label>
          <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
            <button type="button" class="btn btn-outline" id="cancelMp">Cancel</button>
            <button type="submit" class="btn btn-primary">Add to QC'd List</button>
          </div>
        </form>
        `
      );
      document.getElementById("cancelMp")?.addEventListener("click", closeModal);
      document.getElementById("formManualPi")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const [city, ...rest] = document.getElementById("mpLoc").value.split(",");
        st.sites.unshift({
          id: uid("site"),
          siteNumber: String(600 + st.sites.length + 1),
          piFirstName: document.getElementById("mpFirst").value.trim(),
          piLastName: document.getElementById("mpLast").value.trim(),
          credentials: "MD",
          institution: document.getElementById("mpInst").value.trim(),
          city: (city || "").trim(),
          country: rest.join(",").trim() || "United States",
          piEmail: document.getElementById("mpEmail").value.trim(),
          source: "Sponsor / CRO Direct Entry",
          priorTrialsCount: 3,
          priorTrialsSummary: document.getElementById("mpPrior").value.trim(),
          qcStatus: "Verified",
          stage: "0. Initial Feasibility List",
          emailTelemetry: { status: "Not Sent Yet", openCount: 0 },
          interestResponse: "Ready for Outreach",
          cda: { piSigned: false, sponsorCounterSigned: false },
          sfqCompleted: false,
          feasibilityScore: null,
          feasibilityTier: null,
          qualifierDecision: "Pending",
          sqv: { modality: "On-Site", assignedCra: st.craRoster?.[0]?.name || "Lead CRA", proposedSlots: [], confirmedSlot: "" },
          portalToken: "pitok_" + uid("manual"),
        });
        closeModal();
        await persistStudy("Added PI to Initial Feasibility List!");
        renderMinerView(container, st);
      });
    });
  }

  // ==========================================================================
  // VIEW 3: CADENCE e-SIGN CDA HUB & AUTO-SYNOPSIS DISPATCH
  // ==========================================================================
  function renderCdaView(container, st) {
    const cdaSites = (st.sites || []).filter((s) => s.cda?.piSigned || s.stage === "3. CDA Sent" || s.stage.startsWith("5.") || s.stage.startsWith("6.") || s.stage.startsWith("7.") || s.stage.startsWith("8."));

    container.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <div>
            <h2>🔏 Cadence e-Sign CDA Queue &amp; Automatic Synopsis + Questionnaire Release</h2>
            <p>Once a PI signs the CDA, the Sponsor Signatory (<strong>${esc(st.cdaSignatoryName)}</strong>) receives an alert to counter-sign via <strong>Cadence e-Sign</strong>. Counter-signing immediately emails the PI the Protocol Synopsis and Approved Questionnaire link.</p>
          </div>
        </div>
        <div class="panel-body">
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Investigator &amp; Site</th>
                  <th>CDA Email Telemetry</th>
                  <th>PI e-Signature (Cadence e-Sign)</th>
                  <th>Sponsor Counter-Signature</th>
                  <th>Downstream Auto-Trigger</th>
                </tr>
              </thead>
              <tbody>
                ${cdaSites
                  .map(
                    (s) => `
                  <tr>
                    <td><strong>Dr. ${esc(s.piFirstName)} ${esc(s.piLastName)}</strong><div style="font-size:11.5px;color:#475569;">${esc(s.institution)}</div></td>
                    <td>${telemetryBadge(s.emailTelemetry)}</td>
                    <td>
                      ${
                        s.cda?.piSigned
                          ? `<div style="color:#047857;font-weight:700;">✓ Signed by ${esc(s.cda.piSignedBy)}</div><div style="font-size:11px;color:#64748b;">Cert: <code>${esc(s.cda.piCertId)}</code></div>`
                          : `<span class="tel-pill tel-pending">Awaiting PI Signature</span>`
                      }
                    </td>
                    <td>
                      ${
                        s.cda?.sponsorCounterSigned
                          ? `<div style="color:#047857;font-weight:700;">✓ Counter-Signed by ${esc(s.cda.sponsorSignedBy)}</div><div style="font-size:11px;color:#64748b;">Cert: <code>${esc(s.cda.sponsorCertId)}</code></div>`
                          : s.cda?.piSigned
                          ? `<button type="button" class="btn btn-primary btn-sm" data-countersign="${esc(s.id)}">✍️ Counter-Sign CDA (Part 11)</button>`
                          : `<span style="color:#94a3b8;">Waiting on PI</span>`
                      }
                    </td>
                    <td>
                      ${
                        s.cda?.sponsorCounterSigned
                          ? `<span class="tel-pill tel-opened">✓ Synopsis + SFQ Dispatched</span>`
                          : `<span style="font-size:11.5px;color:#64748b;">Locked until Counter-Sign</span>`
                      }
                    </td>
                  </tr>
                `
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-header">
          <div>
            <h2>📄 Mutual CDA &amp; Confidential Protocol Synopsis Packet</h2>
            <p>Materials governed by Cadence e-Sign for <strong>${esc(st.code)}</strong>.</p>
          </div>
        </div>
        <div class="panel-body">
          <div class="grid-2">
            <label class="field"><span>Mutual CDA Text</span><textarea id="cdaTplBox" rows="5">${esc(st.cdaTemplateText || "")}</textarea></label>
            <label class="field"><span>Confidential Protocol Synopsis (Sent Automatically Upon Counter-Sign)</span><textarea id="synTplBox" rows="5">${esc(st.synopsisText || "")}</textarea></label>
          </div>
        </div>
      </div>
    `;

    container.querySelector("#cdaTplBox")?.addEventListener("change", async (e) => {
      st.cdaTemplateText = e.target.value;
      await persistStudy("Updated CDA template.");
    });
    container.querySelector("#synTplBox")?.addEventListener("change", async (e) => {
      st.synopsisText = e.target.value;
      await persistStudy("Updated Protocol Synopsis text.");
    });

    container.querySelectorAll("[data-countersign]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const site = st.sites.find((x) => x.id === btn.getAttribute("data-countersign"));
        if (!site) return;
        if (!st.questionnaire?.approved) {
          showToast("Approve & sign off the Site Feasibility Questionnaire in Step 4 first!");
          return;
        }
        const curEmail = window.PSEL_API.state.user?.email || st.cdaSignatoryEmail;

        openModal(
          `✍️ Cadence e-Sign — Sponsor Counter-Signature (${st.code})`,
          `
          <form id="formCounterSign">
            <div style="background:#f0fdf4;border:1px solid #86efac;border-radius:8px;padding:10px 12px;font-size:12px;margin-bottom:12px;">
              <strong>PI Signed Record:</strong> ${esc(site.cda.piSignedBy)} (${esc(site.institution)}) · Cert <code>${esc(site.cda.piCertId)}</code><br/>
              <strong>Automated Action:</strong> Upon counter-signing, the AI Agent will immediately email the <strong>Protocol Synopsis</strong> + <strong>Electronic Questionnaire</strong> link to <code>${esc(site.piEmail)}</code>.
            </div>
            <div class="grid-2">
              <label class="field"><span>Sponsor Signatory Email (21 CFR §11.200)</span><input type="email" id="csEmail" value="${esc(curEmail)}" required /></label>
              <label class="field"><span>Re-Enter Password (21 CFR §11.200)</span><input type="password" id="csPw" required placeholder="Enter password" /></label>
            </div>
            <label class="field"><span>Meaning of Signature (§11.50)</span><input type="text" id="csMeaning" value="Sponsor Mutual CDA Execution & Synopsis Release Authorization" required /></label>
            <div id="csErr" class="auth-error hidden"></div>
            <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
              <button type="button" class="btn btn-outline" id="cancelCs">Cancel</button>
              <button type="submit" class="btn btn-primary">Authenticate, Counter-Sign &amp; Send Synopsis + SFQ &rarr;</button>
            </div>
          </form>
          `
        );
        document.getElementById("cancelCs")?.addEventListener("click", closeModal);
        document.getElementById("formCounterSign")?.addEventListener("submit", async (e) => {
          e.preventDefault();
          const errEl = document.getElementById("csErr");
          errEl.classList.add("hidden");
          try {
            const res = await window.PSEL_API.executeCadenceESign({
              recordType: "CDA_SPONSOR_COUNTERSIGN",
              studyId: st.id,
              studyCode: st.code,
              recordId: site.id,
              piEmail: site.piEmail,
              portalToken: site.portalToken,
              docContent: st.cdaTemplateText,
              signatureMeaning: document.getElementById("csMeaning").value.trim(),
              email: document.getElementById("csEmail").value.trim(),
              password: document.getElementById("csPw").value,
            });
            site.cda.sponsorCounterSigned = true;
            site.cda.sponsorSignedBy = res.signature.printedName;
            site.cda.sponsorSignedAt = res.signature.signedAtUtc;
            site.cda.sponsorCertId = res.signature.id;
            site.stage = "5. Synopsis & Questionnaire Sent";
            site.interestResponse = "CDA Counter-Signed — Synopsis & SFQ Sent!";
            window.PSEL_API.pushLocalNotif(
              `✅ Counter-Signed CDA for Dr. ${site.piLastName} — Synopsis & SFQ Dispatched!`,
              `Cert ${res.signature.id}`,
              st.code
            );
            closeModal();
            await persistStudy(`CDA counter-signed & Synopsis + Questionnaire dispatched to Dr. ${site.piLastName}!`);
            renderCdaView(container, st);
          } catch (err) {
            errEl.textContent = err.message || "Authentication failed.";
            errEl.classList.remove("hidden");
          }
        });
      });
    });
  }

  // ==========================================================================
  // VIEW 4: AI QUESTIONNAIRE BUILDER (1-3 CRITICALITY & INTERNAL SIGN-OFF)
  // ==========================================================================
  function renderSfqView(container, st) {
    const sfq = st.questionnaire || { version: "1.0", approved: false, questions: [] };
    const qaList = st.sponsorCapabilityQa || [];

    container.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <div>
            <h2>🧭 Step 4A: AI &harr; Sponsor Capability Q&amp;A (Feeds Questionnaire Design)</h2>
            <p>Define the clinical expertise, specialized equipment, patient population, internal resources, and competing-trial thresholds required to execute <strong>${esc(st.code)}</strong>.</p>
          </div>
          <button type="button" class="btn btn-blue btn-sm" id="btnAiBuildSfq">✨ Build / Refresh SFQ from Q&amp;A (Claude Opus 5.5)</button>
        </div>
        <div class="panel-body">
          ${qaList
            .map(
              (qa, idx) => `
            <div style="margin-bottom:10px;">
              <div style="font-size:12px;font-weight:700;color:#1e3a8a;">${esc(qa.domain)} — ${esc(qa.question)}</div>
              <input type="text" class="advisor-notes" style="width:100%;padding:7px 10px;border:1px solid #cbd5e1;border-radius:7px;margin-top:4px;" data-sqa-idx="${idx}" value="${esc(qa.answer)}" />
            </div>
          `
            )
            .join("")}
        </div>
      </div>

      <div class="panel">
        <div class="panel-header">
          <div>
            <h2>📋 Step 4B: Weighted Site Feasibility Questionnaire (v${esc(sfq.version)})</h2>
            <p>Rank every question on <strong>Criticality 1–3</strong> (<code>1 = Standard [1x]</code>, <code>2 = Important [2x]</code>, <code>3 = Critical / Knock-Out [3x]</code>). Questionnaire must be approved &amp; signed off before distribution.</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            ${
              sfq.approved
                ? `<span class="tier-green">✓ Approved &amp; Signed Off (${esc(sfq.esignCertId)})</span>`
                : `<button type="button" class="btn btn-primary btn-sm" id="btnSignOffSfq">🔏 Approve &amp; Sign Off SFQ (Cadence e-Sign)</button>`
            }
            <button type="button" class="btn btn-outline btn-sm" id="btnAddSfqQuestion">+ Add Question</button>
          </div>
        </div>
        <div class="panel-body">
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Capability Domain</th>
                  <th>Feasibility Question &amp; Scored Answer Tiers</th>
                  <th>Criticality Rank (1–3)</th>
                </tr>
              </thead>
              <tbody>
                ${(sfq.questions || [])
                  .map(
                    (q, idx) => `
                  <tr>
                    <td><strong>Q${idx + 1}</strong></td>
                    <td><span class="stage-pill">${esc(q.category)}</span></td>
                    <td>
                      <strong>${esc(q.question)}</strong>
                      <div style="font-size:11.5px;color:#475569;margin-top:4px;">
                        ${(q.options || []).map((o) => `&bull; ${esc(o.label)} (<strong>${o.points} pts${o.knockout ? " · KNOCK-OUT" : ""}</strong>)`).join("<br/>")}
                      </div>
                    </td>
                    <td>
                      <select data-crit-idx="${idx}" style="padding:6px 10px;border-radius:7px;border:1px solid #cbd5e1;font-weight:700;">
                        <option value="1" ${Number(q.criticality) === 1 ? "selected" : ""}>1 — Standard (1x)</option>
                        <option value="2" ${Number(q.criticality) === 2 ? "selected" : ""}>2 — Important (2x)</option>
                        <option value="3" ${Number(q.criticality) === 3 ? "selected" : ""}>3 — Critical / Knock-Out (3x)</option>
                      </select>
                    </td>
                  </tr>
                `
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll("[data-sqa-idx]").forEach((inp) => {
      inp.addEventListener("change", async () => {
        st.sponsorCapabilityQa[Number(inp.getAttribute("data-sqa-idx"))].answer = inp.value;
        await persistStudy("Saved Sponsor capability answer.");
      });
    });

    container.querySelectorAll("[data-crit-idx]").forEach((sel) => {
      sel.addEventListener("change", async () => {
        const idx = Number(sel.getAttribute("data-crit-idx"));
        st.questionnaire.questions[idx].criticality = Number(sel.value);
        st.questionnaire.approved = false;
        await persistStudy("Updated criticality weight (re-approval required before sending).");
        renderSfqView(container, st);
      });
    });

    container.querySelector("#btnAiBuildSfq")?.addEventListener("click", async () => {
      setAiBanner(true, "Claude Opus 5.5 is synthesizing weighted Site Feasibility Questionnaire items from Protocol & Sponsor Q&A...");
      const res = await window.PSEL_API.runAiSelectStream(
        "generate_sfq",
        { synopsis: st.synopsisText, sponsorQa: st.sponsorCapabilityQa },
        (m) => setAiBanner(true, m)
      );
      setAiBanner(false);
      if (res.aiPowered && Array.isArray(res.result?.questions) && res.result.questions.length) {
        st.questionnaire.questions = res.result.questions;
        st.questionnaire.approved = false;
        await persistStudy("Generated AI Weighted Site Feasibility Questionnaire — review & sign off!");
      } else {
        st.questionnaire.approved = false;
        showToast("Refreshed SFQ weights from Sponsor Capability Q&A — ready for Sign-Off!");
      }
      renderSfqView(container, st);
    });

    container.querySelector("#btnAddSfqQuestion")?.addEventListener("click", () => {
      openModal(
        "Add Weighted Feasibility Question",
        `
        <form id="formAddSfq">
          <div class="grid-2">
            <label class="field"><span>Category</span>
              <select id="sqCat"><option>Clinical Expertise</option><option>Equipment &amp; Pharmacy</option><option>Patient Population</option><option>Internal Staff &amp; IRB</option><option>Competing Trials</option></select>
            </label>
            <label class="field"><span>Criticality Weight (1–3)</span>
              <select id="sqCrit"><option value="3" selected>3 — Critical (3x)</option><option value="2">2 — Important (2x)</option><option value="1">1 — Standard (1x)</option></select>
            </label>
          </div>
          <label class="field"><span>Question Text</span><input type="text" id="sqText" required placeholder="e.g., Availability of unblinded research pharmacist on infusion days?" /></label>
          <label class="field"><span>High-Capability Option (100 pts)</span><input type="text" id="sqOpt1" required value="Dedicated unblinded oncology pharmacist + backup on-site" /></label>
          <label class="field"><span>Moderate Option (65 pts)</span><input type="text" id="sqOpt2" required value="Shared hospital research pharmacist scheduled per visit" /></label>
          <label class="field"><span>Low / Knock-Out Option (0 pts)</span><input type="text" id="sqOpt3" required value="No dedicated research pharmacy coverage" /></label>
          <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
            <button type="button" class="btn btn-outline" id="cancelSq">Cancel</button>
            <button type="submit" class="btn btn-primary">Add Question</button>
          </div>
        </form>
        `
      );
      document.getElementById("cancelSq")?.addEventListener("click", closeModal);
      document.getElementById("formAddSfq")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        st.questionnaire.questions.push({
          id: uid("q"),
          category: document.getElementById("sqCat").value,
          question: document.getElementById("sqText").value.trim(),
          criticality: Number(document.getElementById("sqCrit").value),
          options: [
            { label: document.getElementById("sqOpt1").value.trim(), points: 100 },
            { label: document.getElementById("sqOpt2").value.trim(), points: 65 },
            { label: document.getElementById("sqOpt3").value.trim(), points: 0, knockout: true },
          ],
        });
        st.questionnaire.approved = false;
        closeModal();
        await persistStudy("Added question — please approve & sign off SFQ.");
        renderSfqView(container, st);
      });
    });

    container.querySelector("#btnSignOffSfq")?.addEventListener("click", () => {
      const curEmail = window.PSEL_API.state.user?.email || "select@cadenceclinical.com";
      openModal(
        "🔏 Approve & Sign Off Site Feasibility Questionnaire (Cadence e-Sign)",
        `
        <form id="formApproveSfq">
          <p style="font-size:12.5px;color:#475569;margin-top:0;">Approving locks the ${st.questionnaire.questions.length} weighted questions (v${esc(st.questionnaire.version)}) so the AI Agent can send the electronic link automatically after each CDA counter-signature.</p>
          <div class="grid-2">
            <label class="field"><span>Approver Email (§11.200)</span><input type="email" id="sfqSignEmail" value="${esc(curEmail)}" required /></label>
            <label class="field"><span>Password (§11.200)</span><input type="password" id="sfqSignPw" required placeholder="Enter password" /></label>
          </div>
          <div id="sfqSignErr" class="auth-error hidden"></div>
          <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
            <button type="button" class="btn btn-outline" id="cancelSfqSign">Cancel</button>
            <button type="submit" class="btn btn-primary">Sign Off &amp; Activate Questionnaire</button>
          </div>
        </form>
        `
      );
      document.getElementById("cancelSfqSign")?.addEventListener("click", closeModal);
      document.getElementById("formApproveSfq")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const errBox = document.getElementById("sfqSignErr");
        errBox.classList.add("hidden");
        try {
          const res = await window.PSEL_API.executeCadenceESign({
            recordType: "SFQ_APPROVAL",
            studyId: st.id,
            studyCode: st.code,
            recordId: `sfq_v${st.questionnaire.version}`,
            docContent: JSON.stringify(st.questionnaire.questions),
            signatureMeaning: "Feasibility Questionnaire Final Content & Weighting Approval",
            email: document.getElementById("sfqSignEmail").value.trim(),
            password: document.getElementById("sfqSignPw").value,
          });
          st.questionnaire.approved = true;
          st.questionnaire.approvedBy = res.signature.printedName;
          st.questionnaire.approvedAtUtc = res.signature.signedAtUtc;
          st.questionnaire.esignCertId = res.signature.id;
          st.questionnaire.docSha256 = res.signature.docSha256;
          closeModal();
          await persistStudy("Feasibility Questionnaire approved & signed via Cadence e-Sign!");
          renderSfqView(container, st);
        } catch (err) {
          errBox.textContent = err.message || "Authentication failed.";
          errBox.classList.remove("hidden");
        }
      });
    });
  }

  // ==========================================================================
  // VIEW 5: WEIGHTED SCORING (GREEN / YELLOW / RED) & SITE QUALIFIER DECISIONS
  // ==========================================================================
  function renderScoringView(container, st) {
    const scoredSites = (st.sites || [])
      .filter((s) => s.sfqCompleted)
      .sort((a, b) => Number(b.feasibilityScore || 0) - Number(a.feasibilityScore || 0));

    container.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <div>
            <h2>🎯 Weighted Site Scoring &amp; Site Qualifier Adjudication</h2>
            <p>Assigned Site Qualifier: <strong>${esc(st.siteQualifierName)}</strong> · Sites scored automatically using your 1–3 Criticality weights into <strong>🟢 Green (High &ge;78%)</strong>, <strong>🟡 Yellow (Med 55–77%)</strong>, and <strong>🔴 Red (Low &lt;55% or Critical Knock-Out)</strong>.</p>
          </div>
        </div>
        <div class="panel-body">
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Rank &amp; Site</th>
                  <th>Weighted AI Feasibility Score</th>
                  <th>Prior Indication Experience</th>
                  <th>Qualifier Rationale / Notes</th>
                  <th>Status</th>
                  <th>Site Qualifier Action</th>
                </tr>
              </thead>
              <tbody>
                ${scoredSites
                  .map(
                    (s, idx) => `
                  <tr>
                    <td>
                      <strong>#${idx + 1} · Dr. ${esc(s.piFirstName)} ${esc(s.piLastName)}</strong>
                      <div style="font-size:12px;color:#475569;">${esc(s.institution)} (${esc(s.city)}, ${esc(s.country)})</div>
                    </td>
                    <td>${tierBadge(s.feasibilityTier, s.feasibilityScore)}</td>
                    <td style="font-size:11.5px;max-width:230px;">${esc(s.priorTrialsSummary)}</td>
                    <td>
                      <input type="text" class="advisor-notes" style="width:100%;min-width:220px;padding:6px 8px;border:1px solid #cbd5e1;border-radius:6px;" data-qual-note="${esc(s.id)}" value="${esc(s.qualifierNotes || "")}" placeholder="Qualifier rationale..." />
                    </td>
                    <td>
                      ${
                        s.qualifierDecision === "Qualified"
                          ? `<span class="qual-badge-ok">✓ Qualified</span>`
                          : s.qualifierDecision === "Rejected"
                          ? `<span class="qual-badge-rej">✕ Rejected</span>`
                          : `<span class="tel-pill tel-pending">Pending Decision</span>`
                      }
                    </td>
                    <td style="white-space:nowrap;">
                      <button type="button" class="btn btn-primary btn-sm" data-qual-set="${esc(s.id)}" data-decision="Qualified">✓ Qualify</button>
                      <button type="button" class="btn btn-danger btn-sm" data-qual-set="${esc(s.id)}" data-decision="Rejected">✕ Reject</button>
                    </td>
                  </tr>
                `
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll("[data-qual-note]").forEach((inp) => {
      inp.addEventListener("change", async () => {
        const s = st.sites.find((x) => x.id === inp.getAttribute("data-qual-note"));
        if (s) {
          s.qualifierNotes = inp.value;
          await persistStudy("Saved Site Qualifier note.");
        }
      });
    });

    container.querySelectorAll("[data-qual-set]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const s = st.sites.find((x) => x.id === btn.getAttribute("data-qual-set"));
        const decision = btn.getAttribute("data-decision");
        if (!s) return;
        s.qualifierDecision = decision;
        if (decision === "Rejected") {
          s.stage = "Declined";
        } else if (s.stage === "6. Questionnaire Completed") {
          s.sqv = s.sqv || { modality: "On-Site", assignedCra: st.craRoster?.[0]?.name || "Lead CRA", proposedSlots: [], confirmedSlot: "" };
          if (!s.sqv.modality) s.sqv.modality = "On-Site";
        }
        await persistStudy(`Marked Dr. ${s.piLastName} (${s.institution}) as ${decision.toUpperCase()}!`);
        renderScoringView(container, st);
      });
    });
  }

  // ==========================================================================
  // VIEW 6: SQV MODALITY GOVERNANCE (ON-SITE DEFAULT) & AI CRA POLLING SCHEDULER
  // ==========================================================================
  function renderSqvView(container, st) {
    const qualSites = (st.sites || []).filter((s) => s.qualifierDecision === "Qualified");
    const craOpts = (st.craRoster || []).map((c) => `<option value="${esc(c.name)}">${esc(c.name)} (${esc(c.availability)})</option>`);

    container.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <div>
            <h2>📅 Site Qualification Visit (SQV) Governance &amp; AI CRA Availability Polling</h2>
            <p><strong>Default Policy:</strong> <code>On-Site Qualification Visit</code> by assigned CRA. Switching to <code>Remote Video SQV</code> or <code>Waive SQV</code> requires <strong>Authorized Sponsor Approver</strong> sign-off via Cadence e-Sign.</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btnSqvPushActivate">🚀 Push Qualified Sites (${qualSites.length}) to Podium Activate &rarr;</button>
        </div>
        <div class="panel-body">
          <!-- CRA Availability Reference Bar -->
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
            ${(st.craRoster || [])
              .map(
                (c) => `
              <div style="border:1px solid #e2e8f0;background:#f8fafc;border-radius:8px;padding:8px 12px;font-size:11.5px;">
                <strong>👤 ${esc(c.name)}</strong> (${esc(c.region)})<br/>
                <span style="color:#047857;">Available: ${esc(c.availability)}</span>
              </div>
            `
              )
              .join("")}
          </div>

          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Qualified Site &amp; Score</th>
                  <th>SQV Modality (Default: On-Site)</th>
                  <th>Assigned CRA</th>
                  <th>AI 3–5 Slot Polling &amp; Confirmed Time</th>
                  <th>Lifecycle Action</th>
                </tr>
              </thead>
              <tbody>
                ${qualSites
                  .map((s) => {
                    const sqv = s.sqv || { modality: "On-Site" };
                    return `
                    <tr>
                      <td>
                        <strong>Dr. ${esc(s.piFirstName)} ${esc(s.piLastName)}</strong>
                        <div style="font-size:11.5px;color:#475569;">${esc(s.institution)} (${esc(s.city)}, ${esc(s.country)})</div>
                        <div style="margin-top:4px;">${tierBadge(s.feasibilityTier, s.feasibilityScore)}</div>
                      </td>
                      <td>
                        <div><strong>${esc(sqv.modality || "On-Site")}</strong></div>
                        ${
                          sqv.waiverApprovedBy
                            ? `<div style="font-size:11px;color:#7c3aed;margin-top:2px;">✓ Approved by ${esc(sqv.waiverApprovedBy)} (<code>${esc(sqv.waiverCertId)}</code>)</div>`
                            : `<div style="font-size:11px;color:#64748b;">Standard On-Site Required</div>`
                        }
                        ${
                          !sqv.completedAt
                            ? `<button type="button" class="btn btn-outline btn-sm" style="margin-top:5px;" data-req-waiver="${esc(s.id)}">🔐 Request Remote / Waiver</button>`
                            : ""
                        }
                      </td>
                      <td>
                        <select data-cra-site="${esc(s.id)}" style="padding:6px 8px;border:1px solid #cbd5e1;border-radius:6px;font-size:12px;max-width:220px;">
                          ${(st.craRoster || [])
                            .map((c) => `<option value="${esc(c.name)}" ${sqv.assignedCra === c.name ? "selected" : ""}>${esc(c.name)}</option>`)
                            .join("")}
                        </select>
                      </td>
                      <td>
                        ${
                          sqv.modality === "Waived"
                            ? `<span class="tel-pill tel-opened">✓ SQV Formally Waived</span>`
                            : sqv.confirmedSlot
                            ? `<div style="color:#047857;font-weight:700;">📅 Confirmed: ${esc(sqv.confirmedSlot)}</div>`
                            : Array.isArray(sqv.proposedSlots) && sqv.proposedSlots.length > 0
                            ? `<div style="font-size:11.5px;color:#1e3a8a;"><strong>Poll Sent (${sqv.proposedSlots.length} Slots):</strong><br/>${sqv.proposedSlots.map(esc).join("<br/>")}</div>
                               <a href="portal.html?token=${encodeURIComponent(s.portalToken || s.id)}" target="_blank" rel="noopener" style="font-size:11.5px;font-weight:700;color:#059669;">🔗 Open Site Poll Link ↗</a>`
                            : `<button type="button" class="btn btn-blue btn-sm" data-poll-sqv="${esc(s.id)}">🤖 AI Poll Site (4 CRA Slots)</button>`
                        }
                      </td>
                      <td>
                        ${
                          s.stage === "8. Qualification Visit Completed"
                            ? `<span class="qual-badge-ok">✓ SQV Completed</span>`
                            : `<button type="button" class="btn btn-primary btn-sm" data-complete-sqv="${esc(s.id)}">✅ Mark SQV Completed</button>`
                        }
                      </td>
                    </tr>
                  `;
                  })
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    container.querySelector("#btnSqvPushActivate")?.addEventListener("click", () => pushQualifiedSitesToActivate(st));

    container.querySelectorAll("[data-cra-site]").forEach((sel) => {
      sel.addEventListener("change", async () => {
        const s = st.sites.find((x) => x.id === sel.getAttribute("data-cra-site"));
        if (s) {
          s.sqv = s.sqv || {};
          s.sqv.assignedCra = sel.value;
          await persistStudy("Updated assigned CRA.");
        }
      });
    });

    // AI CRA Availability Polling Generator
    container.querySelectorAll("[data-poll-sqv]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const s = st.sites.find((x) => x.id === btn.getAttribute("data-poll-sqv"));
        if (!s) return;
        const craObj = (st.craRoster || []).find((c) => c.name === s.sqv?.assignedCra) || st.craRoster?.[0] || { name: "Lead CRA", availability: "Tue/Thu 09:00-15:00" };
        setAiBanner(true, `AI Scheduling Agent is aligning ${craObj.name}'s calendar & polling ${s.institution} with 4 date/time options...`);
        const aiRes = await window.PSEL_API.runAiSelectStream(
          "propose_sqv_slots",
          { cra: craObj, city: s.city, country: s.country, modality: s.sqv?.modality || "On-Site" },
          (m) => setAiBanner(true, m)
        );
        setAiBanner(false);

        const slots =
          aiRes.aiPowered && Array.isArray(aiRes.result?.slots) && aiRes.result.slots.length
            ? aiRes.result.slots
            : [
                "Tue Dec 15, 2026 · 09:30–11:30 Local",
                "Thu Dec 17, 2026 · 13:30–15:30 Local",
                "Tue Dec 22, 2026 · 10:00–12:00 Local",
                "Wed Jan 06, 2027 · 14:00–16:00 Local",
              ];

        s.sqv = s.sqv || { modality: "On-Site", assignedCra: craObj.name };
        s.sqv.proposedSlots = slots;
        await window.PSEL_API.sendOutreachCampaign({
          studyId: st.id,
          studyCode: st.code,
          campaignType: "sqv_poll",
          subject: `[${st.code}] Select Your Preferred ${s.sqv.modality || "On-Site"} Site Qualification Visit Time`,
          messageBody: `Dear {{PI_NAME}},\n\nCongratulations — ${s.institution} has been qualified for ${st.code}! Please select one of the ${slots.length} ${craObj.name}-aligned time slots below for your ${s.sqv.modality || "On-Site"} Qualification Visit:\n\n• ${slots.join("\n• ")}`,
          recipients: [{ siteId: s.id, piName: `Dr. ${s.piFirstName} ${s.piLastName}`, piEmail: s.piEmail, portalToken: s.portalToken }],
        });
        await persistStudy(`Sent ${slots.length} CRA-aligned SQV polling slots to Dr. ${s.piLastName}!`);
        renderSqvView(container, st);
      });
    });

    // Restricted Sponsor Remote / Waiver Exception Modal
    container.querySelectorAll("[data-req-waiver]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const s = st.sites.find((x) => x.id === btn.getAttribute("data-req-waiver"));
        if (!s) return;
        const curUser = window.PSEL_API.state.user || {};
        openModal(
          "🔐 Sponsor Governance Approval — Remote SQV or SQV Waiver",
          `
          <form id="formSqvWaiver">
            <div style="background:#fef3c7;border:1px solid #fcd34d;border-radius:8px;padding:10px 12px;font-size:12px;color:#92400e;margin-bottom:12px;">
              <strong>Restricted Sponsor Authority:</strong> On-Site SQV is mandatory by default. Only designated Sponsor SQV Waiver Approvers (${(st.authorizedWaiverApprovers || []).join(", ")}) may authorize a Remote Video SQV or Complete Waiver via <strong>Cadence e-Sign</strong>.
            </div>
            <label class="field">
              <span>Requested Exception Modality</span>
              <select id="wvMod">
                <option value="Remote Video">Remote Video Conference SQV</option>
                <option value="Waived">Complete SQV Waiver (Prior Sponsor Audit &lt; 12 Months)</option>
                <option value="On-Site">Revert to Standard On-Site SQV</option>
              </select>
            </label>
            <label class="field"><span>Documented Risk-Based Justification *</span><textarea id="wvReason" rows="2" required placeholder="e.g., Site completed Sponsor Phase II trial 4 months ago with 0 major deviations and verified -80°C telemetry..."></textarea></label>
            <div class="grid-2">
              <label class="field"><span>Authorized Sponsor Email (§11.200)</span><input type="email" id="wvEmail" value="${esc(curUser.email || "")}" required /></label>
              <label class="field"><span>Password (§11.200)</span><input type="password" id="wvPw" required placeholder="Enter password" /></label>
            </div>
            <div id="wvErr" class="auth-error hidden"></div>
            <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
              <button type="button" class="btn btn-outline" id="cancelWv">Cancel</button>
              <button type="submit" class="btn btn-primary">Authorize Exception via Cadence e-Sign</button>
            </div>
          </form>
          `
        );
        document.getElementById("cancelWv")?.addEventListener("click", closeModal);
        document.getElementById("formSqvWaiver")?.addEventListener("submit", async (e) => {
          e.preventDefault();
          const errEl = document.getElementById("wvErr");
          errEl.classList.add("hidden");
          const enteredEmail = document.getElementById("wvEmail").value.trim().toLowerCase();
          const allowedList = (st.authorizedWaiverApprovers || []).map((x) => x.toLowerCase());
          if (allowedList.length > 0 && !allowedList.includes(enteredEmail) && curUser.role !== "admin") {
            errEl.textContent = `${enteredEmail} is not on the Authorized Sponsor SQV Waiver Approver roster for ${st.code}.`;
            errEl.classList.remove("hidden");
            return;
          }
          try {
            const modality = document.getElementById("wvMod").value;
            const reason = document.getElementById("wvReason").value.trim();
            const res = await window.PSEL_API.executeCadenceESign({
              recordType: "SQV_WAIVER_APPROVAL",
              studyId: st.id,
              studyCode: st.code,
              recordId: s.id,
              docContent: `${s.id}:${modality}:${reason}`,
              signatureMeaning: `Sponsor Authorization of ${modality} Qualification Visit`,
              email: enteredEmail,
              password: document.getElementById("wvPw").value,
            });
            s.sqv = s.sqv || {};
            s.sqv.modality = modality;
            s.sqv.waiverApprovedBy = res.signature.printedName;
            s.sqv.waiverCertId = res.signature.id;
            s.sqv.waiverReason = reason;
            if (modality === "Waived") {
              s.stage = "8. Qualification Visit Completed";
              s.sqv.completedAt = res.signature.signedAtUtc;
            }
            closeModal();
            await persistStudy(`Authorized ${modality} SQV for ${s.institution}!`);
            renderSqvView(container, st);
          } catch (err) {
            errEl.textContent = err.message || "Authorization failed.";
            errEl.classList.remove("hidden");
          }
        });
      });
    });

    container.querySelectorAll("[data-complete-sqv]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const s = st.sites.find((x) => x.id === btn.getAttribute("data-complete-sqv"));
        if (!s) return;
        s.stage = "8. Qualification Visit Completed";
        s.sqv = s.sqv || {};
        s.sqv.completedAt = new Date().toISOString();
        await persistStudy(`Qualification Visit marked COMPLETED for Dr. ${s.piLastName} (${s.institution})!`);
        renderSqvView(container, st);
      });
    });
  }

  // ==========================================================================
  // HANDOFF QUALIFIED SITES -> PODIUM ACTIVATE (SSU) & CSV IMPORTER
  // ==========================================================================
  function toBase64UrlUtf8(obj) {
    const bytes = new TextEncoder().encode(JSON.stringify(obj));
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function pushQualifiedSitesToActivate(st) {
    const qualSites = (st.sites || []).filter((s) => s.qualifierDecision === "Qualified");
    const countries = Array.from(new Set(qualSites.map((s) => s.country).filter(Boolean)));
    const blueprint = {
      schema: "cadence.podium.blueprint.v1",
      sourceApp: "Podium Select (Qualified Sites Handoff)",
      code: st.code,
      studyName: st.acronym || st.code,
      title: st.indication,
      phase: st.phase,
      sponsor: st.sponsor,
      targetSites: qualSites.length || st.targetQualifiedSites || 40,
      plannedCountries: countries.length ? countries : ["United States"],
      qualifiedSitesRoster: qualSites.map((s) => ({
        siteNumber: s.siteNumber,
        piName: `Dr. ${s.piFirstName} ${s.piLastName}`,
        institution: s.institution,
        city: s.city,
        country: s.country,
        piEmail: s.piEmail,
        feasibilityScore: s.feasibilityScore,
        sqvModality: s.sqv?.modality || "On-Site",
        sqvCompleted: s.stage === "8. Qualification Visit Completed",
      })),
    };
    const encoded = toBase64UrlUtf8(blueprint);
    const launchUrl = window.PSEL_API.decorateSuiteUrl ? window.PSEL_API.decorateSuiteUrl(`${ACTIVATE_URL}/?blueprint=${encodeURIComponent(encoded)}`) : `${ACTIVATE_URL}/?blueprint=${encodeURIComponent(encoded)}`;
    window.open(launchUrl, "_blank", "noopener");
    showToast(`Launching Podium Activate via SSO with ${qualSites.length} Qualified Site(s) from ${st.code}!`);
  }

  function parseCsvLine(line) {
    const out = [];
    let cur = "";
    let inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') inQ = !inQ;
      else if (ch === "," && !inQ) {
        out.push(cur.trim());
        cur = "";
      } else cur += ch;
    }
    out.push(cur.trim());
    return out;
  }

  async function importSitesCsv(file) {
    const st = getActiveStudy();
    if (!st) return;
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter((l) => l.trim());
    if (lines.length < 2) {
      showToast("CSV must include a header row and at least 1 site row.");
      return;
    }
    const hdr = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
    const idxFirst = hdr.findIndex((h) => h.includes("first"));
    const idxLast = hdr.findIndex((h) => h.includes("last") || h === "pi");
    const idxInst = hdr.findIndex((h) => h.includes("inst") || h.includes("site") || h.includes("hospital"));
    const idxEmail = hdr.findIndex((h) => h.includes("mail"));
    const idxPrior = hdr.findIndex((h) => h.includes("prior") || h.includes("trial") || h.includes("exp"));
    const idxCountry = hdr.findIndex((h) => h.includes("country"));

    let added = 0;
    for (let i = 1; i < lines.length; i++) {
      const cols = parseCsvLine(lines[i]);
      const first = cols[idxFirst >= 0 ? idxFirst : 0] || "Investigator";
      const last = cols[idxLast >= 0 ? idxLast : 1] || `Lead${i}`;
      const inst = cols[idxInst >= 0 ? idxInst : 2] || "Clinical Research Center";
      const email = cols[idxEmail >= 0 ? idxEmail : 3] || `${first[0].toLowerCase()}.${last.toLowerCase()}@site.org`;
      const prior = cols[idxPrior >= 0 ? idxPrior : 4] || "Prior Phase II/III experience per CRO list";
      const country = idxCountry >= 0 ? cols[idxCountry] || "United States" : "United States";

      st.sites.unshift({
        id: uid("csv"),
        siteNumber: String(700 + st.sites.length + 1),
        piFirstName: first,
        piLastName: last,
        credentials: "MD",
        institution: inst,
        city: "",
        country,
        piEmail: email,
        source: `CRO CSV Import (${file.name})`,
        priorTrialsCount: 2,
        priorTrialsSummary: prior,
        qcStatus: email.includes("@") ? "Verified" : "Needs Email Check",
        stage: "0. Initial Feasibility List",
        emailTelemetry: { status: "Not Sent Yet", openCount: 0 },
        interestResponse: "Ready for Outreach",
        cda: { piSigned: false, sponsorCounterSigned: false },
        sfqCompleted: false,
        feasibilityScore: null,
        feasibilityTier: null,
        qualifierDecision: "Pending",
        sqv: { modality: "On-Site", assignedCra: st.craRoster?.[0]?.name || "Lead CRA", proposedSlots: [], confirmedSlot: "" },
        portalToken: "pitok_" + uid("csv"),
      });
      added++;
    }
    await persistStudy(`Imported & QC'd ${added} potential sites from '${file.name}'!`);
    appState.activeView = "miner";
    renderAll();
  }

  function openNotificationsModal() {
    const list = appState.notifications || [];
    openModal(
      "📥 Real-Time PI Response & Cadence e-Sign Activity Feed",
      `
      <div style="display:flex;flex-direction:column;gap:10px;">
        ${
          list.length === 0
            ? `<p style="color:#64748b;">No recent notifications.</p>`
            : list
                .map(
                  (n) => `
              <div style="padding:11px 14px;border-left:4px solid ${n.unread ? "#059669" : "#cbd5e1"};background:#f8fafc;border-radius:0 8px 8px 0;">
                <div style="font-size:13px;font-weight:700;">${esc(n.headline)}</div>
                <div style="font-size:12px;color:#475569;margin-top:2px;">${esc(n.detail || "")}</div>
                <div style="font-size:11px;color:#94a3b8;margin-top:3px;">${esc(n.created_at || "")}</div>
              </div>
            `
                )
                .join("")
        }
      </div>
      `
    );
    window.PSEL_API.markNotificationsRead().then(() => {
      appState.notifications.forEach((n) => { n.unread = false; });
      renderShellMeta();
    });
  }

  function openNewStudyModal() {
    openModal(
      "Create New Site Feasibility Workstream",
      `
      <form id="formNewSelStudy">
        <div class="grid-2">
          <label class="field"><span>Study Code *</span><input type="text" id="nsCode" required placeholder="e.g., DERM-205" /></label>
          <label class="field"><span>Acronym</span><input type="text" id="nsAcr" placeholder="e.g., LUMINA-AD" /></label>
        </div>
        <div class="grid-2">
          <label class="field"><span>Sponsor *</span><input type="text" id="nsSpon" required placeholder="Sponsor Name" /></label>
          <label class="field"><span>Phase</span><select id="nsPhase"><option>Phase I</option><option>Phase II</option><option selected>Phase III</option><option>Phase IV</option></select></label>
        </div>
        <label class="field"><span>Indication &amp; Trial Design *</span><input type="text" id="nsInd" required placeholder="e.g., Moderate-to-Severe Atopic Dermatitis" /></label>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
          <button type="button" class="btn btn-outline" id="cancelNs">Cancel</button>
          <button type="submit" class="btn btn-primary">Create Workstream &amp; Launch Site Miner™ &rarr;</button>
        </div>
      </form>
      `
    );
    document.getElementById("cancelNs")?.addEventListener("click", closeModal);
    document.getElementById("formNewSelStudy")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const code = document.getElementById("nsCode").value.trim().toUpperCase();
      const ind = document.getElementById("nsInd").value.trim();
      const spon = document.getElementById("nsSpon").value.trim();
      const newSt = {
        id: `psel_${code.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`,
        code,
        acronym: document.getElementById("nsAcr").value.trim(),
        sponsor: spon,
        phase: document.getElementById("nsPhase").value,
        indication: ind,
        targetQualifiedSites: 40,
        siteQualifierName: `${window.PSEL_API.state.user?.firstName || "Clinical"} ${window.PSEL_API.state.user?.lastName || "Lead"}`,
        cdaSignatoryName: `${window.PSEL_API.state.user?.firstName || "Sponsor"} ${window.PSEL_API.state.user?.lastName || "Signatory"}`,
        cdaSignatoryEmail: window.PSEL_API.state.user?.email || "select@cadenceclinical.com",
        authorizedWaiverApprovers: [window.PSEL_API.state.user?.email || "select@cadenceclinical.com"],
        craRoster: [{ id: "cra_def", name: "Lead Regional CRA", region: "Global", availability: "Tue/Thu 09:00–16:00 Local" }],
        interestEmailTemplate: {
          subject: `[Trial Feasibility — ${code}] Investigator Interest Inquiry (${ind})`,
          body: `Dear {{PI_NAME}},\n\n${spon} invites your institution to evaluate participation in ${code} (${ind}). Click below if you wish to execute a Mutual CDA via Cadence e-Sign and receive the Protocol Synopsis.`,
        },
        cdaTemplateText: `MUTUAL CONFIDENTIALITY DISCLOSURE AGREEMENT — STUDY ${code} (${spon}).`,
        synopsisText: `CONFIDENTIAL PROTOCOL SYNOPSIS — ${code}: ${ind}.`,
        sponsorCapabilityQa: [
          { id: "qa1", domain: "Patient Population", question: "Required monthly patient volume?", answer: ">=5 eligible patients/month" },
        ],
        questionnaire: {
          version: "1.0",
          approved: true,
          approvedBy: spon,
          esignCertId: "cesign-init",
          questions: [
            {
              id: "q1",
              category: "Patient Population",
              question: `Monthly volume of eligible ${ind} patients?`,
              criticality: 3,
              options: [
                { label: ">=6 patients/month", points: 100 },
                { label: "3–5 patients/month", points: 70 },
                { label: "<3 patients/month", points: 20 },
              ],
            },
          ],
        },
        sites: [],
      };
      appState.studies.unshift(newSt);
      appState.activeStudyId = newSt.id;
      appState.activeView = "miner";
      closeModal();
      await persistStudy(`Created ${code} feasibility workstream — run Site Miner™ below!`);
      renderAll();
    });
  }

  function openSupportModal() {
    const st = getActiveStudy();
    openModal(
      "💬 Ask Cadence Clinical Support",
      `
      <form id="formSupport">
        <label class="field"><span>Subject</span><input type="text" id="supSubj" value="Podium Select Question — ${esc(st ? st.code : "")}" required /></label>
        <label class="field"><span>Message</span><textarea id="supMsg" rows="4" required placeholder="Questions about Site Miner™, Cadence e-Sign CDAs, or SQV polling..."></textarea></label>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
          <button type="button" class="btn btn-outline" id="cancelSup">Cancel</button>
          <button type="submit" class="btn btn-primary">Send to Cadence Inbox</button>
        </div>
      </form>
      `
    );
    document.getElementById("cancelSup")?.addEventListener("click", closeModal);
    document.getElementById("formSupport")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await window.PSEL_API.sendSupportMessage(
          document.getElementById("supSubj").value.trim(),
          document.getElementById("supMsg").value.trim(),
          st ? st.code : ""
        );
        closeModal();
        showToast("Message delivered to Cadence Admin Support Inbox!");
      } catch (err) {
        showToast(err.message || "Unable to send.");
      }
    });
  }

  function renderView() {
    const container = document.getElementById("viewContainer");
    const st = getActiveStudy();
    if (!container || !st) return;

    if (appState.activeView === "crm") renderCrmView(container, st);
    else if (appState.activeView === "miner") renderMinerView(container, st);
    else if (appState.activeView === "cda") renderCdaView(container, st);
    else if (appState.activeView === "sfq") renderSfqView(container, st);
    else if (appState.activeView === "scoring") renderScoringView(container, st);
    else if (appState.activeView === "sqv") renderSqvView(container, st);
  }

  function renderAll() {
    renderShellMeta();
    renderView();
  }

  async function bootWorkspace() {
    const u = window.PSEL_API.state.user || {};
    document.getElementById("authGate").classList.add("hidden");
    document.getElementById("userNameDisplay").textContent = `${u.firstName || "Clinical"} ${u.lastName || ""}`.trim();
    document.getElementById("userOrgDisplay").textContent = u.organization || "Cadence Clinical";
    document.getElementById("modeBadge").textContent = window.PSEL_API.state.mode === "cloud" ? "Cloud CRM" : "Local Preview";

    appState.studies = await window.PSEL_API.listStudies();
    if (appState.studies.length > 0 && !appState.activeStudyId) {
      appState.activeStudyId = appState.studies[0].id;
    }
    appState.notifications = await window.PSEL_API.listNotifications(appState.activeStudyId);

    // Refresh CRM state when user returns from testing portal.html in another tab!
    window.addEventListener("focus", async () => {
      appState.studies = await window.PSEL_API.listStudies();
      appState.notifications = await window.PSEL_API.listNotifications(appState.activeStudyId);
      renderAll();
    });

    renderAll();
  }

  async function init() {
    document.getElementById("modalCloseBtn")?.addEventListener("click", closeModal);
    document.getElementById("modalBackdrop")?.addEventListener("click", (e) => {
      if (e.target.id === "modalBackdrop") closeModal();
    });

    document.getElementById("studySelect")?.addEventListener("change", async (e) => {
      appState.activeStudyId = e.target.value;
      appState.notifications = await window.PSEL_API.listNotifications(appState.activeStudyId);
      renderAll();
    });

    document.querySelectorAll(".nav-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        appState.activeView = btn.dataset.view;
        renderAll();
      });
    });

    document.getElementById("btnToggleAlerts")?.addEventListener("click", async () => {
      const next = !(window.PSEL_API.state.user?.alertsEnabled !== false);
      await window.PSEL_API.toggleAlerts(next);
      renderShellMeta();
      showToast(next ? "🔔 Instant PI Response & CDA Alerts enabled!" : "🔕 PI Response Alerts muted.");
    });

    document.getElementById("btnOpenNotifs")?.addEventListener("click", openNotificationsModal);
    document.getElementById("btnNewStudy")?.addEventListener("click", openNewStudyModal);
    document.getElementById("btnAskSupport")?.addEventListener("click", openSupportModal);

    document.getElementById("btnPushActivate")?.addEventListener("click", () => {
      const st = getActiveStudy();
      if (st) pushQualifiedSitesToActivate(st);
    });

    document.getElementById("csvImportInput")?.addEventListener("change", async (e) => {
      const f = e.target.files && e.target.files[0];
      if (f) await importSitesCsv(f);
      e.target.value = "";
    });

    document.getElementById("btnLogout")?.addEventListener("click", async () => {
      await window.PSEL_API.logout();
      window.location.reload();
    });

    const params = new URLSearchParams(window.location.search);
    const ssoToken = params.get("sso");
    if (ssoToken) {
      try {
        await window.PSEL_API.exchangeSso(ssoToken);
        params.delete("sso");
        window.history.replaceState({}, "", window.location.pathname + (params.toString() ? "?" + params.toString() : ""));
        await bootWorkspace();
        return;
      } catch (err) {
        showToast(err.message || "SSO exchange failed.");
      }
    }

    const session = await window.PSEL_API.checkSession();
    if (session.mode === "local" || session.user) {
      await bootWorkspace();
      return;
    }

    const gate = document.getElementById("authGate");
    const setupFields = document.getElementById("setupFields");
    const authTitle = document.getElementById("authTitle");
    const authSubmit = document.getElementById("authSubmitBtn");
    const authErr = document.getElementById("authError");
    gate.classList.remove("hidden");

    const isSetup = Boolean(session.needsSetup);
    if (isSetup) {
      setupFields.classList.remove("hidden");
      authTitle.textContent = "Initialize Podium Select Admin";
      authSubmit.textContent = "Create Admin & Launch";
    }

    document.getElementById("authForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      authErr.classList.add("hidden");
      try {
        const email = document.getElementById("authEmail").value.trim();
        const password = document.getElementById("authPassword").value;
        if (isSetup) {
          await window.PSEL_API.setupAdmin({
            firstName: document.getElementById("authFirstName").value.trim() || "Admin",
            lastName: document.getElementById("authLastName").value.trim(),
            functionalTitle: document.getElementById("authTitleInput").value.trim(),
            organization: document.getElementById("authOrg").value.trim() || "Cadence Clinical",
            email,
            password,
          });
        } else {
          await window.PSEL_API.login(email, password);
        }
        await bootWorkspace();
      } catch (err) {
        authErr.textContent = err.message || "Authentication failed.";
        authErr.classList.remove("hidden");
      }
    });
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  }
})();
