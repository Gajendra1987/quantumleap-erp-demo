import React, { useState, useEffect } from 'react'
import { Smartphone, Bus, CheckCircle2, IndianRupee, ShieldCheck, Calendar, FileText, Globe, Send, X } from 'lucide-react'
import { formatINR } from '../data/mockData'
import { FormattedText } from './RichTextEditor'
import AttachmentPicker, { AttachmentChips } from './AttachmentPicker'

export default function ParentView({ state, initialTab = 'home', onPaySiblings, onAckCircular, onSubmitLeave, onBookPtm, onUpdateConsent, onOpenHpc, onOpenReceipt }) {
  const section = initialTab || 'home'
  const [phoneFrame, setPhoneFrame] = useState(true)
  const [activeSibling, setActiveSibling] = useState('ADM-101')
  const [payScope, setPayScope] = useState('combined')
  const [showEmi, setShowEmi] = useState(false)
  const [leaveFrom, setLeaveFrom] = useState('2026-12-22')
  const [leaveTo, setLeaveTo] = useState('2026-12-22')
  const [leaveReason, setLeaveReason] = useState('')
  const [leaveFiles, setLeaveFiles] = useState([])
  const [showPtm, setShowPtm] = useState(false)
  const [ptmSlot, setPtmSlot] = useState('Sat 26 Dec, 10:20 AM')
  const [showDpdp, setShowDpdp] = useState(false)
  const [showPayConfirm, setShowPayConfirm] = useState(false)

  const siblings = state.students.filter((s) => s.siblingGroup === 'SHARMA-1')
  const current = siblings.find((s) => s.id === activeSibling) || siblings[0]
  const combinedDue = siblings.reduce((sum, s) => sum + (s.pending || 0), 0)
  const payableAmount = payScope === 'combined' ? combinedDue : (current?.pending || 0)
  const childReceipts = state.receipts.filter((r) => r.studentId === current?.id || (r.allocations || []).some((a) => a.studentId === current?.id))
  const latestReceipt = childReceipts[0]
  const childRoute = state.routes.find((r) => r.id === current?.busRoute)
  const childGradeCode = `${current?.grade || ''}${current?.sec || ''}`
  const visibleDiary = state.diary.filter((d) => {
    if (d.audience === 'internal' || d.audience === 'wing_9_12') return false
    if (d.subject && /faculty|senior|board directive/i.test(d.subject)) return false
    return !d.grade || d.grade === 'All' || d.grade === childGradeCode
  })
  const childLeaves = state.leaves.filter((lv) => lv.studentId === current?.id)
  const publishedList = state.publishedTerms || ['PT-1']
  const latestPublished = publishedList[publishedList.length - 1] || 'PT-1'
  const lpParts = latestPublished.includes('-') ? latestPublished.split('-') : ['CBSE', latestPublished]
  const lpBoard = ['CBSE', 'ICSE', 'IB'].includes(lpParts[0]) ? lpParts[0] : 'CBSE'
  const lpTerm = ['CBSE', 'ICSE', 'IB'].includes(lpParts[0]) ? lpParts.slice(1).join('-') : latestPublished

  const inner = (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {siblings.map((sib) => (
            <button key={sib.id} onClick={() => setActiveSibling(sib.id)} className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${activeSibling === sib.id ? 'bg-indigo-700 text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'}`}>
              {sib.name.split(' ')[0]} · {sib.grade}{sib.sec}
            </button>
          ))}
          {current && (
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${current.status === 'A' ? 'bg-rose-50 text-rose-700 border-rose-200' : current.status === 'L' ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}>
              Today: {current.status === 'A' ? 'Absent' : current.status === 'L' ? 'On Leave' : 'Present'}
            </span>
          )}
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 border border-slate-200 px-2.5 py-1 text-[10px] font-semibold text-slate-600" title="Phase 3 multi-language ready"><Globe className="h-3 w-3" /> EN</span>
      </div>

      {/* 1-Tap UPI Checkout (Home & Fees) */}
      {section === 'home' && (
      <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-700 to-indigo-900 p-4 text-white shadow-sm">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-indigo-100/90 mb-1">{state.brand?.schoolName || 'QuantumLeap School'}</p>
            <div className="flex gap-1 mb-1">
              <button onClick={() => setPayScope('combined')} className={`rounded px-2 py-0.5 text-[10px] font-semibold ${payScope === 'combined' ? 'bg-white text-indigo-900' : 'bg-white/15 text-indigo-100'}`}>Both Kids</button>
              <button onClick={() => setPayScope('single')} className={`rounded px-2 py-0.5 text-[10px] font-semibold ${payScope === 'single' ? 'bg-white text-indigo-900' : 'bg-white/15 text-indigo-100'}`}>{current?.name.split(' ')[0]} Only</button>
            </div>
            <p className="text-2xl font-bold tabular-nums">{formatINR(payableAmount)}</p>
            <p className="text-[10px] text-indigo-100/90 mt-0.5">
              {(payScope === 'combined' ? siblings : [current]).filter(Boolean).map((x) => `${x.name.split(' ')[0]}: Tuition ${formatINR(x.tuition || 0)} + Bus ${formatINR(x.bus || 0)}${x.fine ? ` + Fine ${formatINR(x.fine)}` : ''}`).join(' · ')} · ₹0 UPI fee
            </p>
          </div>
          <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-semibold">GST Exempt</span>
        </div>

        {payableAmount > 0 ? (
          <div className="mt-3 space-y-2">
            <div className="flex gap-2">
              <button onClick={() => setShowPayConfirm(true)} className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-white px-3 py-2.5 text-xs font-bold text-indigo-900 hover:bg-indigo-50">
                <IndianRupee className="h-3.5 w-3.5" /> 1-Tap Pay via UPI
              </button>
              <button onClick={() => setShowEmi(!showEmi)} className="rounded-xl bg-white/15 px-3 py-2.5 text-xs font-semibold text-white hover:bg-white/25">EMI?</button>
            </div>
            {showEmi && (
              <div className="rounded-lg bg-white/10 p-2.5 text-[11px] text-indigo-100">
                Illustrative <strong>6 mo × {formatINR(Math.ceil(payableAmount / 6))}/mo</strong> (0% promo preview; final NBFC APR &amp; fees disclosed in Phase 3 checkout).
              </div>
            )}
          </div>
        ) : (
          <div className="mt-3 flex items-center justify-between rounded-xl bg-emerald-500/20 border border-emerald-300/30 px-3 py-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-100"><CheckCircle2 className="h-4 w-4" /> Paid in Full!</span>
            {latestReceipt && <button onClick={() => onOpenReceipt(latestReceipt)} className="underline font-semibold text-white">View Receipt</button>}
          </div>
        )}
      </div>
      )}

      {/* Live GPS Bus Card synced to active child's route + safetyAlert! */}
      {(section === 'home' || section === 'reports') && (
      <div className={`rounded-xl border p-3.5 space-y-2.5 ${childRoute?.safetyAlert ? 'border-rose-400 bg-rose-50 ring-2 ring-rose-200' : 'border-emerald-200 bg-emerald-50/70'}`}>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <div className={`rounded-lg p-2 text-white ${childRoute?.safetyAlert ? 'bg-rose-600' : 'bg-emerald-600'}`}><Bus className="h-4 w-4" /></div>
            <div>
              {childRoute ? (
                <>
                  <p className={`text-xs font-bold ${childRoute.safetyAlert ? 'text-rose-950' : 'text-emerald-950'}`}>
                    {childRoute.safetyAlert ? `🚨 ALERT: Bus ${childRoute.id} — Safety Check Active` : `Bus ${childRoute.id} · ${childRoute.eta}`}
                  </p>
                  <p className={`text-[11px] ${childRoute.safetyAlert ? 'text-rose-800 font-medium' : 'text-emerald-800'}`}>
                    {childRoute.safetyAlert ? 'Driver/attendant verifying boarding scan. School office notified.' : `${childRoute.name} · Driver: ${childRoute.driver} (${childRoute.vehicle})`}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-xs font-bold text-slate-900">Self Drop / Pickup</p>
                  <p className="text-[11px] text-slate-600">No active bus route assigned for {current?.name.split(' ')[0]}</p>
                </>
              )}
            </div>
          </div>
          {childRoute && <span className={`h-2.5 w-2.5 rounded-full animate-pulse shrink-0 ${childRoute.safetyAlert ? 'bg-rose-600' : 'bg-emerald-500'}`} />}
        </div>
        {childRoute && (
          <div className="px-1">
            <div className={`relative h-1.5 rounded-full ${childRoute.safetyAlert ? 'bg-rose-200' : 'bg-emerald-200'}`}>
              <div className={`h-full rounded-full w-[68%] ${childRoute.safetyAlert ? 'bg-rose-600' : 'bg-emerald-600'}`} />
              <span className={`absolute -top-1 left-[68%] -translate-x-1/2 h-3.5 w-3.5 rounded-full border-2 border-white shadow-xs ${childRoute.safetyAlert ? 'bg-rose-700' : 'bg-emerald-700'}`} />
            </div>
            <div className={`flex justify-between text-[9px] font-semibold mt-1.5 ${childRoute.safetyAlert ? 'text-rose-800' : 'text-emerald-800'}`}>
              <span>Depot ✓</span><span>En Route ✓</span><span className="text-slate-900 underline">Near Stop</span><span>Campus</span>
            </div>
            <div className="flex items-center justify-between pt-1.5 text-[10px]">
              <a href="tel:+919820000000" className={`font-semibold underline ${childRoute.safetyAlert ? 'text-rose-800' : 'text-emerald-800'}`}>Call Driver / Office</a>
              <span className="text-slate-500">Pickup Gate OTP ready in School Office</span>
            </div>
          </div>
        )}
      </div>
      )}

      {/* Live Published Marksheets (Marks & Bus GPS) */}
      {(section === 'home' || section === 'reports') && (
      <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-3 space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-bold text-indigo-950">Published Marksheets & HPCs</p>
          <span className="text-[10px] font-semibold text-indigo-700">{(state.publishedTerms || ['PT-1']).length} live</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(state.publishedTerms || ['PT-1']).map((termKey) => {
            const parts = termKey.includes('-') ? termKey.split('-') : ['CBSE', termKey]
            const b = ['CBSE', 'ICSE', 'IB'].includes(parts[0]) ? parts[0] : 'CBSE'
            const t = ['CBSE', 'ICSE', 'IB'].includes(parts[0]) ? parts.slice(1).join('-') : termKey
            return (
              <button
                key={termKey}
                onClick={() => current && onOpenHpc(current, b, t)}
                className="inline-flex items-center gap-1 rounded-full bg-white border border-indigo-200 px-2.5 py-1 text-[10px] font-bold text-indigo-800 hover:bg-indigo-100"
              >
                <FileText className="h-3 w-3" /> {b} · {t} ✓
              </button>
            )
          })}
        </div>
      </div>
      )}

      {/* Diary & Circulars (strictly grade & audience filtered!) */}
      {(section === 'home' || section === 'diary') && (
      <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5">
        <p className="text-xs font-bold text-slate-900">Diary &amp; Circulars ({current?.name.split(' ')[0]} · {childGradeCode})</p>
        {visibleDiary.length === 0 ? (
          <p className="text-[11px] text-slate-500 py-2">No homework or notices posted for Grade {childGradeCode} yet.</p>
        ) : visibleDiary.map((d) => {
          const ackKey = `${current?.id}:${d.id}`
          const acked = !!state.circularsAck[ackKey]
          return (
            <div key={d.id} className="rounded-lg border border-slate-100 bg-slate-50 p-2.5 space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900">{d.title}</p>
                  <p className="text-[10px] text-slate-500">{d.subject} · {d.grade || 'All'}</p>
                </div>
                <button onClick={() => onAckCircular(ackKey)} className={`shrink-0 rounded-md px-2.5 py-1 text-[10px] font-semibold ${acked ? 'bg-emerald-100 text-emerald-800' : 'bg-indigo-600 text-white'}`}>{acked ? 'Ack ✓' : 'Acknowledge'}</button>
              </div>
              {d.body && <div className="text-[11px] bg-white rounded border border-slate-100 px-2 py-1.5"><FormattedText text={d.body} /></div>}
              {d.attachments && d.attachments.length > 0 && <AttachmentChips files={d.attachments} compact />}
            </div>
          )
        })}
      </div>
      )}

      {/* Leave Request with Dates & Proof Attachment */}
      {(section === 'diary') && (
      <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
        <p className="text-xs font-bold text-slate-900">Apply for Leave</p>
        <div className="grid grid-cols-2 gap-1.5 text-[11px]">
          <input type="date" value={leaveFrom} onChange={(e) => setLeaveFrom(e.target.value)} className="rounded border border-slate-300 px-2 py-1" />
          <input type="date" value={leaveTo} onChange={(e) => setLeaveTo(e.target.value)} className="rounded border border-slate-300 px-2 py-1" />
        </div>
        <textarea rows={2} value={leaveReason} onChange={(e) => setLeaveReason(e.target.value)} placeholder="Reason & details (e.g. Fever — doctor advised 2 days rest)" className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs outline-none focus:border-indigo-600" />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <AttachmentPicker compact files={leaveFiles} onChange={setLeaveFiles} label="Attach medical note" />
          <button
            onClick={() => {
              if (!leaveReason.trim()) return
              onSubmitLeave(current, leaveReason, leaveFrom === leaveTo ? leaveFrom : `${leaveFrom} → ${leaveTo}`, leaveFiles)
              setLeaveReason(''); setLeaveFiles([])
            }}
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-700 px-3 py-1.5 text-xs font-semibold text-white"
          >
            <Send className="h-3 w-3" /> Send
          </button>
        </div>
        {childLeaves.length > 0 && (
          <div className="pt-2 border-t border-slate-100 space-y-1">
            <p className="text-[10px] font-bold uppercase text-slate-400">Your Leave History</p>
            {childLeaves.map((lv) => (
              <div key={lv.id} className="bg-slate-50 rounded px-2 py-1.5 space-y-1 text-[11px]">
                <div className="flex justify-between">
                  <span className="truncate">{lv.dates} · {lv.reason}</span>
                  <span className={`font-bold uppercase shrink-0 ml-2 ${lv.status === 'approved' ? 'text-emerald-700' : lv.status === 'declined' ? 'text-rose-700' : 'text-amber-700'}`}>{lv.status}</span>
                </div>
                {lv.attachments && lv.attachments.length > 0 && <AttachmentChips files={lv.attachments} compact />}
              </div>
            ))}
          </div>
        )}
      </div>
      )}

      {/* PTM + Published HPC Report Card + Receipts */}
      <div className="grid grid-cols-3 gap-2 text-xs">
        <button onClick={() => setShowPtm(true)} className="flex flex-col items-center gap-1 rounded-xl border border-slate-200 bg-white p-2.5 font-semibold text-slate-800 hover:bg-slate-50">
          <Calendar className="h-4 w-4 text-indigo-600" /> {state.ptmBookings.length > 0 ? `PTM (${state.ptmBookings.length})` : 'Book PTM'}
        </button>
        <button onClick={() => current && onOpenHpc(current, lpBoard, lpTerm)} className="flex flex-col items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50/70 p-2.5 font-semibold text-indigo-900 hover:bg-indigo-100">
          <FileText className="h-4 w-4 text-indigo-700" /> {lpTerm} HPC
        </button>
        <button onClick={() => latestReceipt && onOpenReceipt(latestReceipt)} disabled={!latestReceipt} className="flex flex-col items-center gap-1 rounded-xl border border-slate-200 bg-white p-2.5 font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50">
          <IndianRupee className="h-4 w-4 text-emerald-600" /> Receipts ({childReceipts.length})
        </button>
      </div>

      {section === 'home' && childReceipts.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-1.5 text-xs">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Receipt History ({current?.name.split(' ')[0]})</p>
          {childReceipts.map((r) => {
            const share = (r.allocations || []).find((a) => a.studentId === current?.id)
            const isCombined = (r.allocations || []).length > 1
            return (
              <button key={r.receiptNo} onClick={() => onOpenReceipt(r)} className="w-full flex items-center justify-between rounded-lg bg-slate-50 hover:bg-indigo-50 px-2.5 py-1.5 text-left">
                <span>
                  <strong className="font-mono text-[11px]">{r.receiptNo}</strong> · {r.date}
                  {isCombined && <span className="ml-1 rounded bg-indigo-50 px-1 text-[9px] font-bold text-indigo-700">Combined</span>}
                  {(r.bounced || r.cancelled) && <span className="ml-1 rounded bg-rose-100 px-1 text-[9px] font-bold text-rose-700">{r.bounced ? 'BOUNCED' : 'CANCELLED'}</span>}
                </span>
                <span className="font-bold tabular-nums text-indigo-800">{formatINR(isCombined && share ? share.amount : r.amount)}{isCombined ? ` / ${formatINR(r.amount)}` : ''} →</span>
              </button>
            )
          })}
        </div>
      )}

      <button onClick={() => setShowDpdp(true)} className="w-full flex items-center gap-2 rounded-lg bg-slate-100 hover:bg-slate-200/70 px-3 py-2 text-[10px] text-slate-700 text-left">
        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
        <span><strong>DPDP Act 2023 Protected:</strong> Zero ads · Manage parental consent →</span>
      </button>
    </div>
  )

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Parent Portal</h1>
          <p className="text-xs text-slate-500">Single login for siblings · Pay combined or individually · PTM & DPDP controls</p>
        </div>
        <button onClick={() => setPhoneFrame(!phoneFrame)} className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
          <Smartphone className="h-3.5 w-3.5" /> {phoneFrame ? 'Full Width' : 'Phone Frame'}
        </button>
      </div>

      {phoneFrame ? (
        <div className="mx-auto w-full max-w-[400px] rounded-[2.2rem] border-[8px] border-slate-900 bg-slate-50 p-3.5 shadow-2xl">
          <div className="mx-auto mb-3 h-1.5 w-20 rounded-full bg-slate-300" />
          {inner}
        </div>
      ) : (
        <div className="max-w-2xl mx-auto">{inner}</div>
      )}

      {/* Custom UPI Confirmation Modal (replaces window.confirm) */}
      {showPayConfirm && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" onClick={() => setShowPayConfirm(false)}>
          <div className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 p-5 space-y-3 shadow-2xl text-xs" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center"><h3 className="text-sm font-bold text-slate-900">Confirm 1-Tap UPI Payment</h3><button aria-label="Close payment confirmation" onClick={() => setShowPayConfirm(false)}><X className="h-4 w-4" /></button></div>
            <p className="text-slate-600">Pay <strong className="text-slate-900">{formatINR(payableAmount)}</strong> with <strong>₹0 UPI convenience fee</strong> for {payScope === 'combined' ? siblings.map((x) => x.name.split(' ')[0]).join(' & ') : current?.name}.</p>
            <div className="flex gap-2">
              <button onClick={() => setShowPayConfirm(false)} className="flex-1 rounded-lg border border-slate-300 py-2 font-semibold text-slate-700">Cancel</button>
              <button onClick={() => { setShowPayConfirm(false); onPaySiblings(payScope === 'combined' ? 'all' : current.id) }} className="flex-1 rounded-lg bg-indigo-700 py-2 font-bold text-white hover:bg-indigo-800">Pay {formatINR(payableAmount)}</button>
            </div>
          </div>
        </div>
      )}

      {/* PTM Slot Modal */}
      {showPtm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" onClick={() => setShowPtm(false)}>
          <div className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 p-5 space-y-3 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center"><h3 className="text-sm font-bold">Book PTM Slot ({current?.name.split(' ')[0]})</h3><button onClick={() => setShowPtm(false)}><X className="h-4 w-4" /></button></div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {['Sat 26 Dec, 9:40 AM', 'Sat 26 Dec, 10:20 AM', 'Sat 26 Dec, 11:00 AM', 'Sat 26 Dec, 11:40 AM'].map((slot) => (
                <button key={slot} onClick={() => setPtmSlot(slot)} className={`rounded-lg border p-2.5 font-semibold ${ptmSlot === slot ? 'border-indigo-700 bg-indigo-50 text-indigo-800' : 'border-slate-200'}`}>{slot}</button>
              ))}
            </div>
            <button onClick={() => { onBookPtm({ student: current.name, slot: ptmSlot }); setShowPtm(false) }} className="w-full rounded-lg bg-indigo-700 py-2 text-xs font-bold text-white">Confirm 10-Min Slot</button>
          </div>
        </div>
      )}

      {/* DPDP Consent Modal */}
      {showDpdp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" onClick={() => setShowDpdp(false)}>
          <div className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 p-5 space-y-3 shadow-2xl text-xs" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center"><h3 className="text-sm font-bold">DPDP Act 2023 Parental Consent</h3><button onClick={() => setShowDpdp(false)}><X className="h-4 w-4" /></button></div>
            <p className="text-slate-600">Zero ads and zero child behavioral tracking are hard-coded across QuantumLeap.</p>
            {[
              ['erpCore', 'School Records & Fee Processing (Required)', true],
              ['waAlerts', 'WhatsApp Attendance & Fee Alerts (Optional)', false],
              ['academicAlerts', 'Early Academic Intervention Alerts (Optional)', false],
            ].map(([k, label, locked]) => (
              <label key={k} className="flex items-center justify-between rounded-lg border border-slate-200 p-2.5">
                <span className="font-medium text-slate-800">{label}</span>
                <input type="checkbox" disabled={locked} checked={!!state.dpdpConsents[k]} onChange={() => onUpdateConsent(k)} className="accent-indigo-700" />
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
