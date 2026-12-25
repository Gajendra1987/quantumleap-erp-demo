# QuantumLeap — Zero-Training Indian K-12 School OS (Client-Ready Demo · v7.0)

**Live Demo:** https://gajendra1987.github.io/quantumleap-erp-demo/

A zero-backend, client-side interactive demo showcasing **QuantumLeap** — a next-generation Indian K-12 School ERP SaaS built for **CBSE, ICSE, IB & State Board** private schools, hosted on **GitHub Pages**.

All state runs locally in browser `localStorage` (`quantumleap_demo_state_v7`) with synthetic demo data — no personal or student data leaves the browser.

## What's New in v6.0 Final (`v6.0-final-demo`)
- **Zero White-Label Leaks:** Dynamic school brand name, crest, affiliation, and Tailwind v4 color ramp propagate consistently across every portal, **split Fee Receipt (`Tuition A/C`)**, **Tally Payout Entity column**, **7 PM WA Digest**, and **NEP HPC Marksheet**.
- **Accounting Integrity Fixes:** Reversing a receipt or bouncing a cheque accurately restores `tuition`, `bus`, and `fine` sub-balances (with taxable guard). Dynamic **RTE Claim Batch (`Q3`, `Q4`, …)** numbering.
- **Dynamic Campus-Scoped Charts:** Switching `All 3 → Pune / Jaipur / Indore` in Command Center dynamically updates **Aging Bucket bars, counts, amounts**, and the **90-Day Cash-Flow forecast**.
- **Publish-to-Parent Live Loop & Visual Bus Route:** Publishing any board/term in **Reports & Marksheets** immediately unlocks it inside the **Parent App**, alongside a live **GPS Bus Route progress bar**.
- **Full Teacher Portal:** Added **Weekly Period Timetable** with live substitution overlays, expanded **Marks & NEP HPC** entry to show all active students with class filter (replacing the 5-row slice), plus **My KPIs** & **My Classes KPIs**.
- **IB MYP Accuracy & Real Exports:** Board-specific `IB` headers (`Formative/Summative/MYP Level 1–7`) and student-specific HPC reflections; real CSV downloads on **UDISE+ 1-Click Export** and **Bank NEFT + Form 24Q**; Receipt **Send on WhatsApp** and **Gate Pass OTP** now log directly to **WA Outbox** and **Audit Log**.
- **Phase 2–3 Roadmap Modal:** Transparently previews Library, Hostel, Inventory, Biometric Sync, Vernacular Scripts, SSO/RBAC, Predictive AI, and NBFC EMI API.

### Core Showcase Capabilities (v5.0–v5.1)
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
- **`v7.0-school-setup-master`** — Added full-fledged **`School Setup (Masters)`** module (`SetupMasterView.jsx`, 8 live CRUD screens in collapsible left nav for Trustee & Principal): **Campuses & Banks**, **Classes & Subjects** (live-synced into `TeacherView → Marks Grid`!), **Fee Heads & Bus Zones** (live-synced to `Student Master`!), **Bus Routes & Fleet** (live-synced to `Fleet Safety` & `Parent App`), **Unified Staff & HR Master** (live-synced to `Payroll`), **Store SKUs & HSN** (`4901` 0% Exempt books vs `5%/12%` uniforms), **Exam Terms & Scales**, and **Users & Permissions (RBAC Matrix)**, plus Day-1 Readiness strip (`8/8 Masters Ready`)
- **`v6.6-audit-hardening`** — Executed Wave 1 + key Wave 2 fixes from the 6-Persona Brutally Honest Audit: closed P0 privacy leaks (`HpcReportModal` hides `1/8` arrows/Draft/switchers for Parents; `Student360Drawer` hides Fees/RTE/TC for Teachers; `TeacherKpiPanel` locks self-KPI switcher; header hides `Brand`/`WA Outbox`/`F2` by role; `CommandPalette` obeys RBAC & searches CRM leads); fixed `state.diary` audience & grade filtering (internal Board Directives & Faculty circulars never leak to Parents; `Diya 3B` sees only `3B` homework); fixed Tally XML (`fineAmt` variance, original + reversal vouchers on `reversedDate` with exact sub-head splits + `₹500` bounce voucher + XML escape `&` + `.toFixed(2)` + separate Store bank A/C + HSN `4901` 0% note); fixed Waiver approvals crediting student ledgers, `ReceiptModal` `fineAmt`/Bus-only/CGST+SGST/sibling allocations, atomic `TRUST-26-`/`STORE-26-` series, `handleEnrolLead` (actual campus, `feeConfig`, real 25% sibling discount, KYC carryover, monotonic IDs), `INITIAL_MARKS` (`ADM-101..108`), `campusTargets` (`Indore City ₹16.2 Cr`), `Bus R-07`, `KpiView` dynamic avg PD (`30.4 hrs`), live Bus safety alert banner, Visitor `Check Out`, `CrmView` `Escape` & unspaced phone search, Parent Receipt History/Fee Breakdown/Leave History, and inline Leave Approve/Decline in Attendance
- **`v6.5-expanded-left-nav`** — Expanded **all** permitted module sub-options in the collapsible left navigation panel by default (`SidebarNav.jsx`, grouped with clickable fold/unfold headers) so every persona sees every feature immediately without hunting; removed redundant in-card navigation shortcut buttons from **Principal** (`Lowest Attendance Watchlist`, replaced with visual attendance progress bars) and **Teacher** (`10-Sec Attendance` right panel, replaced with live pending leave review list)
- **`v6.4-rbac-nav-fullwidth-attendance`** — Added strict role-based left navigation (`ROLE_MODULES`: **Teacher** sees Academics with all 7 sub-items directly at top level; **Parent** sees only Parent App; **Counsellor** sees only Admissions CRM; **Admissions CRM** is no longer leaked to Teacher/Parent/Accountant) with optional `Demo: Show All Modules` toggle; rebuilt **10-Sec Attendance** as a full-width 2-column classroom cockpit (2-up student cards + live Roll Summary, WA Alert Queue & quick academic shortcuts) eliminating wasted margins
- **`v6.3-collapsible-nav-exec-write`** — Replaced all horizontal tab bars with a modern collapsible hierarchical left navigation rail (`SidebarNav.jsx`, icon-only collapse + mobile drawer + workspace breadcrumbs; top dark role-switcher preserved) across all 9 modules; added real write/data-entry workflows for **Trustee** (*Board Governance*: editable annual campus targets, Capex register & approvals, Chairman directive composer) and **Principal** (*School Circulars* broadcast, *Classroom Walkthrough Notes*, *Campus Action Items* & *Academic Calendar*)
- **`v6.2-rich-attachments`** — Zero-XSS rich-text formatted editor (`Bold`, `Italic`, `Heading`, bullet & numbered lists, live `Preview`) in **Academics → Post Homework / Circular** rendered safely across Teacher Diary & Parent App; reusable file attachment picker (`<AttachmentPicker>` / `<AttachmentChips>`) rolled out across Homework, Marks & NEP HPC, Parent Leave, Finance Fee Counter & Receipts, Waiver Request/Reject, Admissions CRM (Enquiry, Paperless KYC uploads, Call Notes), and Campus Ops (Gate Pass, Visitor Check-In, Staff Onboarding)
- **`v6.1-toddle-ux`** — Toddle-inspired academic UX polish: pastel initials avatars, two-tier grouped gradebook headers + inline remark bubbles, `< Prev / Next >` student steppers inside `Student 360°` & `HPC Marksheet`, AI `Draft Remark` generator with evidence badges, contextual filter pills & warm empty states
- **`v6.0-final-demo`** — Client-ready polish pass: zero white-label leaks, reversal/bounce sub-balance fixes, dynamic campus-scoped Aging & Cash-Flow charts, Publish-to-Parent live loop, Bus Route progress bar, Weekly Timetable, full Marks Grid, IB MYP framing, live Gate/Receipt WA logs, real Payroll/UDISE+ CSV exports & Phase 2–3 Roadmap modal
- **`v5.1-teacher-kpi`** — Teacher Self-KPI trend coaching cockpit (`My KPIs`) & class-scoped `My Classes KPIs`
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
