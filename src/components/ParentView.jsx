import React, { useState } from 'react'
import { Smartphone, Bus, CheckCircle2, IndianRupee, ShieldCheck, Calendar, FileText, Globe, Send } from 'lucide-react'
import { formatINR } from '../data/mockData'

export default function ParentView({ state, onPaySiblings, onAckCircular, onSubmitLeave, onOpenReceipt, onNotify }) {
  const [phoneFrame, setPhoneFrame] = useState(true)
  const [activeSibling, setActiveSibling] = useState('ADM-101')
  const [showEmi, setShowEmi] = useState(false)
  const [leaveReason, setLeaveReason] = useState('')

  const siblings = state.students.filter((s) => s.siblingGroup === 'SHARMA-1')
  const current = siblings.find((s) => s.id === activeSibling) || siblings[0]
  const combinedDue = siblings.reduce((sum, s) => sum + (s.pending || 0), 0)
  const latestReceipt = state.receipts.find((r) => r.studentId === current?.id || r.studentId === 'ADM-101')

  const inner = (
    <div className="space-y-4">
      {/* Sibling Switcher + Language Ready Badge */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex gap-1.5">
          {siblings.map((sib) => (
            <button
              key={sib.id}
              onClick={() => setActiveSibling(sib.id)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${activeSibling === sib.id ? 'bg-indigo-700 text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'}`}
            >
              {sib.name.split(' ')[0]} · {sib.grade}{sib.sec}
            </button>
          ))}
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 border border-slate-200 px-2.5 py-1 text-[10px] font-semibold text-slate-600" title="Phase 3 multi-language ready (hi, mr, ta, te, kn, gu)">
          <Globe className="h-3 w-3" /> EN
        </span>
      </div>

      {/* Combined 1-Tap UPI Fee Checkout */}
      <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-700 to-indigo-900 p-4 text-white shadow-sm">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[11px] font-medium text-indigo-200">Combined Sibling Dues (Zero Login)</p>
            <p className="text-2xl font-bold tabular-nums mt-0.5">{formatINR(combinedDue)}</p>
          </div>
          <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-semibold">GST Exempt</span>
        </div>

        {combinedDue > 0 ? (
          <div className="mt-3 space-y-2">
            <div className="flex gap-2">
              <button
                onClick={onPaySiblings}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-white px-3 py-2.5 text-xs font-bold text-indigo-900 hover:bg-indigo-50 transition"
              >
                <IndianRupee className="h-3.5 w-3.5" /> 1-Tap Pay via UPI
              </button>
              <button
                onClick={() => setShowEmi(!showEmi)}
                className="rounded-xl bg-white/15 px-3 py-2.5 text-xs font-semibold text-white hover:bg-white/25"
              >
                EMI?
              </button>
            </div>
            {showEmi && (
              <div className="rounded-lg bg-white/10 p-2.5 text-[11px] text-indigo-100">
                Split into <strong>6 mo × {formatINR(Math.ceil(combinedDue / 6))}/mo</strong> (NBFC partner, Phase 3) — school gets settled upfront!
              </div>
            )}
          </div>
        ) : (
          <div className="mt-3 flex items-center justify-between rounded-xl bg-emerald-500/20 border border-emerald-300/30 px-3 py-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-100"><CheckCircle2 className="h-4 w-4" /> All Dues Paid!</span>
            {latestReceipt && (
              <button onClick={() => onOpenReceipt(latestReceipt)} className="underline font-semibold text-white">View Receipt</button>
            )}
          </div>
        )}
      </div>

      {/* Live GPS Bus Card */}
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 flex items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="rounded-lg bg-emerald-600 p-2 text-white"><Bus className="h-4 w-4" /></div>
          <div>
            <p className="text-xs font-bold text-emerald-950">Bus R-04 · 1.1 km away (~4 min)</p>
            <p className="text-[11px] text-emerald-800">Next stop: Baner Road Gate 2 · Geofence alert active</p>
          </div>
        </div>
        <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
      </div>

      {/* Digital Diary & Circular Ack */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5">
        <p className="text-xs font-bold text-slate-900">Diary & Circulars ({current?.name.split(' ')[0]})</p>
        {state.diary.map((d) => {
          const acked = !!state.circularsAck[d.id]
          return (
            <div key={d.id} className="rounded-lg border border-slate-100 bg-slate-50 p-2.5 flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-slate-900">{d.title}</p>
                <p className="text-[10px] text-slate-500">{d.subject} · Compressed media</p>
              </div>
              <button
                onClick={() => onAckCircular(d.id)}
                className={`shrink-0 rounded-md px-2.5 py-1 text-[10px] font-semibold ${acked ? 'bg-emerald-100 text-emerald-800' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}
              >
                {acked ? 'Ack ✓' : 'Acknowledge'}
              </button>
            </div>
          )
        })}
      </div>

      {/* Leave Request & Quick Portfolio */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
        <p className="text-xs font-bold text-slate-900">Apply Leave (syncs to Teacher screen)</p>
        <div className="flex gap-2">
          <input value={leaveReason} onChange={(e) => setLeaveReason(e.target.value)} placeholder="e.g. Fever — 1 day tomorrow" className="flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs outline-none focus:border-indigo-600" />
          <button
            onClick={() => { if (!leaveReason.trim()) return; onSubmitLeave(current, leaveReason); setLeaveReason('') }}
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-800"
          >
            <Send className="h-3 w-3" /> Send
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 text-xs">
        <button onClick={() => onNotify('PTM slot picker: Saturday 10:20 AM booked with Grade 7A Teacher!')} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-3 font-semibold text-slate-800 hover:bg-slate-50">
          <Calendar className="h-4 w-4 text-indigo-600" /> Book PTM Slot
        </button>
        <button onClick={() => latestReceipt && onOpenReceipt(latestReceipt)} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-3 font-semibold text-slate-800 hover:bg-slate-50">
          <FileText className="h-4 w-4 text-indigo-600" /> Report & Receipts
        </button>
      </div>

      <div className="flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-2 text-[10px] text-slate-600">
        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
        <span><strong>DPDP Act 2023 Protected:</strong> Zero ads · Zero child tracking · Verifiable parental consent active.</span>
      </div>
    </div>
  )

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Parent & Student Super-App</h1>
          <p className="text-xs text-slate-500">Single login for all siblings · 1-tap WhatsApp UPI checkout · Live bus ETA</p>
        </div>
        <button
          onClick={() => setPhoneFrame(!phoneFrame)}
          className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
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
    </div>
  )
}
