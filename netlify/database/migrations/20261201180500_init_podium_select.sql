-- Podium Select — Site Feasibility CRM, Site Miner, Cadence e-Sign CDA, Weighted SFQ & SQV Polling

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'feasibility_lead',
  functional_title TEXT DEFAULT '',
  organization TEXT DEFAULT '',
  can_approve_sqv_waiver BOOLEAN NOT NULL DEFAULT FALSE,
  is_cda_signatory BOOLEAN NOT NULL DEFAULT FALSE,
  alerts_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  allowed_study_ids JSONB DEFAULT NULL,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS feasibility_studies (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  sponsor TEXT NOT NULL DEFAULT '',
  payload JSONB NOT NULL,
  updated_by TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- External PI Token Routing Table (powers 1x1 open-tracking pixel & PI self-service portal for Interest, CDA, SFQ & SQV Poll)
CREATE TABLE IF NOT EXISTS pi_portal_tokens (
  token TEXT PRIMARY KEY,
  study_id TEXT NOT NULL,
  site_id TEXT NOT NULL,
  pi_email TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_opened_at TIMESTAMPTZ,
  open_count INT NOT NULL DEFAULT 0
);

-- Cadence e-Sign Append-Only 21 CFR Part 11 Audit Log (CDA Dual-Sign, Questionnaire Sign-Off, SQV Waiver Sign-Off)
CREATE TABLE IF NOT EXISTS cadence_esign_audit_log (
  id TEXT PRIMARY KEY,
  study_id TEXT NOT NULL,
  study_code TEXT NOT NULL,
  record_type TEXT NOT NULL, -- 'CDA_PI' | 'CDA_SPONSOR_COUNTERSIGN' | 'SFQ_APPROVAL' | 'SQV_WAIVER_APPROVAL'
  record_id TEXT NOT NULL,
  doc_sha256 TEXT NOT NULL,
  signer_printed_name TEXT NOT NULL,
  signer_email TEXT NOT NULL,
  signer_role TEXT NOT NULL,
  signature_meaning TEXT NOT NULL,
  auth_method TEXT NOT NULL,
  signed_at_utc TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS select_notifications (
  id TEXT PRIMARY KEY,
  study_id TEXT NOT NULL,
  study_code TEXT NOT NULL,
  site_id TEXT DEFAULT '',
  event_type TEXT NOT NULL,
  headline TEXT NOT NULL,
  detail TEXT DEFAULT '',
  unread BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
