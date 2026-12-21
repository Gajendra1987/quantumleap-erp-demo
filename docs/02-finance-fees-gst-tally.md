# `[S0-02]` UX Spec & Visual Design — Finance, Fee Engine (`F8`), GST Split & Tally

> **Ticket:** `QUAN-82` · **Parent Epic:** `QUAN-3` · **Persona:** Head Accountant / Clerk / Trust CA (`Gatekeeper`)
> **North Star:** *Collect 100 walk-in receipts/hour without touching a mouse, and close Tally Prime with zero mismatches.*

---

## 1. Core Jobs To Be Done
1. Collect walk-in fees (**Cash / Cheque / PDC / DD / UPI**) in **<=12 seconds** via keyboard (`F8` → search → `Enter`).
2. Auto-calculate **installments, transport slabs, sibling/staff concessions, and late fines** with zero mental math.
3. Keep **RTE 12(1)(c)** govt. reimbursements strictly separated from parent dues.
4. Issue compliant **GST-Exempt (SAC 999293)** vs. **GST-Taxable** invoices cleanly per Notification No. 12/2017-CT(R).
5. Propose **Maker-Checker waivers** and **bounce-cheque reversals** with immutable audit trails.
6. Sync daily vouchers to **Tally Prime XML / Zoho Books** in 1 click.

## 2. Feature Inventory

| Feature | Tag | Keyboard Shortcut | Impact |
| :--- | :---: | :---: | :--- |
| Instant Fee Counter (`F8`) | `[Differentiator]` | `F8` | `<12s` mouse-free collection |
| `Ctrl+K` Command Palette | `[Differentiator]` | `Ctrl+K` | Jump to any student/receipt/action |
| Daybook Summary | `[Table Stakes]` | `F9` | Cash in Hand vs. Cheque vs. UPI live totals |
| Change Working Date | `[Table Stakes]` | `F2` | Tally muscle memory parity |
| Fee Head & RTE Dual-Ledger Matrix | `[Differentiator]` | — | Separates Parent vs. State Govt. receivables |
| Exempt vs. Taxable GST Split Preview | `[Differentiator]` | — | Prevents Trust GST compliance errors |
| Bounced Cheque Auto-Reversal | `[Table Stakes]` | — | Restores balance + posts penalty entry |
| Maker-Checker Fine Waiver Request | `[Differentiator]` | — | Eliminates silent verbal waivers |
| 1-Click Tally Prime XML Mapping | `[Differentiator]` | — | Eliminates accountant veto |

## 3. Screen Architecture
- **Sub-tabs:** `Fee Counter (F8)` | `Pending Dues & RTE Ledger` | `Daybook (F9)` | `Tally XML Sync` | `Fee Structure Config`.
- **Compact Density Default:** Dense `34px` rows, hairline borders, `tabular-nums`, explicit blue keyboard focus rings (`2px #3730A3`).
- **Receipt Preview Modal:** Clean A4/80mm thermal toggle showing Trust/Society legal header, **EXEMPT (SAC 999293)** vs. **TAXABLE (18% GST)** badge, installment lines, concessions, amount in Indian words, and verification QR code.
- **Tally Sync Screen:** Interactive mapping table (`Fee Head` → `Tally Ledger`, `Wing` → `Cost Centre`, `Mode` → `Bank/Cash`) + green checksum indicator (`ERP ₹4,82,500.00 = Tally XML ₹4,82,500.00 — Variance ₹0.00`).

## 4. Guardrails & Error Prevention
- Receipt cancellation or cheque bounce requires a **mandatory reason** and posts a **reversal journal entry** (never deletes historical ledger rows!).
- Clerk waiver input capped dynamically by policy (e.g., `> ₹200` automatically displays *"Requires Principal/Trustee Approval"* badge and routes to `QUAN-81` Approval Radar).
