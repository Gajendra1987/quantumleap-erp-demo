# `[S0-11]` Brand Identity, Global Design Tokens & Zero-Jargon Microcopy Glossary

> **Product:** **QuantumLeap** *(Working Brand Name — Zero-Training Indian K-12 School OS)*
> **Ticket:** `QUAN-91` · **Parent Epic:** `QUAN-2` · **Status:** Finalized for Sprint 0
> **Language Policy:** English-only MVP copy; **100% externalized ICU JSON keys** with `+30%` horizontal and `1.45–1.55` Indic line-height headroom for seamless Phase 3 regional activation.

---

## 1. Brand Identity
- **Name:** QuantumLeap
- **Tagline:** *Zero-Training School OS for Indian K-12*
- **Voice:** Calm, plain-English, respectful, financial-grade. Inspired by **Stripe's clarity**, **Linear's speed**, and **Notion's calm**.
- **Logo Mark:** Minimalist rounded indigo square (`#3730A3`) containing an upward stepped geometric arc (`Q` / leap motif) in crisp white (`#FFFFFF`). Works legibly from `16×16` favicon to `512×512` Android splash screen.

---

## 2. Global Visual Design Tokens

| Category | Token | Value | Usage Rationale |
| :--- | :--- | :--- | :--- |
| **Canvas** | `--bg-canvas` | `#F8FAFC` | Warm neutral slate reducing glare during 8-hr clerk shifts |
| **Surface** | `--bg-surface` | `#FFFFFF` | Cards, drawers, modals, data tables |
| **Border** | `--border-subtle` | `#E2E8F0` | Hairline dividers (zero heavy drop-shadows) |
| **Primary Accent** | `--brand-primary` | `#3730A3` | Deep Indigo — primary CTAs, active nav, focus rings |
| **Primary Hover** | `--brand-hover` | `#312E81` | Accessible hover/pressed state |
| **Success / Paid / P** | `--semantic-success` | `#059669` / bg `#ECFDF5` | Always paired with check icon or `P` label |
| **Danger / Overdue / A** | `--semantic-danger` | `#DC2626` / bg `#FEF2F2` | Always paired with alert icon or `A` label |
| **Warning / Pending / L** | `--semantic-warning` | `#D97706` / bg `#FFFBEB` | Always paired with clock icon or `L` label |
| **Outdoor Gate Mode** | `--gate-contrast` | `#0F172A` on `#FFFFFF` | `7:1+` sunlight legibility for security guards |
| **Typography** | `--font-sans` | `Inter, "Noto Sans", system-ui, sans-serif` | Clean sans with future Indic stack ready (`Noto Sans Devanagari`) |
| **Financial Figures** | `tabular-nums` | Mandatory global CSS utility | Snaps rupee decimals cleanly (`₹1,24,500.00`, `en-IN` grouping) |
| **Touch Target** | `--touch-min` | `48px × 48px` | Mobile Android reliability on ₹8K–₹15K screens |
| **Density Toggle** | `compact` / `comfort` | `py-1.5 text-xs` vs `py-3 text-sm` | Compact for Accountants; Comfort for Trustees/Parents |

---

## 3. Zero-Jargon Microcopy Glossary (EN Active · ICU Keys)

| ❌ Legacy ERP Jargon | ✅ QuantumLeap Plain English | ICU Key |
| :--- | :--- | :--- |
| Post Receivable Voucher | **Collect Fee** | `finance.action.collect_fee` |
| AR Aging Schedule | **Pending Dues** | `finance.section.pending_dues` |
| Student Demise / Withdrawal | **Issue TC / Archive** | `student.action.archive_tc` |
| Override Fine Parameter | **Request Fine Waiver** | `finance.action.request_waiver` |
| Roster Exception Allocation | **Assign Substitute** | `academic.action.assign_sub` |
| DLT Template Dispatch | **Send WhatsApp Alert** | `comms.action.send_wa` |
| Reconcile Sub-Ledger XML | **Sync to Tally** | `finance.action.sync_tally` |
| Prospect Conversion Pipeline | **Admissions Funnel** | `crm.section.funnel` |
