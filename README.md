# QuantumLeap — Zero-Training Indian K-12 School OS (Sprint 0 Interactive Demo)

A streamlined, zero-backend, client-side interactive demo showcasing all **6 core portals** of **QuantumLeap** — built for Indian CBSE, ICSE, IB & State Board private schools and hosted cleanly on **GitHub Pages**.

## Quick Start (Local)
```bash
npm install
npm run dev
```

## Build Static Bundle
```bash
npm run build
```

## Persona Demo Walkthrough (3-Minute Script)
1. **Trustee (`Command Center`):** Switch campuses (`Pune / Jaipur / Indore`), click **Nudge** on an overdue Fee Aging Bucket, **Approve/Reject** a clerk's waiver request, and click **7 PM WA Digest** to preview the zero-login WhatsApp summary.
2. **Accountant (`Fees & Tally`):** Press **`F8`** (or `Ctrl+K`), collect a fee in **Exempt (`SAC 999293`)** or **Taxable (`18% GST`)** mode, open the printable A4/80mm thermal PDF receipt, check **Daybook (`F9`)**, or preview **Tally Prime XML Sync (`₹0.00` variance)**.
3. **Teacher (`Academics`):** Toggle **Offline Sim ON**, mark a student `A`, submit to watch SQLite offline queuing, toggle online to fire `<60s` WhatsApp alerts, post a diary note (Quiet Hours active), or assign an **Auto-Substitute**.
4. **Parent (`Parent App`):** Toggle **Phone Frame**, switch siblings, hit **1-Tap Pay via UPI** (combined dues + optional 6-mo EMI preview), acknowledge circulars, and submit a leave request that shows up live in the Teacher portal!
5. **Counsellor (`Admissions CRM`):** Toggle **Standalone ₹19,999 Wedge Mode**, inspect **Paperless KYC**, and click **1-Click Enrol** — promoting the student directly into the live Fee Ledger.
6. **Admin (`Onboarding & Ops`):** Test **Entab / Fedena / Excel** AI Migration Presets, run the **2,000-Parent WhatsApp Blast**, review **Statutory Payroll (EPF/ESI/PT/TDS)**, toggle **7:1 Sunlight Mode** on OTP Gate Pass (sample OTP: `4821`), and inspect **UDISE+ Readiness**.

## Sprint 0 Docs Included (`docs/`)
- `00-brand-tokens-glossary.md` & `design-tokens.json` (`QUAN-91`)
- `01-trustee-command-center.md` (`QUAN-81`)
- `02-finance-fees-gst-tally.md` (`QUAN-82`)
- `03-teacher-academic-portal.md` (`QUAN-83`)
- `04-parent-student-super-app.md` (`QUAN-84`)
- `05-admissions-growth-crm.md` (`QUAN-85`)
- `06-onboarding-ops-compliance.md` (`QUAN-86`)
- `07-adrs-er-schema-kyc-checklist.md` (`QUAN-93`)
- `08-design-partner-loi-kit.md` (`QUAN-92`)
- `sample-legacy-import.csv`

## GitHub Pages Deployment
Push to `main` — `.github/workflows/deploy-pages.yml` builds `dist/`, copies `index.html → 404.html`, and deploys automatically via `actions/deploy-pages`.
