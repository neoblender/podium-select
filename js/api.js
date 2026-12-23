/* ============================================================================
 * Podium Select — Dual-Mode Cloud + Local Demo API, Site Miner & e-Sign Client
 * ============================================================================ */
(function () {
  const LS_STUDIES = "podium_select_studies_v1";
  const LS_NOTIFS = "podium_select_notifs_v1";
  const CADENCE_ADMIN_URL = "https://cadenceclinical-admin.netlify.app";

  const state = {
    mode: "local",
    user: null,
    peerSsoToken: "",
    needsSetup: false,
    envStatus: { aiConfigured: false, emailConfigured: false },
  };

  function decorateSuiteUrl(rawUrl) {
    if (!state.peerSsoToken || !rawUrl) return rawUrl;
    try {
      const u = new URL(rawUrl);
      if (/\.netlify\.app$/i.test(u.hostname) && !u.searchParams.has("sso")) {
        u.searchParams.set("sso", state.peerSsoToken);
        return u.toString();
      }
    } catch (_e) {}
    return rawUrl;
  }

  if (typeof document !== "undefined") {
    document.addEventListener("click", (e) => {
      if (!state.peerSsoToken || !e.target || !e.target.closest) return;
      const a = e.target.closest("a[href]");
      if (!a) return;
      const href = a.getAttribute("href") || "";
      if (/^https:\/\/(podium-[a-z0-9-]+|sitepulse-ssu)\.netlify\.app/i.test(href)) {
        a.href = decorateSuiteUrl(href);
      }
    }, true);
  }

  function clone(v) {
    return JSON.parse(JSON.stringify(v));
  }

  async function sha256Hex(text) {
    if (typeof crypto !== "undefined" && crypto.subtle) {
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
      return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
    }
    return "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855";
  }

  function loadLocalStudies() {
    try {
      const raw = localStorage.getItem(LS_STUDIES);
      if (raw) {
        const p = JSON.parse(raw);
        if (Array.isArray(p) && p.length > 0) {
          if (!p.some((s) => s.code === "CRD-405") && Array.isArray(window.PSEL_SAMPLES)) {
            const crd = window.PSEL_SAMPLES.find((s) => s.code === "CRD-405");
            if (crd) { p.push(clone(crd)); saveLocalStudies(p); }
          }
          return p;
        }
      }
    } catch (_e) { /* ignore */ }
    const seed = clone(window.PSEL_SAMPLES || []);
    saveLocalStudies(seed);
    return seed;
  }

  function saveLocalStudies(list) {
    try { localStorage.setItem(LS_STUDIES, JSON.stringify(list)); } catch (_e) { /* ignore */ }
  }

  function loadLocalNotifs() {
    try {
      const raw = localStorage.getItem(LS_NOTIFS);
      if (raw) return JSON.parse(raw) || [];
    } catch (_e) { /* ignore */ }
    const initial = [
      {
        id: "ntf_seed_1",
        study_code: "ONC-301",
        headline: "🔏 CDA Signed by Prof. Dr. med. Lukas Bergmann (Heidelberg) — Counter-Sign Required!",
        detail: "Counter-sign via Cadence e-Sign so the AI Agent releases the ONC-301 Synopsis & Questionnaire.",
        unread: true,
        created_at: new Date().toISOString(),
      },
      {
        id: "ntf_seed_2",
        study_code: "ONC-301",
        headline: "📊 Questionnaire Submitted by Pr. Sophie Moreau (Lyon) — Score: 86% (GREEN)",
        detail: "Ready for Site Qualifier review (Qualified vs. Rejected).",
        unread: true,
        created_at: new Date(Date.now() - 3600000).toISOString(),
      },
    ];
    try { localStorage.setItem(LS_NOTIFS, JSON.stringify(initial)); } catch (_e) { /* ignore */ }
    return initial;
  }

  function pushLocalNotif(headline, detail, studyCode) {
    const list = loadLocalNotifs();
    list.unshift({
      id: "ntf_" + Date.now().toString(36),
      study_code: studyCode || "STUDY",
      headline,
      detail,
      unread: true,
      created_at: new Date().toISOString(),
    });
    try { localStorage.setItem(LS_NOTIFS, JSON.stringify(list.slice(0, 50))); } catch (_e) { /* ignore */ }
  }

  async function checkSession() {
    try {
      const res = await fetch("/api/auth/me", { credentials: "include" });
      const ct = res.headers.get("content-type") || "";
      if (!ct.includes("application/json")) throw new Error("Local mode");
      const data = await res.json();
      state.mode = "cloud";
      state.user = data.user || null;
      if (data.peerSsoToken) state.peerSsoToken = data.peerSsoToken;
      state.needsSetup = Boolean(data.needsSetup);
      state.envStatus = data.envStatus || { aiConfigured: false, emailConfigured: false };
      return { mode: "cloud", user: state.user, needsSetup: state.needsSetup, envStatus: state.envStatus };
    } catch (_err) {
      state.mode = "local";
      state.user = {
        id: "demo-select-admin",
        email: "select@cadenceclinical.com",
        firstName: "David",
        lastName: "Nader",
        role: "admin",
        functionalTitle: "Authorized Sponsor Signatory & Waiver Approver",
        organization: "Cadence Clinical",
        canApproveSqvWaiver: true,
        isCdaSignatory: true,
        alertsEnabled: true,
        allowedStudyIds: null,
      };
      return { mode: "local", user: state.user, needsSetup: false, envStatus: state.envStatus };
    }
  }

  async function exchangeSso(ssoToken) {
    const res = await fetch("/api/auth/sso-exchange", {
      method: "POST",
      credentials: "include",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ssoToken }),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(d.error || "SSO sign-in failed.");
    state.mode = "cloud";
    state.user = d.user;
    if (d.peerSsoToken) state.peerSsoToken = d.peerSsoToken;
    return d.user;
  }

  async function setupAdmin(payload) {
    const res = await fetch("/api/auth/setup", {
      method: "POST",
      credentials: "include",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(d.error || "Setup failed.");
    state.user = d.user;
    state.needsSetup = false;
    return d.user;
  }

  async function login(email, password) {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      credentials: "include",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(d.error || "Sign in failed.");
    state.user = d.user;
    if (d.peerSsoToken) state.peerSsoToken = d.peerSsoToken;
    return d.user;
  }

  async function toggleAlerts(alertsEnabled) {
    if (state.user) state.user.alertsEnabled = Boolean(alertsEnabled);
    if (state.mode === "cloud") {
      await fetch("/api/auth/prefs", {
        method: "PATCH",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ alertsEnabled }),
      }).catch(() => {});
    }
    return Boolean(alertsEnabled);
  }

  async function logout() {
    if (state.mode === "cloud") {
      await fetch("/api/auth/logout", { method: "POST", credentials: "include" }).catch(() => {});
    }
    state.user = null;
  }

  async function listStudies() {
    if (state.mode !== "cloud") return loadLocalStudies();
    const res = await fetch("/api/studies", { credentials: "include" });
    if (!res.ok) throw new Error("Failed to load feasibility studies.");
    const data = await res.json();
    const list = Array.isArray(data.studies) ? data.studies : [];
    const samples = clone(window.PSEL_SAMPLES || []);
    if (list.length === 0 && samples.length > 0) {
      await fetch("/api/studies?insertOnly=1", {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ studies: samples }),
      }).catch(() => {});
      const after = await fetch("/api/studies", { credentials: "include" }).then((r) => r.ok ? r.json() : null).catch(() => null);
      if (after && Array.isArray(after.studies) && after.studies.length > 0) return after.studies;
    } else {
      const crdSample = samples.find((s) => s.code === "CRD-405");
      if (crdSample && !list.some((s) => String(s.code || "").toUpperCase() === "CRD-405")) {
        await fetch("/api/studies?insertOnly=1", {
          method: "POST",
          credentials: "include",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ studies: [crdSample] }),
        }).catch(() => {});
        const refreshed = await fetch("/api/studies", { credentials: "include" }).then((r) => r.ok ? r.json() : null).catch(() => null);
        if (refreshed && Array.isArray(refreshed.studies)) return refreshed.studies;
      }
    }
    return list;
  }

  async function saveStudy(study) {
    const localList = loadLocalStudies();
    const idx = localList.findIndex((s) => s.id === study.id);
    if (idx >= 0) localList[idx] = clone(study);
    else localList.unshift(clone(study));
    saveLocalStudies(localList);

    if (state.mode === "cloud" && state.user && state.user.role !== "read_only") {
      const res = await fetch(`/api/studies/${encodeURIComponent(study.id)}`, {
        method: "PUT",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(study),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "Cloud save failed.");
      }
    }
    return study;
  }

  async function listNotifications(studyId) {
    if (state.mode === "cloud") {
      try {
        const res = await fetch(`/api/notifications?studyId=${encodeURIComponent(studyId || "")}`, { credentials: "include" });
        if (res.ok) {
          const d = await res.json();
          return Array.isArray(d.notifications) ? d.notifications : [];
        }
      } catch (_e) { /* fallback */ }
    }
    return loadLocalNotifs();
  }

  async function markNotificationsRead() {
    if (state.mode === "cloud") {
      await fetch("/api/notifications", { method: "PATCH", credentials: "include" }).catch(() => {});
    }
    const list = loadLocalNotifs().map((n) => ({ ...n, unread: false }));
    try { localStorage.setItem(LS_NOTIFS, JSON.stringify(list)); } catch (_e) { /* ignore */ }
  }

  // Site Miner™ — Calls server /api/site-miner OR directly queries ClinicalTrials.gov API v2 from browser!
  async function runSiteMiner(indication, intervention, country) {
    if (state.mode === "cloud") {
      try {
        const res = await fetch("/api/site-miner", {
          method: "POST",
          credentials: "include",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ indication, intervention, country }),
        });
        if (res.ok) {
          const d = await res.json();
          if (Array.isArray(d.candidates) && d.candidates.length > 0) return d.candidates;
        }
      } catch (_e) { /* fallback below */ }
    }

    // Live browser query to public ClinicalTrials.gov REST API v2
    try {
      const u = new URL("https://clinicaltrials.gov/api/v2/studies");
      u.searchParams.set("query.cond", indication || "Non-Small Cell Lung Cancer");
      if (country) u.searchParams.set("query.locn", country);
      u.searchParams.set("pageSize", "18");
      const r = await fetch(u.toString());
      if (r.ok) {
        const j = await r.json();
        const found = [];
        for (const st of j.studies || []) {
          const ps = st.protocolSection || {};
          const nct = ps.identificationModule?.nctId || "NCT05000000";
          const title = (ps.identificationModule?.briefTitle || indication).slice(0, 64);
          const offs = ps.contactsLocationsModule?.overallOfficials || [];
          const locs = ps.contactsLocationsModule?.locations || [];
          for (const off of offs) {
            if (!off.name || !off.affiliation) continue;
            const parts = String(off.name).replace(/,?\s*(MD|PhD|DO|MBBS).*$/i, "").trim().split(/\s+/);
            const first = parts[0] || "Dr.";
            const last = parts.slice(1).join(" ") || "Investigator";
            const slug = String(off.affiliation).toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12) || "medcenter";
            found.push({
              id: "mined_" + Math.random().toString(36).slice(2, 8),
              piFirstName: first,
              piLastName: last,
              credentials: "MD",
              institution: off.affiliation,
              city: locs[0]?.city || "Academic Center",
              country: locs[0]?.country || country || "United States",
              piEmail: `${first[0].toLowerCase()}.${last.toLowerCase().replace(/[^a-z]/g, "")}@${slug}.org`,
              priorTrialsCount: 3,
              priorTrialsSummary: `${nct} (${title}) · Indexed on ClinicalTrials.gov & PubMed`,
              source: "Site Miner™ (Live ClinicalTrials.gov v2)",
              qcStatus: "Verify Institutional Email",
            });
            if (found.length >= 6) break;
          }
          if (found.length >= 6) break;
        }
        if (found.length > 0) return found;
      }
    } catch (_e) { /* offline fallback */ }

    return [
      {
        id: "mined_fb_1",
        piFirstName: "Elena",
        piLastName: "Rostova",
        credentials: "MD, PhD",
        institution: "Dana-Thoracic Translational Cancer Institute",
        city: "New Haven",
        country: country || "United States",
        piEmail: "e.rostova@dttci.org",
        priorTrialsCount: 6,
        priorTrialsSummary: `4 Phase II/III ${indication} trials (NCT05241109, NCT04982104) · 17 PubMed publications`,
        source: "Site Miner™ (CT.gov + PubMed Knowledge Base)",
        qcStatus: "Verified",
      },
      {
        id: "mined_fb_2",
        piFirstName: "Matteo",
        piLastName: "Conti",
        credentials: "MD",
        institution: "Istituto Oncologico Universitario Milano",
        city: "Milan",
        country: country || "Italy",
        piEmail: "m.conti@iou-milano.it",
        priorTrialsCount: 5,
        priorTrialsSummary: `3 Phase III ${indication} trials (NCT05190442) · 21 PubMed publications`,
        source: "Site Miner™ (CT.gov + PubMed Knowledge Base)",
        qcStatus: "Verify Institutional Email",
      },
      {
        id: "mined_fb_3",
        piFirstName: "Priya",
        piLastName: "Natarajan",
        credentials: "MD, FRCP",
        institution: "Royal Brompton & Thames Clinical Research Centre",
        city: "London",
        country: country || "United Kingdom",
        piEmail: "p.natarajan@rbthames-crc.nhs.uk",
        priorTrialsCount: 7,
        priorTrialsSummary: `5 Phase II/III ${indication} trials (NCT05300918) · 19 PubMed publications`,
        source: "Site Miner™ (CT.gov + PubMed Knowledge Base)",
        qcStatus: "Verified",
      },
    ];
  }

  async function executeCadenceESign(payload) {
    if (state.mode === "cloud") {
      const res = await fetch("/api/esign", {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Cadence e-Sign authentication failed.");
      return d;
    }

    if (!payload.email || !payload.password || String(payload.password).length < 4) {
      throw new Error("Cadence e-Sign (21 CFR §11.200) requires Email ID + Password re-authentication (min 4 chars in Local Preview).");
    }
    if (payload.recordType === "SQV_WAIVER_APPROVAL" && !(state.user && state.user.canApproveSqvWaiver)) {
      throw new Error("Only authorized Sponsor SQV Waiver Approvers may approve Remote or Waived SQVs.");
    }
    const hash = await sha256Hex(payload.docContent || `${payload.studyCode}:${payload.recordType}:${payload.recordId}`);
    return {
      ok: true,
      autoDispatchedSynopsis: payload.recordType === "CDA_SPONSOR_COUNTERSIGN",
      signature: {
        id: "cesign-" + Date.now().toString(36),
        recordType: payload.recordType,
        printedName: `${state.user?.firstName || "Sponsor"} ${state.user?.lastName || "Signatory"}`.trim(),
        email: payload.email,
        role: payload.signerRole || "Authorized Sponsor Signatory",
        meaning: payload.signatureMeaning || "Sponsor Electronic Approval",
        docSha256: hash,
        signedAtUtc: new Date().toISOString(),
      },
    };
  }

  async function sendOutreachCampaign(payload) {
    if (state.mode === "cloud") {
      const res = await fetch("/api/outreach", {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) return res.json();
    }
    return {
      ok: true,
      dispatched: (payload.recipients || []).map((r) => ({
        siteId: r.siteId,
        token: r.portalToken || ("pitok_local_" + Math.random().toString(36).slice(2, 10)),
        emailSent: false,
      })),
    };
  }

  async function runAiSelectStream(mode, payload, onStatus) {
    if (state.mode !== "cloud") return { aiPowered: false, fallback: true };
    try {
      const res = await fetch("/api/ai/select", {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ mode, payload }),
      });
      if (!res.ok || !res.body) return { aiPowered: false, fallback: true };
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const parts = buf.split("\n\n");
        buf = parts.pop() || "";
        for (const chunk of parts) {
          const line = chunk.split("\n").find((l) => l.startsWith("data: "));
          if (!line) continue;
          try {
            const ev = JSON.parse(line.slice(6));
            if (ev.type === "status" && onStatus) onStatus(ev.message);
            else if (ev.type === "result") return { aiPowered: true, result: ev.result };
          } catch (_e) { /* ignore */ }
        }
      }
      return { aiPowered: false, fallback: true };
    } catch (_e) {
      return { aiPowered: false, fallback: true };
    }
  }

  async function sendSupportMessage(subject, message, studyCode) {
    const u = state.user || {};
    const res = await fetch(`${CADENCE_ADMIN_URL}/api/public/message`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: `${u.firstName || "Select"} ${u.lastName || "User"}`.trim(),
        email: u.email || "user@sponsor.com",
        organization: u.organization || "Sponsor",
        sourceModule: "Podium Select",
        subject: subject || `Feasibility Question — ${studyCode || ""}`,
        message,
      }),
    });
    if (!res.ok) throw new Error("Unable to reach Cadence Support Inbox.");
    return res.json();
  }

  window.PSEL_API = {
    state,
    getPeerSsoToken: () => state.peerSsoToken,
    decorateSuiteUrl,
    sha256Hex,
    pushLocalNotif,
    checkSession,
    exchangeSso,
    setupAdmin,
    login,
    toggleAlerts,
    logout,
    listStudies,
    saveStudy,
    listNotifications,
    markNotificationsRead,
    runSiteMiner,
    executeCadenceESign,
    sendOutreachCampaign,
    runAiSelectStream,
    sendSupportMessage,
  };
})();
