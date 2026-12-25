import React from 'react'
import { X, MessageCircle, CheckCheck } from 'lucide-react'

const ROLE_TEMPLATES = {
  trustee: () => true,
  principal: (t) => [
    'attendance_absent_alert', 'leave_approved', 'leave_declined', 'school_circular',
    'walkthrough_feedback', 'faculty_growth_note', 'result_card_published',
    'bus_safety_urgent', 'substitution_assigned', 'waiver_approval_req',
  ].includes(t),
  accountant: (t) => ['fee_receipt_ready', 'fee_receipt_pdf', 'upi_split_receipt', 'fee_reminder_upi', 'waiver_approval_req'].includes(t),
  counsellor: (t) => ['admission_drip_v1', 'campus_tour_confirmed', 'kyc_reupload_req', 'welcome_kit_magic_link'].includes(t),
  teacher: (t) => [
    'attendance_absent_alert', 'leave_approved', 'leave_declined', 'substitution_assigned',
    'kpi_checkin_short', 'kpi_checkin_medium', 'kpi_checkin_long', 'result_card_published',
    'walkthrough_feedback', 'faculty_growth_note', 'school_circular',
  ].includes(t),
  parent: () => false,
}

export function filterWaByRole(items = [], role = 'parent') {
  const fn = ROLE_TEMPLATES[role]
  return fn ? items.filter((m) => fn(m.template)) : []
}

export default function WaOutboxDrawer({ open, items = [], role = 'trustee', onClose }) {
  if (!open) return null
  const visibleItems = filterWaByRole(items, role)
  return (
    <div role="dialog" aria-modal="true" aria-label="WhatsApp Outbox" className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]" onClick={onClose}>
      <div className="w-full max-w-md bg-[#ECE5DD] h-full shadow-2xl flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="bg-[#075E54] text-white px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageCircle className="h-5 w-5" />
            <div>
              <h2 className="text-sm font-bold">Push → WA Outbox ({visibleItems.length})</h2>
              <p className="text-[10px] opacity-80">Scoped to <strong className="capitalize">{role}</strong> need-to-know · FCM Push first</p>
            </div>
          </div>
          <button aria-label="Close WhatsApp outbox" onClick={onClose} className="rounded p-1 hover:bg-white/10"><X className="h-4 w-4" /></button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {visibleItems.length === 0 ? (
            <div className="rounded-xl bg-white p-5 text-center text-xs text-slate-500 border border-slate-200/60">
              No outbound messages in your <strong>{role}</strong> scope yet.
            </div>
          ) : visibleItems.map((m) => (
            <div key={m.id} className="rounded-xl bg-white p-3.5 shadow-sm text-xs space-y-1.5 border border-slate-200/60">
              <div className="flex items-center justify-between text-[10px]">
                <span className="font-bold text-slate-700">To: {m.to}</span>
                <span className={`rounded-full px-2 py-0.5 font-semibold ${m.channel.includes('Push') ? 'bg-emerald-50 text-emerald-700' : 'bg-indigo-50 text-indigo-700'}`}>{m.channel}</span>
              </div>
              <p className="text-slate-800 leading-relaxed">{m.body}</p>
              <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-100">
                <span className="font-mono">{m.template}</span>
                <span className="inline-flex items-center gap-1">{m.ts} <CheckCheck className="h-3.5 w-3.5 text-sky-500" /></span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
