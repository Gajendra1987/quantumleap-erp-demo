import React, { useState } from 'react'
import { X, IndianRupee, Bus, ShieldCheck, GraduationCap, Archive, Phone, Users, ChevronLeft, ChevronRight } from 'lucide-react'
import { formatINR, maskPhone } from '../data/mockData'
import { AttachmentChips } from './AttachmentPicker'
import StudentAvatar from './StudentAvatar'

export default function Student360Drawer({ student, students = [], role = 'trustee', onSelectStudent, state, onClose, onCollect, onOpenHpc, onOpenReceipt, onArchive }) {
  const isTeacher = role === 'teacher'
  const canFinance = !isTeacher && role !== 'counsellor' && role !== 'parent'
  const [tab, setTab] = useState(canFinance ? 'ledger' : 'academics')

  React.useEffect(() => {
    setTab(canFinance ? 'ledger' : 'academics')
  }, [role, student?.id, canFinance])

  if (!student) return null

  const activeList = students.filter((s) => s.active !== false)
  const curIdx = activeList.findIndex((s) => s.id === student.id)
  const canStep = activeList.length > 1 && curIdx >= 0 && !!onSelectStudent
  const prevStudent = canStep ? activeList[(curIdx - 1 + activeList.length) % activeList.length] : null
  const nextStudent = canStep ? activeList[(curIdx + 1) % activeList.length] : null

  const receipts = state.receipts.filter((r) => r.studentId === student.id || (r.allocations || []).some((a) => a.studentId === student.id))
  const siblings = student.siblingGroup ? state.students.filter((s) => s.siblingGroup === student.siblingGroup && s.id !== student.id) : []
  const mark = state.marks[student.id] || { score: 80, remark: 'Steady academic participation across term.' }

  return (
    <div role="dialog" aria-modal="true" aria-label="Student 360 profile" className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]" onClick={onClose}>
      <div className="w-full max-w-lg bg-white h-full shadow-2xl flex flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="border-b border-slate-200 px-5 py-4 bg-slate-50 flex items-start justify-between gap-2">
          <div className="flex items-start gap-3 min-w-0">
            <StudentAvatar name={student.name} id={student.id} size="md" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded px-1.5 py-0.5">{student.id}</span>
                {canFinance && student.rte && <span className="text-[10px] font-bold text-sky-800 bg-sky-50 border border-sky-200 rounded px-1.5 py-0.5">RTE 12(1)(c)</span>}
                {student.active === false && <span className="text-[10px] font-bold text-slate-600 bg-slate-200 rounded px-1.5 py-0.5">TC Issued</span>}
              </div>
              <h2 className="text-lg font-bold text-slate-900 mt-0.5 truncate">{student.name}</h2>
              <p className="text-xs text-slate-500">Grade {student.grade}{student.sec} · {student.guardian} · <span className="inline-flex items-center gap-0.5"><Phone className="h-3 w-3" /> {isTeacher ? maskPhone(student.phone) : student.phone}</span></p>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {canStep && (
              <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-0.5 py-0.5 text-[10px]">
                <button aria-label="Previous student" onClick={() => onSelectStudent(prevStudent)} className="rounded p-1 hover:bg-slate-100"><ChevronLeft className="h-3.5 w-3.5" /></button>
                <span className="px-1 font-semibold tabular-nums text-slate-500">{curIdx + 1}/{activeList.length}</span>
                <button aria-label="Next student" onClick={() => onSelectStudent(nextStudent)} className="rounded p-1 hover:bg-slate-100"><ChevronRight className="h-3.5 w-3.5" /></button>
              </div>
            )}
            <button aria-label="Close Student 360 drawer" onClick={onClose} className="rounded p-1 hover:bg-slate-200"><X className="h-4 w-4" /></button>
          </div>
        </div>

        <div className="flex border-b border-slate-200 px-4 text-xs font-semibold">
          {(canFinance
            ? [['ledger', 'Ledger & Fees'], ['academics', 'Academics & HPC'], ['compliance', 'Bus & Compliance']]
            : [['academics', 'Academics & HPC'], ['compliance', 'Bus & Compliance']]
          ).map(([k, label]) => (
            <button key={k} onClick={() => setTab(k)} className={`px-3 py-2.5 border-b-2 transition ${tab === k ? 'border-indigo-700 text-indigo-800' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>{label}</button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          {canFinance && tab === 'ledger' && (
            <>
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3"><p className="text-slate-500">Pending Dues</p><p className={`text-base font-bold tabular-nums mt-0.5 ${student.pending > 0 ? 'text-rose-700' : 'text-emerald-700'}`}>{student.rte ? '₹0 (RTE)' : formatINR(student.pending)}</p></div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3"><p className="text-slate-500">Paid YTD</p><p className="text-base font-bold tabular-nums text-emerald-700 mt-0.5">{formatINR(student.paidTotal || 0)}</p></div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3"><p className="text-slate-500">Attendance</p><p className="text-base font-bold tabular-nums text-slate-900 mt-0.5">{student.attendancePct || 94}%</p></div>
              </div>

              {siblings.length > 0 && (
                <div className="rounded-lg border border-indigo-100 bg-indigo-50/50 p-3 flex items-center gap-2">
                  <Users className="h-4 w-4 text-indigo-700 shrink-0" />
                  <span><strong>Linked Sibling:</strong> {siblings.map((s) => `${s.name} (${s.grade}${s.sec})`).join(', ')} — shared payer phone</span>
                </div>
              )}

              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">Receipts History ({receipts.length})</p>
                {receipts.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-slate-400">No receipts posted in current session yet.</p>
                ) : receipts.map((r) => (
                  <div key={r.receiptNo} className="flex items-center justify-between rounded-lg border border-slate-200 p-2.5 mb-2">
                    <div><strong className="font-mono">{r.receiptNo}</strong> · {r.mode} · {r.date}{(r.bounced || r.cancelled) && <span className="ml-1.5 text-rose-700 font-bold">(Reversed)</span>}</div>
                    <div className="flex items-center gap-2">
                      <span className="tabular-nums font-bold">{formatINR(r.amount)}</span>
                      <button onClick={() => onOpenReceipt(r)} className="text-indigo-700 font-semibold hover:underline">PDF</button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 'academics' && (
            <div className="space-y-3">
              <div className="rounded-xl border border-slate-200 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 flex items-center gap-1.5"><GraduationCap className="h-4 w-4 text-indigo-700" /> Half-Yearly Mathematics</span>
                  <span className="font-bold text-indigo-700 tabular-nums">{mark.score} / 100</span>
                </div>
                <p className="text-slate-600 bg-slate-50 rounded p-2.5 border border-slate-100">"{mark.remark}"</p>
              </div>
              <button onClick={() => { onClose(); onOpenHpc(student) }} className="w-full rounded-xl bg-indigo-700 py-2.5 font-bold text-white hover:bg-indigo-800">
                Open Printable NEP 2020 Holistic Progress Card
              </button>
            </div>
          )}

          {tab === 'compliance' && (
            <div className="space-y-3">
              <div className="rounded-lg border border-slate-200 p-3 flex items-center justify-between">
                <span className="flex items-center gap-2"><Bus className="h-4 w-4 text-emerald-600" /> Transport Route</span>
                <strong>{student.busRoute || 'Self'} ({student.busZone})</strong>
              </div>
              <div className="rounded-lg border border-slate-200 p-3 space-y-1.5">
                {canFinance && (
                  <>
                    <div className="flex justify-between"><span>APAAR ID</span><strong className="font-mono">{student.apaar || 'Missing'}</strong></div>
                    <div className="flex justify-between"><span>PEN Number</span><strong className="font-mono">{student.pen || 'Missing'}</strong></div>
                    <div className="flex justify-between"><span>Concession</span><strong>{student.concession}</strong></div>
                  </>
                )}
                {!canFinance && (
                  <div className="flex justify-between"><span>UDISE+ Status</span><strong className={student.apaar && student.pen ? 'text-emerald-700' : 'text-amber-700'}>{student.apaar && student.pen ? 'Verified' : 'Office Pending'}</strong></div>
                )}
              </div>
              {canFinance && student.kycFiles && Object.keys(student.kycFiles).length > 0 && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Verified Onboarding KYC</p>
                  <AttachmentChips files={Object.values(student.kycFiles).filter(Boolean)} compact />
                </div>
              )}
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 flex items-center gap-2 text-emerald-900">
                <ShieldCheck className="h-4 w-4 shrink-0" /> DPDP Act 2023 Sec. 9 verifiable parental consent active (Zero Ads).
              </div>
              {canFinance && student.active !== false && (
                <button onClick={() => { onArchive(student.id); onClose() }} className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 py-2 font-semibold text-rose-800 hover:bg-rose-100">
                  <Archive className="h-3.5 w-3.5" /> Issue Transfer Certificate (TC) & Archive
                </button>
              )}
            </div>
          )}
        </div>

        {canFinance && !student.rte && student.pending > 0 && student.active !== false && (
          <div className="border-t border-slate-200 bg-slate-50 px-5 py-3 flex justify-end">
            <button onClick={() => { onClose(); onCollect(student.id) }} className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-800">
              <IndianRupee className="h-3.5 w-3.5" /> Collect {formatINR(student.pending)} (F8)
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
