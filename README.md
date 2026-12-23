# QuantumLeap — Zero-Training Indian K-12 School OS (Interactive Demo · v5)

**Live Demo:** https://gajendra1987.github.io/quantumleap-erp-demo/

A zero-backend, client-side interactive demo showcasing **QuantumLeap** — a next-generation Indian K-12 School ERP SaaS built for **CBSE, ICSE, IB & State Board** private schools, hosted on **GitHub Pages**.

All state runs locally in browser `localStorage` (`quantumleap_demo_state_v5`) with synthetic demo data — no personal or student data leaves the browser.

## What's New in v5 (`v5.0-demo`)
- **White-Label School Brand Studio (`Brand` button in header):** 6 curated K-12 presets (`Trust Indigo`, `Royal Emerald`, `Heritage Maroon`, `Oxford Navy`, `Vidya Amber`, `Horizon Teal`), custom hex color picker, live WCAG 2.1 AA contrast checker (`>= 4.5:1`), customizable School Name, Tagline, Crest, and Affiliation line. Dynamically updates CSS custom properties (`--color-indigo-50..950`, `--color-brand*`) across every portal, chart, Parent App checkout card, printable **NEP HPC Marksheet**, and **Exempt Fee Receipt**.
- **Reports & Marksheets (`Reports & Marksheets`):** Bulk Marksheet Register with live **CBSE / ICSE / IB** board switcher, term selector (`PT-1`, `Half-Yearly`, `Pre-Board`, `Annual`), class filter, cohort KPIs, single-source-of-truth marks & ranks, printable HPC modal, CSV export, R2 PDF pre-render queue action, **Publish to Parents** (synced to WA Outbox + Audit Log), plus a **Report Library (8 downloadable CSVs)**.
- **Teacher Self-KPI & My Classes Student KPIs (`Teacher Portal` → `My KPIs` & `My Classes KPIs`):** Private teacher self-coaching cockpit with a Trend-vs-Target SVG chart, 3 horizons (`Short`, `Medium`, `Long`), NEP 50-hr PD progress bar, interactive **Perfect My Trend** habit/goal tracker, and class-scoped student KPI tables covering every student across all classes the teacher teaches.
- **3-Horizon Student & Teacher KPI Hub (`KPI Hub`):** Toggle between **Students** and **Teachers** across **Short-Term (7–30 days · Leading)**, **Medium-Term (Term/Quarter · Trajectory)**, and **Long-Term (1–3 years · Outcomes)** with inline SVG sparklines, DPDP Act 2023 guardrails, non-punitive learning value-add faculty evaluation, and 1-click interventions (`HPC`, `Parent WA` check-in, `Peer Mentor` / `Assign PD`).

## Quick Start (Local)
```bash
npm install
npm run dev
```

## Build Static Bundle
```bash
npm run build
```

## Persona Demo Walkthrough
1. **Trustee (`Command Center`):** Switch campuses (`Pune / Jaipur / Indore`), check **Staff Cost / Fee %**, nudge overdue Fee Aging buckets, approve/reject waiver requests, preview the **7 PM WA Digest**, and open the **ROI Calculator** or **SaaS Plans**.
2. **Principal (`Principal Pulse`):** Review daily attendance, syllabus progress, pending approvals, and jump straight into **Reports & Marksheets** or **Student & Teacher KPIs**.
3. **Accountant (`Fees & Tally`):** Press **`F8`** (or `Ctrl+K`), collect a fee in **Exempt (`SAC 999293`)** or **Taxable (`18% GST`)** mode with Tuition-first partial allocation, inspect A4/80mm thermal receipts, check **Daybook (`F9`)**, and export **balanced Tally Prime XML** (including sequential `Journal` reversals).
4. **Teacher (`Academics`):** Toggle **Offline Sim ON**, mark a student `A`, submit to queue offline, reconnect to fire `<60s` WhatsApp alerts, post a diary note (Quiet Hours active), or assign an **Auto-Substitute**.
5. **Parent (`Parent App`):** Toggle **Phone Frame**, switch siblings, pay combined or single-sibling dues via **1-Tap UPI** (with optional 6-mo EMI preview), acknowledge circulars, book PTM slots, manage DPDP consent, and open branded **NEP HPC** reports & receipts.
6. **Counsellor (`Admissions CRM`):** Toggle **Standalone ₹19,999 Wedge Mode**, add **`+ New Student Enquiry`**, verify **Paperless KYC**, and click **1-Click Enrol** to promote directly into the live Fee Ledger.
7. **Admin (`Onboarding & Ops`):** Test the **48-Hour Go-Live** timeline, **1-click Sample Entab CSV** import with sibling auto-detection, **2,000-Parent WhatsApp Blast**, **Statutory Payroll (EPF/ESI/PT/TDS)**, **RTE 12(1)(c) claim batch**, **Fleet Safety**, **7:1 Sunlight Mode** OTP Gate Pass (`4821`), and inline **UDISE+ Readiness** fixes.
8. **Reports, KPIs & White-Label:** Click **Brand** in the header to re-theme the entire OS live, then explore **Reports & Marksheets** and **KPI Hub** across all 3 time horizons.

## Release History
- **`v5.0-demo`** — White-Label Brand Studio, Reports & Marksheets module, 3-Horizon Student & Teacher KPI Hub
- **`v4.0-demo-freeze`** — Taxable vs. exempt `livePending` fix, Tuition-first partial allocation, Tally `Journal` reversals, sibling CSV detect, 48-hr timeline, Staff Cost / Fee % KPI, SaaS Plans modal, CBSE/ICSE/IB HPC switcher & DPDP footer
- **`v3`** — Principal Pulse, Student 360 drawer, NEP HPC modal, WA Outbox, ROI Calculator, balanced Tally XML, 1-click Sample CSV, Fleet Safety & RTE claims
- **`v2`** — Full 6-role CRUD audit (`+ New Student Enquiry`, Student Master/TC, `F2` working date, Audit Log, PTM, DPDP & Visitor check-in)
- **`v1`** — Sprint 0 UX specs, design tokens, ADRs, ER schema, LOI kit & initial GitHub Pages demo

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
