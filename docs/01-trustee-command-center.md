# `[S0-01]` UX Spec & Visual Design — Trustee / Multi-Branch Command Center

> **Ticket:** `QUAN-81` · **Parent Epic:** `QUAN-10` · **Persona:** Chairman / Managing Trustee / Secretary (`Economic Buyer`)
> **North Star:** *60-second cash-flow & risk clarity — no spreadsheets, no waiting for Friday clerk reports.*

---

## 1. Core Jobs To Be Done
1. Know **today's cash collected** (UPI vs. Cash/Cheque) across all campuses in 10 seconds.
2. Spot **delayed fee buckets** early and nudge defaulters without awkward phone calls.
3. Prevent **silent counter pilferage** by approving fine waivers and refunds in 1 tap.
4. Compare **campus-by-campus performance** (collection %, admission fill, surplus/student) objectively.
5. Receive the entire pulse automatically at **7:00 PM IST on WhatsApp** — zero login required.

## 2. Feature Inventory

| Feature | Tag | Primary Screen | 3-Click Rule |
| :--- | :---: | :--- | :--- |
| Consolidated P&L & Collection KPI Strip | `[Differentiator]` | Executive Home | 1 click (default view) |
| Campus Switcher (All / Pune / Jaipur / Indore) | `[Table Stakes]` | Top Context Bar | 2 clicks |
| Fee Default Aging Buckets (`0–30`, `31–60`, `61–90`, `90+`) | `[Differentiator]` | Pending Dues Panel | 2 clicks → **Nudge Batch** |
| 90-Day Cash-Flow Forecast Chart | `[Differentiator]` | Forecast Card | 1 click (default view) |
| Branch-vs-Branch Benchmarking Matrix | `[Table Stakes]` | Benchmark Table | 2 clicks |
| Exception & Waiver Approval Radar | `[Differentiator]` | Right Rail / Queue | **2 clicks** (`Approve` / `Reject`) |
| 7:00 PM WhatsApp Daily Executive Digest Preview | `[Differentiator]` | Preview Drawer | 1 click toggle |
| RTE 12(1)(c) Govt. Receivable Separation | `[Differentiator]` | KPI Sub-label | Visible immediately (never inflates bad debt) |

## 3. Screen Architecture & Layout Hierarchy
- **Top Bar:** Campus selector pill (`All 3 Campuses`), Working Period (`AY 2026–27`), Density toggle, `Preview 7 PM WhatsApp Digest` button.
- **Row 1 (KPI Cards, `tabular-nums`, `en-IN`):** Collected YTD (`₹ Cr`), Pending Parent Dues (`₹ L` — *excludes RTE Govt. Dues*), Attendance Today (`%`), Open Admission Enquiries (`count`).
- **Row 2 (7:5 Split):**
  - *Left (7 cols):* **90-Day Cash-Flow Forecast** (Projected Collection vs. Committed Payroll/Vendor Outflow) + **Fee Default Aging Buckets** (clickable bars filtering defaulter list with 1-click *Nudge Defaulter Batch*).
  - *Right (5 cols):* **Exception & Waiver Approval Radar** — pending clerk waiver requests showing student, reason, amount, requester, and instant `Approve` / `Reject` buttons (live-updating audit log).
- **Row 3:** **Branch-vs-Branch Benchmarking Matrix** (Campus, Students, Collection %, Avg Fee/Yr, Enquiry→Enrol %, Surplus/Student, Status Pill).

## 4. Empty, Loading & Error States
- **Zero pending waivers:** Calm emerald card: *"All caught up — zero unauthorized discounts pending approval."*
- **Network error:** Non-destructive banner with `Retry` + last-cached timestamp so Trustees never see blank white charts.
- **Zero overdue students in bucket:** *"No families in 90+ day bucket — great collection discipline."*

## 5. Accessibility & Future i18n
- Colorblind-safe status pills combining icon + text (`Healthy`, `Watch`, `Action`).
- All chart legends clickable & keyboard focusable; KPI cards reserve `+30%` horizontal padding for Indic labels.
