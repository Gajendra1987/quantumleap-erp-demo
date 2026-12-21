# `[S0-03]` UX Spec & Visual Design — Teacher & Academic Portal

> **Ticket:** `QUAN-83` · **Parent Epic:** `QUAN-4` · **Persona:** Teachers & Academic Coordinators (`End Users / Champion`)
> **North Star:** *Save teachers 45 minutes/day on budget ₹10K Android phones — zero personal phone exposure.*

---

## 1. Core Jobs To Be Done
1. Take class attendance in **10 seconds**, even inside zero-signal concrete classrooms.
2. Post daily homework/notes with compressed photos (`<150 KB`) and see parent read-receipts.
3. Enjoy **Teacher Quiet Hours** (no parent pings after 6:00 PM; personal number hidden).
4. Enter marks effortlessly (Excel copy/paste style) and add NEP 2020 360° HPC voice remarks.
5. Resolve morning sick-leave absences in seconds with the **Auto-Substitution Engine**.

## 2. Feature Inventory

| Feature | Tag | Viewport Priority | 3-Click Rule |
| :--- | :---: | :---: | :--- |
| 10-Sec Offline Attendance (All-Present Default) | `[Differentiator]` | Mobile-first (`360px`) | **2–3 taps** (`Tap absentees` → `Submit`) |
| Colorblind-Safe `P` / `A` / `L` Badges | `[Table Stakes]` | Mobile-first | Built-in |
| Offline Queue Banner (`Saved locally`) | `[Differentiator]` | Mobile-first | Automatic |
| Digital Diary + Read Receipts + Quiet Hours | `[Differentiator]` | Mobile + Web | 3 taps to post |
| Parent Leave Request 1-Tap Approval | `[Table Stakes]` | Mobile | 1 tap |
| Excel-Style Marks Entry Grid | `[Table Stakes]` | Desktop + Mobile card | Bulk paste |
| NEP 2020 360° HPC + EN Voice-to-Text Remarks | `[Differentiator]` | Mobile + Web | 2 taps |
| Timetable + Auto-Substitution Drawer | `[Differentiator]` | Desktop + Push alert | 2 clicks (`Assign & Notify`) |

## 3. Mobile Visual Rules
- **Thumb-Zone Primary Action:** `Submit & Alert Parents` CTA pinned cleanly at bottom (`min-h-[48px]`).
- **Pre-Approved Leave Sync:** Students with approved leaves auto-render as amber `L` so teachers never trigger accidental absent alerts.
- **Submission Feedback:** Instantly triggers non-blocking preview toast confirming how many **Push-first → WhatsApp fallback** alerts queued in `<60s`.
- **Quiet Hours Indicator:** Calm slate banner displaying *"Quiet Hours active after 6:00 PM — parent replies are queued until 8:00 AM tomorrow."*
