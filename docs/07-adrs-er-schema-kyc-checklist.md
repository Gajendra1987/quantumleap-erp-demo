# `[S0-13]` Cloud-Native ADRs, Core Ledger ER Schema & External KYC Checklist

> **Ticket:** `QUAN-93` · **Parent Epic:** `QUAN-1` · **Principle:** *12-Factor Cloud-Native · Zero Early AWS Lock-In · Ultra-Low Day-1 Burn*

---

## 1. Architecture Decision Records (ADRs)

| ADR | Decision | Rationale | Upgrade Path (Post-Revenue) |
| :--- | :--- | :--- | :--- |
| **ADR-01** | **Dockerized Node/TS (Fastify) or Go API + React/Vite SPA** | Single portable container artifact, ultra-fast cold starts, small team velocity | Horizontal autoscaling on any K8s/ECS/Fly |
| **ADR-02** | **Pooled PostgreSQL + PgBouncer + Row-Level Security (`FORCE RLS`)** | Keep infra cost `< ₹2.50/student/mo` at scale vs. expensive DB-per-tenant | Optional Silo DB for 10K+ student trusts |
| **ADR-03** | **Portable Queue: Redis + BullMQ** | Zero AWS SQS lock-in; handles retries, delayed fee reminders & dead letters | Adapter interface swaps cleanly to SQS/NATS |
| **ADR-04** | **Object Storage: Cloudflare R2 (S3-compatible)** | **Zero egress fees** — turns 500k result-day PDF downloads into near-free CDN hits | Standard S3 SDK works against any endpoint |
| **ADR-05** | **Early Hosting: Railway / Fly.io / Hetzner / DO India** | Cut Day-1 infra spend ~70% vs. full AWS RDS/Multi-AZ DR | Terraform cutover to **AWS `ap-south-1` + DR `ap-south-2`** in Phase 3 (`QUAN-69`) |
| **ADR-06** | **i18n: English-only active, ICU JSON keys externalized** | Faster MVP ship, zero refactor when adding `hi/mr/ta/te/kn/gu` | Flag-driven bundle activation (`QUAN-70`) |

---

## 2. Core Multi-Tenant ER Schema (Postgres + RLS Draft)

```sql
-- Every tenant-scoped table enforces:
-- ALTER TABLE <table> ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE <table> FORCE ROW LEVEL SECURITY;
-- CREATE POLICY tenant_isolation ON <table>
--   USING (tenant_id = current_setting('app.current_tenant_id')::uuid);

CREATE TABLE tenants (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  legal_entity_type TEXT CHECK (legal_entity_type IN ('trust','society','section8')),
  board TEXT CHECK (board IN ('CBSE','ICSE','IB','STATE')),
  active_locale TEXT NOT NULL DEFAULT 'en',
  crm_only_mode BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE academic_years (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  label TEXT NOT NULL, -- e.g. '2026-27'
  starts_on DATE NOT NULL,
  ends_on DATE NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE guardians (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  full_name TEXT NOT NULL,
  phone_e164 TEXT NOT NULL, -- '+91XXXXXXXXXX'
  email TEXT,
  UNIQUE (tenant_id, phone_e164)
);

CREATE TABLE students (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  academic_year_id UUID NOT NULL REFERENCES academic_years(id),
  primary_guardian_id UUID NOT NULL REFERENCES guardians(id),
  admission_no TEXT NOT NULL,
  full_name TEXT NOT NULL,
  grade TEXT NOT NULL,
  section TEXT NOT NULL,
  is_rte_quota BOOLEAN NOT NULL DEFAULT false,
  apaar_id TEXT,
  pen_number TEXT,
  status TEXT NOT NULL DEFAULT 'active', -- active | archived_tc
  UNIQUE (tenant_id, admission_no)
);

-- Immutable Double-Entry Fee Ledger (NEVER update/delete rows; reverse via journal!)
CREATE TABLE fee_ledger_entries (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  academic_year_id UUID NOT NULL REFERENCES academic_years(id),
  student_id UUID NOT NULL REFERENCES students(id),
  receivable_bucket TEXT NOT NULL CHECK (receivable_bucket IN ('parent','rte_govt')),
  gst_class TEXT NOT NULL CHECK (gst_class IN ('exempt_999293','taxable')),
  entry_type TEXT NOT NULL CHECK (entry_type IN ('demand','fine','payment','waiver','reversal','refund')),
  amount_paise BIGINT NOT NULL, -- Store integer paise to prevent float drift!
  direction TEXT NOT NULL CHECK (direction IN ('debit','credit')),
  pg_order_id UNIQUE NULL, -- Idempotency guard for UPI webhooks
  receipt_no TEXT,
  created_by UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- DPDP Act 2023 Sec. 9 Verifiable Parental Consent Vault
CREATE TABLE parental_consents (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  guardian_id UUID NOT NULL REFERENCES guardians(id),
  student_id UUID NOT NULL REFERENCES students(id),
  purpose TEXT NOT NULL, -- erp_core | whatsapp_alerts | academic_alerts
  policy_version TEXT NOT NULL,
  verification_method TEXT NOT NULL, -- wa_magic_link | phone_otp
  granted_at TIMESTAMPTZ NOT NULL,
  withdrawn_at TIMESTAMPTZ
);

-- Append-Only Audit Log (DB trigger blocks UPDATE / DELETE)
CREATE TABLE audit_logs (
  id BIGSERIAL PRIMARY KEY,
  tenant_id UUID NOT NULL,
  actor_id UUID NOT NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  before_json JSONB,
  after_json JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

---

## 3. External KYC Lead-Time Checklist *(Founder Action Required — 7 to 14 Days)*

- [ ] **Meta WhatsApp Business API (BSP — Gupshup / Interakt / Meta Cloud Direct):**
  - Company GST / Certificate of Incorporation + verified business website + display name (`QuantumLeap OS`).
  - Submit first 5 **Utility Templates**: `fee_reminder_upi`, `fee_receipt_ready`, `attendance_absent_alert`, `waiver_approval_req`, `parent_magic_invite`.
- [ ] **Payment Gateway (Razorpay / Cashfree) + Route/Split Settlements:**
  - Company PAN, Current Bank Account cancelled cheque, GSTIN (for SaaS billing), Board Resolution / Authorized Signatory KYC.
  - Enable **Route / Easy Split** sandbox & request prod activation for multi-trust bank account payouts.
