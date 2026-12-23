/* ============================================================================
 * Podium Select — Pre-Populated Site Feasibility CRM, SFQ & SQV Workspaces
 * ============================================================================ */
(function () {
  const SAMPLES = [
    {
      id: "psel_onc_301",
      code: "ONC-301",
      acronym: "AURORA-3",
      sponsor: "Apex BioTherapeutics",
      phase: "Phase III",
      indication: "2L Metastatic Non-Small Cell Lung Cancer (B7-H4+ ADC vs. Docetaxel)",
      intervention: "APX-740 (B7-H4 Antibody-Drug Conjugate)",
      targetQualifiedSites: 65,
      siteQualifierName: "Sarah Chen (VP Clinical Operations)",
      cdaSignatoryName: "David Nader (Authorized Sponsor Signatory)",
      cdaSignatoryEmail: "select@cadenceclinical.com",
      authorizedWaiverApprovers: [
        "select@cadenceclinical.com",
        "s.chen@apexbiotherapeutics.com",
        "admin@cadenceclinical.com"
      ],
      craRoster: [
        { id: "cra_1", name: "Lauren Brooks, Sr. Oncology CRA", region: "US Northeast / Mid-Atlantic", availability: "Tue/Thu 09:00–16:00 ET; Mon 13:00–17:00 ET" },
        { id: "cra_2", name: "Marcus Vance, Lead CRA", region: "US South / Midwest / West", availability: "Mon/Wed/Fri 09:00–15:30 CT" },
        { id: "cra_3", name: "Dr. Hannah Lindqvist, Principal CRA", region: "Western & Northern Europe", availability: "Tue/Wed/Thu 09:30–16:30 CET" },
        { id: "cra_4", name: "Kenji Takahashi, Regional CRA", region: "APAC & Australia", availability: "Mon/Thu 10:00–16:00 JST/AEST" }
      ],
      interestEmailTemplate: {
        subject: "[Trial Opportunity — ONC-301 / AURORA-3] Phase III B7-H4 Targeted ADC in 2L Metastatic NSCLC",
        body:
          "Dear {{PI_NAME}},\n\nApex BioTherapeutics is initiating site selection for AURORA-3 (ONC-301), a global registrational Phase III randomized trial evaluating a novel B7-H4–directed antibody-drug conjugate versus standard chemotherapy in patients with locally advanced or metastatic NSCLC following platinum and anti-PD-(L)1 therapy.\n\nBased on your thoracic oncology clinical trial leadership and publication track record, we would be honored to explore your institution's interest in participating as an investigative center.\n\nPlease use the secure link below to indicate whether you would like to execute a Mutual Confidentiality Disclosure Agreement (via Cadence e-Sign) to receive the confidential Protocol Synopsis and electronic Site Feasibility Questionnaire.\n\nWarm regards,\nApex BioTherapeutics Global Site Feasibility Team"
      },
      cdaTemplateText:
        "MUTUAL CONFIDENTIALITY DISCLOSURE AGREEMENT (CDA) — STUDY ONC-301 (AURORA-3)\n\nBetween Apex BioTherapeutics ('Sponsor') and the Investigative Institution / Principal Investigator ('Recipient'). Recipient agrees to hold all non-public clinical protocol synopses, Investigator's Brochure safety/CMC data, and biomarker specifications strictly confidential for a period of five (5) years and to use Confidential Information solely to evaluate participation in Study ONC-301.",
      synopsisText:
        "CONFIDENTIAL PROTOCOL SYNOPSIS — ONC-301 (AURORA-3)\n• Design: Phase III, Global, Randomized (1:1), Open-Label (N=480 across 115 sites in 14 countries)\n• Population: 2L Locally Advanced/Metastatic NSCLC post-platinum & anti-PD-(L)1 with central Ventana B7-H4 IHC TPS >=25%\n• Arms: APX-740 5.4 mg/kg IV Q3W (5% Dextrose-only dilution, 0.2 um inline filter) vs. Docetaxel 75 mg/m² IV Q3W\n• Primary Estimand: BICR-confirmed PFS per RECIST v1.1 (Q6W CT/MRI scans)\n• Key Site Capabilities: -80°C ultra-cold IP freezer, HRCT baseline pulmonary capability & ophthalmology referral, dedicated unblinded/compounding oncology pharmacy.",
      sponsorCapabilityQa: [
        {
          id: "sqa_1",
          domain: "Clinical & Therapeutic Expertise",
          question: "What prior experience must the PI and sub-investigators have with Antibody-Drug Conjugates (ADCs) and ILD/ocular toxicity management?",
          answer: "At least 2 prior Phase II/III thoracic ADC or targeted biologic trials within the past 3 years, plus established pulmonology & ophthalmology consult pathways."
        },
        {
          id: "sqa_2",
          domain: "Equipment & Pharmacy Infrastructure",
          question: "Which facility & pharmacy capabilities are non-negotiable Knock-Out criteria?",
          answer: "Calibrated -80°C ultra-cold IP storage with continuous telemetry, oncology IV compounding hood supporting D5W-only preparation, and RECIST 1.1 CT/MRI + HRCT chest imaging."
        },
        {
          id: "sqa_3",
          domain: "Patient Population & Biomarker Screening",
          question: "What monthly 2L post-IO NSCLC patient volume is needed to hit 4–6 randomized subjects per site (accounting for ~42% B7-H4+ prevalence)?",
          answer: "Site should see >=8 new 2L NSCLC patients/month (~10–12 screened/year yields 4–5 B7-H4+ randomized subjects)."
        },
        {
          id: "sqa_4",
          domain: "Internal Staff & Regulatory Speed",
          question: "Can sites use a Central IRB/IEC, and what coordinator bandwidth is expected?",
          answer: "Central IRB strongly preferred (<=6 weeks start-up); minimum 1.0 FTE dedicated oncology CRC and <=24h SAE/AESI EDC entry capability."
        },
        {
          id: "sqa_5",
          domain: "Competing Trials",
          question: "What competing trials create severe enrollment cannibalization?",
          answer: ">=2 actively enrolling 2L post-PD-(L)1 all-comer or ADC NSCLC trials without distinct biomarker partitioning is a high cannibalization risk."
        }
      ],
      questionnaire: {
        version: "1.0",
        approved: true,
        approvedBy: "Sarah Chen (VP Clinical Operations)",
        approvedAtUtc: "2026-11-29T17:40:00Z",
        esignCertId: "cesign-sfq-onc301-v1",
        docSha256: "7d91a04bc288f19e6630a12d9984c1105fb27c88a3410ef912b45d67801ca992",
        questions: [
          {
            id: "q_1",
            category: "Clinical Expertise",
            question: "How many interventional Phase II/III thoracic oncology trials (including ADCs) has the PI led in the past 3 years?",
            criticality: 2,
            options: [
              { label: "4+ thoracic trials including >=2 ADC trials", points: 100 },
              { label: "2–3 thoracic trials (1 ADC trial)", points: 70 },
              { label: "0–1 thoracic trials / no prior ADC experience", points: 25 }
            ]
          },
          {
            id: "q_2",
            category: "Equipment & Pharmacy",
            question: "Does the investigational pharmacy have continuous-monitored -80°C ultra-cold storage and sterile oncology IV compounding?",
            criticality: 3,
            options: [
              { label: "Yes — dedicated -80°C freezer with 24/7 telemetry + sterile IV hood", points: 100 },
              { label: "Shared institutional -80°C freezer accessible within same building + IV hood", points: 75 },
              { label: "No -80°C ultra-cold storage available", points: 0, knockout: true }
            ]
          },
          {
            id: "q_3",
            category: "Equipment & Pharmacy",
            question: "Can site radiology perform diagnostic HRCT chest & Q6W RECIST v1.1 CT/MRI with <=5-business-day DICOM upload?",
            criticality: 3,
            options: [
              { label: "Yes — automated PACS DICOM upload <=3 business days + HRCT + pulmonology", points: 100 },
              { label: "Yes — manual coordinator DICOM upload within 5 business days", points: 75 },
              { label: "Unable to commit to Q6W RECIST / HRCT turnaround", points: 0, knockout: true }
            ]
          },
          {
            id: "q_4",
            category: "Patient Population",
            question: "Estimated monthly volume of 2L metastatic NSCLC patients progressing on platinum + anti-PD-(L)1 at your center?",
            criticality: 3,
            options: [
              { label: ">=10 eligible 2L NSCLC patients per month", points: 100 },
              { label: "5–9 eligible 2L NSCLC patients per month", points: 70 },
              { label: "<5 eligible 2L NSCLC patients per month", points: 20 }
            ]
          },
          {
            id: "q_5",
            category: "Patient Population",
            question: "Availability of archival FFPE tumor blocks/slides (<12 months old) or willingness for fresh core biopsy for Central B7-H4 IHC?",
            criticality: 2,
            options: [
              { label: ">85% archival tissue availability + interventional radiology fresh biopsy <7 days", points: 100 },
              { label: "60–85% archival availability; fresh biopsy within 14 days", points: 70 },
              { label: "Frequent tissue release delays (>3 weeks)", points: 20 }
            ]
          },
          {
            id: "q_6",
            category: "Internal Staff & IRB",
            question: "IRB/Ethics pathway and projected contract + regulatory turnaround from package receipt to SIV readiness?",
            criticality: 2,
            options: [
              { label: "Central IRB permitted; parallel CTA/budget <= 8 weeks", points: 100 },
              { label: "Local IRB monthly board; parallel CTA <= 12–14 weeks", points: 65 },
              { label: "Sequential local IRB + legal review > 20 weeks", points: 20 }
            ]
          },
          {
            id: "q_7",
            category: "Internal Staff & IRB",
            question: "Dedicated oncology Study Coordinator & Research Nurse capacity for ONC-301?",
            criticality: 2,
            options: [
              { label: ">=1.0 FTE dedicated oncology CRC + backup CRC (<4 trials/CRC)", points: 100 },
              { label: "0.5–1.0 FTE oncology CRC (5–6 trials/CRC)", points: 65 },
              { label: "Staffing shortage / recruiting new CRC (>7 trials/CRC)", points: 20 }
            ]
          },
          {
            id: "q_8",
            category: "Competing Trials",
            question: "How many competing 2L metastatic NSCLC trials (all-comer or ADC) will be enrolling simultaneously at your center?",
            criticality: 3,
            options: [
              { label: "0 competing 2L all-comer NSCLC trials (or clear biomarker non-overlap)", points: 100 },
              { label: "1 competing trial with clear patient allocation plan", points: 65 },
              { label: "3+ competing 2L NSCLC trials targeting identical post-IO population", points: 10, knockout: true }
            ]
          }
        ]
      },
      sites: [
        {
          id: "site_onc_01",
          siteNumber: "101",
          piFirstName: "Rebecca",
          piLastName: "Halvorsen",
          credentials: "MD, PhD",
          institution: "Massachusetts Thoracic Cancer Center",
          city: "Boston",
          country: "United States",
          piEmail: "r.halvorsen@massthoracic.org",
          source: "Site Miner™ (ClinicalTrials.gov v2 + PubMed)",
          priorTrialsCount: 7,
          priorTrialsSummary: "NCT05128901 (Phase III Trop-2 ADC NSCLC, Top-5 Enroller); NCT04882110 (Phase II HER3 ADC) · 19 PubMed NSCLC papers",
          qcStatus: "Verified",
          stage: "8. Qualification Visit Completed",
          emailTelemetry: { status: "Opened", openCount: 4, lastOpenedAt: "2026-11-26T14:20:00Z", sentAt: "2026-11-25T09:00:00Z" },
          interestResponse: "Interested — Requested CDA & Synopsis",
          cda: {
            sentAt: "2026-11-26T14:25:00Z",
            piSigned: true,
            piSignedBy: "Rebecca Halvorsen, MD, PhD",
            piSignedAt: "2026-11-26T18:10:00Z",
            piCertId: "cesign-pi-101",
            sponsorCounterSigned: true,
            sponsorSignedBy: "David Nader",
            sponsorSignedAt: "2026-11-26T19:05:00Z",
            sponsorCertId: "cesign-sp-101"
          },
          sfqCompleted: true,
          feasibilityScore: 94,
          feasibilityTier: "Green",
          qualifierDecision: "Qualified",
          qualifierNotes: "Flagship ADC center; -80°C telemetry verified, Central IRB, 12+ 2L NSCLC pts/mo, zero competing B7-H4 studies.",
          sqv: {
            modality: "On-Site",
            assignedCra: "Lauren Brooks, Sr. Oncology CRA",
            proposedSlots: ["Mon Nov 30, 2026 · 10:00–12:00 ET", "Tue Dec 01, 2026 · 09:30–11:30 ET"],
            confirmedSlot: "Mon Nov 30, 2026 · 10:00–12:00 ET",
            completedAt: "2026-11-30T17:30:00Z",
            outcomeNotes: "On-site pharmacy -80°C & radiology phantom walk-through passed 100%. Ready for Podium Activate SSU!"
          },
          portalToken: "pitok_demo_onc_101"
        },
        {
          id: "site_onc_02",
          siteNumber: "102",
          piFirstName: "Daniel",
          piLastName: "Kowalski",
          credentials: "MD",
          institution: "Pacific Northwest Oncology Institute",
          city: "Seattle",
          country: "United States",
          piEmail: "d.kowalski@pnwoncology.org",
          source: "CRO Historical High-Enroller Import",
          priorTrialsCount: 5,
          priorTrialsSummary: "NCT05391120 (Phase III 2L NSCLC, 9 randomized in 7 months); NCT04910023 · 11 PubMed papers",
          qcStatus: "Verified",
          stage: "7. Qualification Visit Scheduled",
          emailTelemetry: { status: "Opened", openCount: 3, lastOpenedAt: "2026-11-27T16:12:00Z", sentAt: "2026-11-25T09:00:00Z" },
          interestResponse: "Interested — Requested CDA & Synopsis",
          cda: {
            sentAt: "2026-11-27T16:15:00Z",
            piSigned: true,
            piSignedBy: "Daniel Kowalski, MD",
            piSignedAt: "2026-11-27T20:40:00Z",
            piCertId: "cesign-pi-102",
            sponsorCounterSigned: true,
            sponsorSignedBy: "David Nader",
            sponsorSignedAt: "2026-11-27T21:15:00Z",
            sponsorCertId: "cesign-sp-102"
          },
          sfqCompleted: true,
          feasibilityScore: 89,
          feasibilityTier: "Green",
          qualifierDecision: "Qualified",
          qualifierNotes: "Audited on-site 5 months ago by Apex QA with zero findings; approved for Remote Video SQV.",
          sqv: {
            modality: "Remote Video",
            waiverApprovedBy: "Sarah Chen (VP Clinical Operations)",
            waiverCertId: "cesign-waiv-102",
            waiverReason: "On-site Apex audit completed within past 6 months; -80°C calibration cert verified.",
            assignedCra: "Marcus Vance, Lead CRA",
            proposedSlots: [
              "Wed Dec 09, 2026 · 10:00–12:00 PT",
              "Fri Dec 11, 2026 · 13:00–15:00 PT",
              "Mon Dec 14, 2026 · 09:30–11:30 PT"
            ],
            confirmedSlot: "Wed Dec 09, 2026 · 10:00–12:00 PT",
            completedAt: null
          },
          portalToken: "pitok_demo_onc_102"
        },
        {
          id: "site_onc_03",
          siteNumber: "201",
          piFirstName: "Sophie",
          piLastName: "Moreau",
          credentials: "MD, PhD",
          institution: "Institut Thoracique de Lyon",
          city: "Lyon",
          country: "France",
          piEmail: "s.moreau@thoracique-lyon.fr",
          source: "Site Miner™ (ClinicalTrials.gov v2 + PubMed)",
          priorTrialsCount: 6,
          priorTrialsSummary: "NCT05044219 (Phase III NSCLC ADC); NCT04771822 · 24 PubMed thoracic oncology publications",
          qcStatus: "Verified",
          stage: "6. Questionnaire Completed",
          emailTelemetry: { status: "Opened", openCount: 3, lastOpenedAt: "2026-11-29T10:05:00Z", sentAt: "2026-11-25T09:00:00Z" },
          interestResponse: "Interested — Requested CDA & Synopsis",
          cda: {
            piSigned: true,
            piSignedBy: "Pr. Sophie Moreau",
            piSignedAt: "2026-11-28T11:00:00Z",
            piCertId: "cesign-pi-201",
            sponsorCounterSigned: true,
            sponsorSignedBy: "David Nader",
            sponsorSignedAt: "2026-11-28T14:20:00Z",
            sponsorCertId: "cesign-sp-201"
          },
          sfqCompleted: true,
          feasibilityScore: 86,
          feasibilityTier: "Green",
          qualifierDecision: "Pending",
          qualifierNotes: "",
          sqv: { modality: "On-Site", assignedCra: "Dr. Hannah Lindqvist, Principal CRA", proposedSlots: [], confirmedSlot: "" },
          portalToken: "pitok_demo_onc_201"
        },
        {
          id: "site_onc_04",
          siteNumber: "104",
          piFirstName: "Carlos",
          piLastName: "Mendoza",
          credentials: "MD",
          institution: "Gulf Coast Comprehensive Cancer Network",
          city: "Houston",
          country: "United States",
          piEmail: "c.mendoza@gulfcoastcancer.org",
          source: "CRO Feasibility List Import",
          priorTrialsCount: 3,
          priorTrialsSummary: "NCT05219088 (Phase II NSCLC IO combo); NCT04612900 · 5 PubMed papers",
          qcStatus: "Verified",
          stage: "6. Questionnaire Completed",
          emailTelemetry: { status: "Opened", openCount: 2, lastOpenedAt: "2026-11-29T15:30:00Z", sentAt: "2026-11-25T09:00:00Z" },
          interestResponse: "Interested — Requested CDA & Synopsis",
          cda: {
            piSigned: true,
            piSignedBy: "Carlos Mendoza, MD",
            piSignedAt: "2026-11-28T16:45:00Z",
            piCertId: "cesign-pi-104",
            sponsorCounterSigned: true,
            sponsorSignedBy: "David Nader",
            sponsorSignedAt: "2026-11-28T17:30:00Z",
            sponsorCertId: "cesign-sp-104"
          },
          sfqCompleted: true,
          feasibilityScore: 68,
          feasibilityTier: "Yellow",
          qualifierDecision: "Pending",
          qualifierNotes: "Shared -80°C freezer + 1 competing 2L trial; review patient allocation plan before qualifying.",
          sqv: { modality: "On-Site", assignedCra: "Marcus Vance, Lead CRA", proposedSlots: [], confirmedSlot: "" },
          portalToken: "pitok_demo_onc_104"
        },
        {
          id: "site_onc_05",
          siteNumber: "105",
          piFirstName: "Gregory",
          piLastName: "Whitaker",
          credentials: "DO",
          institution: "Tri-Valley Regional Hematology & Oncology",
          city: "Columbus",
          country: "United States",
          piEmail: "g.whitaker@trivalleyonc.com",
          source: "CRO Feasibility List Import",
          priorTrialsCount: 1,
          priorTrialsSummary: "NCT04998120 (Phase III Adjuvant NSCLC, 1 subject enrolled)",
          qcStatus: "Verified",
          stage: "6. Questionnaire Completed",
          emailTelemetry: { status: "Opened", openCount: 2, lastOpenedAt: "2026-11-29T12:00:00Z", sentAt: "2026-11-25T09:00:00Z" },
          interestResponse: "Interested — Requested CDA & Synopsis",
          cda: {
            piSigned: true,
            piSignedBy: "Gregory Whitaker, DO",
            piSignedAt: "2026-11-28T09:15:00Z",
            piCertId: "cesign-pi-105",
            sponsorCounterSigned: true,
            sponsorSignedBy: "David Nader",
            sponsorSignedAt: "2026-11-28T10:00:00Z",
            sponsorCertId: "cesign-sp-105"
          },
          sfqCompleted: true,
          feasibilityScore: 38,
          feasibilityTier: "Red",
          qualifierDecision: "Rejected",
          qualifierNotes: "Knock-Out on Question #2: Lacks -80°C ultra-cold storage + 3 competing 2L NSCLC trials.",
          sqv: { modality: "On-Site", assignedCra: "", proposedSlots: [], confirmedSlot: "" },
          portalToken: "pitok_demo_onc_105"
        },
        {
          id: "site_onc_06",
          siteNumber: "301",
          piFirstName: "Lukas",
          piLastName: "Bergmann",
          credentials: "Prof. Dr. med.",
          institution: "Universitätsklinikum Heidelberg Thoraxklinik",
          city: "Heidelberg",
          country: "Germany",
          piEmail: "l.bergmann@thorax-hd.de",
          source: "Site Miner™ (ClinicalTrials.gov v2 + PubMed)",
          priorTrialsCount: 8,
          priorTrialsSummary: "NCT05110922 (Phase III ADC NSCLC); NCT04812004 · 31 PubMed NSCLC publications",
          qcStatus: "Verified",
          stage: "3. CDA Sent",
          emailTelemetry: { status: "Clicked Portal", openCount: 3, lastOpenedAt: "2026-12-01T15:10:00Z", sentAt: "2026-11-27T09:00:00Z" },
          interestResponse: "Interested — Signed CDA, Awaiting Sponsor Counter-Signature!",
          cda: {
            sentAt: "2026-11-30T10:00:00Z",
            piSigned: true,
            piSignedBy: "Prof. Dr. med. Lukas Bergmann",
            piSignedAt: "2026-12-01T15:14:00Z",
            piCertId: "cesign-pi-301",
            sponsorCounterSigned: false
          },
          sfqCompleted: false,
          feasibilityScore: null,
          feasibilityTier: null,
          qualifierDecision: "Pending",
          sqv: { modality: "On-Site", assignedCra: "Dr. Hannah Lindqvist, Principal CRA", proposedSlots: [], confirmedSlot: "" },
          portalToken: "pitok_demo_onc_301"
        },
        {
          id: "site_onc_07",
          siteNumber: "401",
          piFirstName: "Haruto",
          piLastName: "Sato",
          credentials: "MD, PhD",
          institution: "Tokyo Metropolitan Cancer & Infectious Diseases Center",
          city: "Tokyo",
          country: "Japan",
          piEmail: "h.sato@tmci-cancer.jp",
          source: "Site Miner™ (ClinicalTrials.gov v2 + PubMed)",
          priorTrialsCount: 6,
          priorTrialsSummary: "NCT05288190 (Phase III ADC NSCLC, ILD Adjudication Lead) · 22 PubMed papers",
          qcStatus: "Verified",
          stage: "5. Synopsis & Questionnaire Sent",
          emailTelemetry: { status: "Opened", openCount: 2, lastOpenedAt: "2026-12-01T08:40:00Z", sentAt: "2026-11-28T09:00:00Z" },
          interestResponse: "Interested — Reviewing Synopsis & Completing SFQ",
          cda: {
            piSigned: true,
            piSignedBy: "Haruto Sato, MD, PhD",
            piSignedAt: "2026-11-30T05:20:00Z",
            piCertId: "cesign-pi-401",
            sponsorCounterSigned: true,
            sponsorSignedBy: "David Nader",
            sponsorSignedAt: "2026-11-30T16:00:00Z",
            sponsorCertId: "cesign-sp-401"
          },
          sfqCompleted: false,
          feasibilityScore: null,
          feasibilityTier: null,
          qualifierDecision: "Pending",
          sqv: { modality: "On-Site", assignedCra: "Kenji Takahashi, Regional CRA", proposedSlots: [], confirmedSlot: "" },
          portalToken: "pitok_demo_onc_401"
        },
        {
          id: "site_onc_08",
          siteNumber: "108",
          piFirstName: "Amara",
          piLastName: "Okafor",
          credentials: "MD, MPH",
          institution: "Emory-Midtown Thoracic Research Winship Center",
          city: "Atlanta",
          country: "United States",
          piEmail: "a.okafor@winshipthoracic.org",
          source: "Site Miner™ (ClinicalTrials.gov v2 + PubMed)",
          priorTrialsCount: 4,
          priorTrialsSummary: "NCT05400192 (Phase II/III Diverse Accrual Leader in NSCLC) · 14 PubMed papers",
          qcStatus: "Verified",
          stage: "1. Interest Email Sent",
          emailTelemetry: { status: "Opened", openCount: 2, lastOpenedAt: "2026-12-01T13:18:00Z", sentAt: "2026-11-30T14:00:00Z" },
          interestResponse: "Awaiting PI Click",
          cda: { piSigned: false, sponsorCounterSigned: false },
          sfqCompleted: false,
          feasibilityScore: null,
          feasibilityTier: null,
          qualifierDecision: "Pending",
          sqv: { modality: "On-Site", assignedCra: "Marcus Vance, Lead CRA", proposedSlots: [], confirmedSlot: "" },
          portalToken: "pitok_demo_onc_108"
        },
        {
          id: "site_onc_09",
          siteNumber: "109",
          piFirstName: "Martin",
          piLastName: "Castellanos",
          credentials: "MD",
          institution: "Southwest Desert Oncology Associates",
          city: "Phoenix",
          country: "United States",
          piEmail: "m.castellanos@swdesertoncology.com",
          source: "CRO Feasibility List Import",
          priorTrialsCount: 2,
          priorTrialsSummary: "NCT05019283 (Phase III 1L NSCLC)",
          qcStatus: "Verified",
          stage: "Declined",
          emailTelemetry: { status: "Declined", openCount: 1, lastOpenedAt: "2026-11-29T19:02:00Z", sentAt: "2026-11-28T09:00:00Z" },
          interestResponse: "Declined: Competing B7-H4 trial active until Q3",
          cda: { piSigned: false, sponsorCounterSigned: false },
          sfqCompleted: false,
          feasibilityScore: null,
          feasibilityTier: null,
          qualifierDecision: "Rejected",
          sqv: { modality: "On-Site", assignedCra: "", proposedSlots: [], confirmedSlot: "" },
          portalToken: "pitok_demo_onc_109"
        },
        {
          id: "site_onc_10",
          siteNumber: "204",
          piFirstName: "Claire",
          piLastName: "Van Der Berg",
          credentials: "MD, PhD",
          institution: "Antwerp University Thoracic Oncology Unit",
          city: "Antwerp",
          country: "Belgium",
          piEmail: "c.vanderberg@uza-thoracic.be",
          source: "Site Miner™ (ClinicalTrials.gov v2 + PubMed)",
          priorTrialsCount: 5,
          priorTrialsSummary: "NCT05311840 (Phase III NSCLC); NCT04890211 · 16 PubMed papers",
          qcStatus: "Verified",
          stage: "0. Initial Feasibility List",
          emailTelemetry: { status: "Not Sent Yet", openCount: 0 },
          interestResponse: "Ready for Outreach",
          cda: { piSigned: false, sponsorCounterSigned: false },
          sfqCompleted: false,
          feasibilityScore: null,
          feasibilityTier: null,
          qualifierDecision: "Pending",
          sqv: { modality: "On-Site", assignedCra: "Dr. Hannah Lindqvist, Principal CRA", proposedSlots: [], confirmedSlot: "" },
          portalToken: "pitok_demo_onc_204"
        }
      ]
    },
    {
      id: "psel_imm_204",
      code: "IMM-204",
      acronym: "CLARITY-UC",
      sponsor: "BioHorizon Immunology",
      phase: "Phase IIb",
      indication: "Moderate-to-Severe Ulcerative Colitis",
      intervention: "BHI-204 Oral Dual TL1A/RIPK1 Modulator",
      targetQualifiedSites: 55,
      siteQualifierName: "Dr. Marcus Sterling (CMO)",
      cdaSignatoryName: "David Nader",
      cdaSignatoryEmail: "select@cadenceclinical.com",
      authorizedWaiverApprovers: ["select@cadenceclinical.com", "m.sterling@biohorizon.io"],
      craRoster: [
        { id: "cra_gi_1", name: "Rachel Kim, Sr. GI CRA", region: "North America", availability: "Tue/Wed/Fri 09:00–16:00 ET" },
        { id: "cra_gi_2", name: "Tomasz Nowak, Lead CEE CRA", region: "Central & Eastern Europe", availability: "Mon/Thu 09:00–16:00 CET" }
      ],
      interestEmailTemplate: {
        subject: "[Phase IIb Ulcerative Colitis — IMM-204 / CLARITY-UC] Investigator Feasibility Invitation",
        body: "Dear {{PI_NAME}},\n\nBioHorizon Immunology invites you to evaluate CLARITY-UC (IMM-204), a randomized double-blind Phase IIb study of an oral dual TL1A/RIPK1 modulator in moderate-to-severe Ulcerative Colitis.\n\nClick below if you wish to execute a Mutual CDA via Cadence e-Sign and review the Protocol Synopsis."
      },
      cdaTemplateText: "MUTUAL CDA — BIOHORIZON IMMUNOLOGY STUDY IMM-204 (CLARITY-UC). Confidential Information protected for 5 years.",
      synopsisText: "CONFIDENTIAL SYNOPSIS — IMM-204: N=240, 1:1:1 Double-Blind Oral QD, Primary Endpoint: Week 12 Modified Mayo Clinical Remission via Blinded Central HD Endoscopy + Daily eDiary.",
      sponsorCapabilityQa: [
        { id: "gi_1", domain: "Endoscopy Infrastructure", question: "HD video endoscopy requirement?", answer: "Must support uncompressed MP4 upload within 48h for 72h Central Reader eligibility confirmation." }
      ],
      questionnaire: {
        version: "1.0",
        approved: true,
        approvedBy: "Dr. Marcus Sterling",
        approvedAtUtc: "2026-11-28T15:00:00Z",
        esignCertId: "cesign-sfq-imm204-v1",
        docSha256: "3c1189fa72d0194e882b4c6510a9f23411bc8e094321ab77d650912ef43a8810",
        questions: [
          {
            id: "gi_q1",
            category: "Equipment & Pharmacy",
            question: "HD ileocolonoscopy video capture compatible with Central Endoscopy Portal upload <=48h?",
            criticality: 3,
            options: [
              { label: "Yes — experienced with central IBD endoscopy read portals", points: 100 },
              { label: "Requires sponsor-loaned capture box", points: 75 },
              { label: "No video export permitted by hospital IT", points: 0, knockout: true }
            ]
          },
          {
            id: "gi_q2",
            category: "Patient Population",
            question: "Active IBD clinic cohort of biologic/advanced-therapy-experienced UC patients?",
            criticality: 3,
            options: [
              { label: ">400 active UC patients (>6 biologic-refractory flares/month)", points: 100 },
              { label: "150–400 active UC patients (3–5 flares/month)", points: 70 },
              { label: "<150 active UC patients", points: 25 }
            ]
          }
        ]
      },
      sites: [
        {
          id: "site_imm_01",
          siteNumber: "101",
          piFirstName: "Jonathan",
          piLastName: "Rubin",
          credentials: "MD",
          institution: "Midwest Inflammatory Bowel Disease Center",
          city: "Chicago",
          country: "United States",
          piEmail: "j.rubin@midwestibd.org",
          source: "Site Miner™ (ClinicalTrials.gov v2 + PubMed)",
          priorTrialsCount: 9,
          priorTrialsSummary: "NCT05192011 (Phase III TL1A mAb UC); NCT04872210 · 28 PubMed IBD papers",
          qcStatus: "Verified",
          stage: "8. Qualification Visit Completed",
          emailTelemetry: { status: "Opened", openCount: 3, lastOpenedAt: "2026-11-29T10:00:00Z", sentAt: "2026-11-26T09:00:00Z" },
          interestResponse: "Interested — Completed Full Cycle",
          cda: { piSigned: true, piSignedBy: "Jonathan Rubin, MD", sponsorCounterSigned: true, sponsorSignedBy: "David Nader", piCertId: "cesign-pi-gi1", sponsorCertId: "cesign-sp-gi1" },
          sfqCompleted: true,
          feasibilityScore: 96,
          feasibilityTier: "Green",
          qualifierDecision: "Qualified",
          qualifierNotes: "Premier TL1A experienced IBD center.",
          sqv: { modality: "On-Site", assignedCra: "Rachel Kim, Sr. GI CRA", confirmedSlot: "Tue Dec 01, 2026 · 10:00–12:00 CT", completedAt: "2026-12-01T16:30:00Z" },
          portalToken: "pitok_demo_imm_101"
        }
      ]
    },
    {
      id: "psel_crd_405",
      code: "CRD-405",
      acronym: "VALOR-HF",
      sponsor: "Vanguard Cardiometabolics, Inc.",
      phase: "Phase III",
      indication: "Chronic Heart Failure with Reduced Ejection Fraction (HFrEF, LVEF <=40%)",
      intervention: "VGC-405 Oral Selective Cardiac Myosin Modulator (25 mg -> 50 mg BID)",
      targetQualifiedSites: 42,
      siteQualifierName: "Dr. Marcus Vance (VP Clinical Development)",
      cdaSignatoryName: "Maya Lin",
      cdaSignatoryEmail: "m.lin@vanguardcardio.com",
      authorizedWaiverApprovers: ["select@cadenceclinical.com", "m.vance@vanguardcardio.com"],
      craRoster: [
        { id: "cra_cv_1", name: "Claire Ashford, Lead Cardiovascular CRA", region: "UK & Western Europe", availability: "Tue/Thu 09:30–16:00 GMT" },
        { id: "cra_cv_2", name: "Daniel Mercer, Principal Cardiology CRA", region: "North America", availability: "Mon/Wed/Fri 09:00–16:30 ET" }
      ],
      interestEmailTemplate: {
        subject: "[Phase III HFrEF Outcomes — CRD-405 / VALOR-HF] Investigator Feasibility Invitation",
        body: "Dear {{PI_NAME}},\n\nVanguard Cardiometabolics invites your Heart Failure program to evaluate VALOR-HF (CRD-405), a Phase III randomized, double-blind, placebo-controlled outcomes trial (N=680 across 42 centers) of oral selective cardiac myosin modulator VGC-405 on top of standard GDMT in chronic HFrEF (LVEF <=40%).\n\nPlease indicate below whether you would like to execute our Mutual CDA via Cadence e-Sign and receive the Protocol Synopsis & Electronic Feasibility Questionnaire."
      },
      cdaTemplateText: "MUTUAL CONFIDENTIAL DISCLOSURE AGREEMENT — VANGUARD CARDIOMETABOLICS STUDY CRD-405 (VALOR-HF). Protects Protocol v2.0 & IB Ed. 3.0 for 5 years under 21 CFR Part 11 Cadence e-Sign.",
      synopsisText: "CONFIDENTIAL SYNOPSIS — CRD-405 (VALOR-HF): N=680, 1:1 Double-Blind VGC-405 (25->50 mg BID PK/Echo-guided titration) vs Placebo on 4-pillar GDMT. Primary Endpoint: Time to CEC-Adjudicated CV Death or Worsening HF Event.",
      sponsorCapabilityQa: [
        { id: "cv_qa_1", domain: "Echocardiography Core Lab", question: "2D/3D DICOM echocardiography capability?", answer: "Dedicated cardiac sonographer able to upload Simpson biplane LVEF DICOM studies within 24h for 72h Core Lab read." },
        { id: "cv_qa_2", domain: "GDMT HFrEF Cohort", question: "Active outpatient HFrEF clinic volume?", answer: "At least 250 active NYHA II-IV HFrEF patients on contemporary SGLT2i/ARNI background therapy." }
      ],
      questionnaire: {
        version: "1.0",
        approved: true,
        approvedBy: "Dr. Marcus Vance",
        approvedAtUtc: "2026-10-28T14:20:00Z",
        esignCertId: "cesign-sfq-crd405-v1",
        docSha256: "7b4059fa72d0194e882b4c6510a9f23411bc8e094321ab77d650912ef43a4051",
        questions: [
          {
            id: "cv_q1",
            category: "Equipment & Core Lab",
            question: "Can your echocardiography lab transmit uncompressed DICOM 2D/3D TTE loops to a Central Echo Core Lab within 24 hours?",
            criticality: 3,
            options: [
              { label: "Yes — certified Echo Core Lab DICOM portal workflow in place", points: 100 },
              { label: "Yes — after hospital IT firewall whitelist (~2 weeks)", points: 75 },
              { label: "No — local echo reports only without DICOM export", points: 0, knockout: true }
            ]
          },
          {
            id: "cv_q2",
            category: "Patient Population",
            question: "Active chronic HFrEF (LVEF <=40%) clinic population on stable SGLT2i + ARNI/ACEi/ARB + Beta-Blocker therapy?",
            criticality: 3,
            options: [
              { label: ">400 active HFrEF patients (>=3–4 eligible enrollments/month)", points: 100 },
              { label: "200–400 active HFrEF patients (1–2 enrollments/month)", points: 75 },
              { label: "<200 active HFrEF patients", points: 30 }
            ]
          },
          {
            id: "cv_q3",
            category: "Clinical & Research Expertise",
            question: "Prior Phase III CEC-adjudicated Heart Failure outcomes trial experience (e.g., DAPA-HF, VICTORIA, GALACTIC-HF) in past 5 years?",
            criticality: 2,
            options: [
              { label: ">=3 Phase III HF outcomes trials with <1% lost-to-follow-up", points: 100 },
              { label: "1–2 Phase II/III HF trials", points: 75 },
              { label: "No prior CEC-adjudicated HF outcomes trials", points: 25 }
            ]
          }
        ]
      },
      sites: [
        {
          id: "site_crd_301",
          siteNumber: "301",
          piFirstName: "Arthur",
          piLastName: "Pendelton",
          credentials: "MD, FACC",
          institution: "Cleveland Heart & Vascular Institute",
          city: "Cleveland",
          country: "United States",
          piEmail: "a.pendelton@clevelandheart.org",
          source: "Site Miner™ (ClinicalTrials.gov v2 + PubMed)",
          priorTrialsCount: 11,
          priorTrialsSummary: "NCT03877237 (GALACTIC-HF Top US Enroller); NCT03036124 (DAPA-HF) · 34 PubMed HFrEF papers",
          qcStatus: "Verified",
          stage: "8. Qualification Visit Completed",
          emailTelemetry: { status: "Opened", openCount: 4, lastOpenedAt: "2026-11-04T14:15:00Z", sentAt: "2026-10-29T09:00:00Z" },
          interestResponse: "Interested — Completed Full Cycle",
          cda: { piSigned: true, piSignedBy: "Arthur Pendelton, MD, FACC", sponsorCounterSigned: true, sponsorSignedBy: "Maya Lin", piCertId: "cesign-pi-crd301", sponsorCertId: "cesign-sp-crd301" },
          sfqCompleted: true,
          feasibilityScore: 98,
          feasibilityTier: "Green",
          qualifierDecision: "Qualified",
          qualifierNotes: "Flagship US HFrEF & transplant center; Echo Core Lab pre-certified.",
          sqv: { modality: "On-Site", assignedCra: "Daniel Mercer, Principal Cardiology CRA", confirmedSlot: "Wed Nov 11, 2026 · 10:00–12:30 ET", completedAt: "2026-11-11T17:45:00Z" },
          portalToken: "pitok_demo_crd_301"
        },
        {
          id: "site_crd_304",
          siteNumber: "304",
          piFirstName: "Camille",
          piLastName: "Bouchard",
          credentials: "MD, FRCPC",
          institution: "Toronto General Peter Munk Cardiac Centre",
          city: "Toronto",
          country: "Canada",
          piEmail: "c.bouchard@uhn-cardiac.ca",
          source: "Site Miner™ (ClinicalTrials.gov v2 + PubMed)",
          priorTrialsCount: 8,
          priorTrialsSummary: "NCT04393558 (Phase III HFrEF); NCT03521946 · 22 PubMed HF remodeling papers",
          qcStatus: "Verified",
          stage: "7. Qualification Visit Scheduled",
          emailTelemetry: { status: "Opened", openCount: 3, lastOpenedAt: "2026-11-09T11:20:00Z", sentAt: "2026-10-29T09:00:00Z" },
          interestResponse: "Interested — CDA & SFQ Completed",
          cda: { piSigned: true, piSignedBy: "Camille Bouchard, MD, FRCPC", sponsorCounterSigned: true, sponsorSignedBy: "Maya Lin", piCertId: "cesign-pi-crd304", sponsorCertId: "cesign-sp-crd304" },
          sfqCompleted: true,
          feasibilityScore: 92,
          feasibilityTier: "Green",
          qualifierDecision: "Qualified",
          qualifierNotes: "High-volume Canadian HFrEF referral clinic.",
          sqv: { modality: "Remote Video", assignedCra: "Daniel Mercer, Principal Cardiology CRA", confirmedSlot: "Fri Nov 20, 2026 · 13:00–14:30 ET" },
          portalToken: "pitok_demo_crd_304"
        },
        {
          id: "site_crd_402",
          siteNumber: "402",
          piFirstName: "Alistair",
          piLastName: "Graham",
          credentials: "MD, FRCP",
          institution: "Royal Brompton & Harefield Heart Centre",
          city: "London",
          country: "United Kingdom",
          piEmail: "a.graham@rbht-cardio.nhs.uk",
          source: "Sponsor Prior HF Network",
          priorTrialsCount: 14,
          priorTrialsSummary: "UK National Lead on 3 Phase III HFrEF outcomes trials · 41 PubMed papers",
          qcStatus: "Verified",
          stage: "6. Questionnaire Completed",
          emailTelemetry: { status: "Opened", openCount: 3, lastOpenedAt: "2026-11-18T16:10:00Z", sentAt: "2026-10-30T09:00:00Z" },
          interestResponse: "Interested — Awaiting Qualifier Decision",
          cda: { piSigned: true, piSignedBy: "Prof. Alistair Graham, MD, FRCP", sponsorCounterSigned: true, sponsorSignedBy: "Maya Lin", piCertId: "cesign-pi-crd402", sponsorCertId: "cesign-sp-crd402" },
          sfqCompleted: true,
          feasibilityScore: 89,
          feasibilityTier: "Green",
          qualifierDecision: "Pending",
          sqv: { modality: "On-Site", assignedCra: "Claire Ashford, Lead Cardiovascular CRA", proposedSlots: ["Tue Dec 29, 2026 · 10:00 GMT", "Thu Dec 31, 2026 · 14:00 GMT"], confirmedSlot: "" },
          portalToken: "pitok_demo_crd_402"
        },
        {
          id: "site_crd_408",
          siteNumber: "408",
          piFirstName: "Hendrik",
          piLastName: "Van Dijk",
          credentials: "MD, PhD",
          institution: "Amsterdam UMC Heart Center",
          city: "Amsterdam",
          country: "Netherlands",
          piEmail: "h.vandijk@amsterdamumc-cardio.nl",
          source: "Site Miner™ (ClinicalTrials.gov v2 + PubMed)",
          priorTrialsCount: 6,
          priorTrialsSummary: "NCT04190121 (Phase IIb Myosin Modulator); 19 PubMed Echocardiography papers",
          qcStatus: "Verified",
          stage: "3. CDA Signed by PI (Counter-Sign Needed)",
          emailTelemetry: { status: "Opened", openCount: 2, lastOpenedAt: "2026-12-20T13:05:00Z", sentAt: "2026-12-18T09:00:00Z" },
          interestResponse: "Interested — PI Signed CDA",
          cda: { piSigned: true, piSignedBy: "Hendrik Van Dijk, MD, PhD", piSignedAt: "2026-12-20T13:08:00Z", sponsorCounterSigned: false, piCertId: "cesign-pi-crd408" },
          sfqCompleted: false,
          feasibilityScore: null,
          feasibilityTier: null,
          qualifierDecision: "Pending",
          sqv: { modality: "On-Site", assignedCra: "Claire Ashford, Lead Cardiovascular CRA", proposedSlots: [], confirmedSlot: "" },
          portalToken: "pitok_demo_crd_408"
        }
      ]
    }
  ];

  window.PSEL_SAMPLES = SAMPLES;
})();
