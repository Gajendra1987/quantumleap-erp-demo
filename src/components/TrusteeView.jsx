import React, { useState } from 'react'
import { CheckCircle2, XCircle, MessageCircle, AlertTriangle, TrendingUp, Send, ShieldCheck, X } from 'lucide-react'
import { CAMPUSES, CASHFLOW_SERIES, formatCompactINR, formatINR } from '../data/mockData'

export default function TrusteeView({ state, density, onApproveWaiver, onRejectWaiver, onNudgeBucket, onNotify }) {
  const [campusId, setCampusId] = useState('all')
  const [showDigest, setShowDigest] = useState(false)
  const campus = CAMPUSES.find((c) => c.id === campusId) || CAMPUSES[0]

  const extraCollected = state.receipts.slice(0, state.receipts.length - 3).reduce((s, r) => s + (r.bounced ? 0 : r.amount), 0)
  const liveCollected = campus.collected + (campusId === 'all' || campusId === 'pune' ? extraCollected : 0)
  const livePending = Math.max(0, campus.pendingParent - (campusId === 'all' || campusId === 'pune' ? extraCollected : 0))
  const pendingWaivers = state.waivers.filter((w) => w.status === 'pending')

  const buckets = [
    { key: '0-30', label: '0–30 days', amount: 4200000, pct: 38, color: 'bg-indigo-500', count: 148 },
    { key: '31-60', label: '31–60 days', amount: 3100000, pct: 28, color: 'bg-amber-500', count: 96 },
    { key: '61-90', label: '61–90 days', amount: 2300000, pct: 20, color: 'bg-orange-500', count: 64 },
    { key: '90+', label: '90+ days', amount: 1600000, pct: 14, color: 'bg-rose-600', count: 41 },
  ]

  const pad = density === 'compact' ? 'py-1.5 px-2.5 text-xs' : 'py-3 px-4 text-sm'

  return (
    <div className="space-y-5">
      {/* Header & Campus Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Trustee Command Center</h1>
          <p className="text-xs text-slate-500">AY 2026–27 · Real-time cash flow, fee recovery & exception control</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
            {CAMPUSES.map((c) => (
              <button
                key={c.id}
                onClick={() => setCampusId(c.id)}
                className={`rounded-md px-2.5 py-1.5 font-medium transition ${campusId === c.id ? 'bg-indigo-700 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'}`}
              >
                {c.id === 'all' ? 'All 3' : c.name.split(' ')[0]}
              </button>
            ))}
          </div>
          <button
            onClick={() => setShowDigest(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition"
          >
            <MessageCircle className="h-3.5 w-3.5" /> 7 PM WA Digest
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KpiCard title="Collected YTD" value={formatCompactINR(liveCollected)} sub={`of ${formatCompactINR(campus.target)} target (${Math.round((liveCollected / campus.target) * 100)}%)`} tone="emerald" />
        <KpiCard title="Pending Parent Dues" value={formatCompactINR(livePending)} sub={`Excludes ${formatCompactINR(campus.rteGovtDue)} RTE Govt.`} tone="amber" />
        <KpiCard title="Attendance Today" value={`${campus.attendancePct}%`} sub={`${campus.students.toLocaleString('en-IN')} active students`} tone="indigo" />
        <KpiCard title="Open Enquiries" value={String(campus.openLeads + (state.leads.length - 5))} sub={`${campus.conversionPct}% enquiry → seat`} tone="slate" />
      </div>

      {/* 90-Day Forecast + Waiver Radar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 space-y-4">
          {/* Aging Buckets */}
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Fee Default Aging Buckets</h2>
                <p className="text-[11px] text-slate-500">RTE Sec. 12(1)(c) state claims isolated separately — zero inflated bad debt</p>
              </div>
              <span className="text-xs font-semibold tabular-nums text-slate-700">{formatCompactINR(livePending)}</span>
            </div>
            <div className="space-y-2.5">
              {buckets.map((b) => {
                const nudged = state.nudgedBuckets.includes(b.key)
                return (
                  <div key={b.key} className="flex items-center gap-3">
                    <div className="w-20 text-xs font-medium text-slate-600">{b.label}</div>
                    <div className="flex-1 h-6 rounded-md bg-slate-100 overflow-hidden relative">
                      <div className={`h-full ${b.color} rounded-md transition-all`} style={{ width: `${b.pct}%` }} />
                      <span className="absolute inset-y-0 left-2 flex items-center text-[11px] font-semibold text-white drop-shadow-xs">{b.count} families</span>
                    </div>
                    <div className="w-20 text-right text-xs font-semibold tabular-nums text-slate-800">{formatCompactINR(b.amount)}</div>
                    <button
                      onClick={() => onNudgeBucket(b.key, b.count)}
                      disabled={nudged}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${nudged ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200'}`}
                    >
                      {nudged ? <><CheckCircle2 className="h-3 w-3" /> Sent</> : <><Send className="h-3 w-3" /> Nudge</>}
                    </button>
                  </div>
                )
              })}
            </div>
          </div>

          {/* 90-Day Cash-Flow Forecast */}
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-indigo-600" />
                <h2 className="text-sm font-semibold text-slate-900">90-Day Cash-Flow Forecast (₹ Lakhs)</h2>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-xs bg-indigo-600" /> Projected Inflow</span>
                <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-xs bg-slate-300" /> Payroll & Ops Outflow</span>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-6 pt-2 items-end h-36">
              {CASHFLOW_SERIES.map((m) => (
                <div key={m.month} className="flex flex-col items-center gap-1.5 h-full justify-end">
                  <div className="flex items-end gap-2 w-full justify-center h-24">
                    <div className="w-8 rounded-t bg-indigo-600 relative group" style={{ height: `${(m.inflow / 280) * 100}%` }}>
                      <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[10px] font-semibold tabular-nums text-indigo-700">{m.inflow}L</span>
                    </div>
                    <div className="w-8 rounded-t bg-slate-300 relative" style={{ height: `${(m.outflow / 280) * 100}%` }}>
                      <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[10px] font-medium tabular-nums text-slate-500">{m.outflow}L</span>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-slate-700">{m.month} 2027</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Exception & Waiver Radar */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-4 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <h2 className="text-sm font-semibold text-slate-900">Exception & Waiver Radar</h2>
            </div>
            <span className="rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] font-semibold text-amber-800">{pendingWaivers.length} pending</span>
          </div>

          {pendingWaivers.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center rounded-lg border border-dashed border-emerald-200 bg-emerald-50/50 p-6 text-center">
              <ShieldCheck className="h-8 w-8 text-emerald-600 mb-2" />
              <p className="text-sm font-semibold text-emerald-900">All caught up</p>
              <p className="text-xs text-emerald-700 mt-0.5">Zero unauthorized fee discounts pending approval.</p>
            </div>
          ) : (
            <div className="space-y-3 flex-1">
              {pendingWaivers.map((w) => (
                <div key={w.id} className="rounded-lg border border-slate-200 bg-slate-50/60 p-3 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-slate-900">{w.studentName}</p>
                      <p className="text-[11px] text-slate-500">{w.campus} · by {w.requestedBy} · {w.createdAt}</p>
                    </div>
                    <span className="tabular-nums text-sm font-bold text-rose-700">{formatINR(w.amount)}</span>
                  </div>
                  <p className="text-xs text-slate-700 bg-white rounded border border-slate-200 px-2.5 py-1.5">"{w.reason}"</p>
                  <div className="flex items-center gap-2 pt-0.5">
                    <button onClick={() => onApproveWaiver(w.id)} className="flex-1 inline-flex items-center justify-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                    </button>
                    <button onClick={() => onRejectWaiver(w.id)} className="flex-1 inline-flex items-center justify-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                      <XCircle className="h-3.5 w-3.5" /> Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {state.waivers.some((w) => w.status !== 'pending') && (
            <div className="mt-3 pt-3 border-t border-slate-100 space-y-1.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Recent Audit Decisions</p>
              {state.waivers.filter((w) => w.status !== 'pending').slice(0, 3).map((w) => (
                <div key={w.id} className="flex items-center justify-between text-[11px] text-slate-600">
                  <span>{w.studentName} ({formatINR(w.amount)})</span>
                  <span className={`font-semibold uppercase ${w.status === 'approved' ? 'text-emerald-700' : 'text-rose-700'}`}>{w.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Branch Benchmarking Matrix */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-4 py-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">Branch-vs-Branch Benchmarking Matrix</h2>
          <span className="text-[11px] text-slate-500">Normalized operational KPIs across Trust campuses</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className={pad}>Campus</th>
                <th className={`${pad} text-right`}>Students</th>
                <th className={`${pad} text-right`}>Collection %</th>
                <th className={`${pad} text-right`}>Attendance %</th>
                <th className={`${pad} text-right`}>Lead → Seat</th>
                <th className={`${pad} text-right`}>Surplus / Student</th>
                <th className={pad}>Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {CAMPUSES.filter((c) => c.id !== 'all').map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className={`${pad} font-semibold text-slate-900`}>{c.name}</td>
                  <td className={`${pad} text-right tabular-nums`}>{c.students.toLocaleString('en-IN')}</td>
                  <td className={`${pad} text-right tabular-nums font-medium`}>{Math.round((c.collected / c.target) * 100)}%</td>
                  <td className={`${pad} text-right tabular-nums`}>{c.attendancePct}%</td>
                  <td className={`${pad} text-right tabular-nums`}>{c.conversionPct}%</td>
                  <td className={`${pad} text-right tabular-nums font-semibold`}>{formatINR(c.surplusPerStudent)}</td>
                  <td className={pad}>
                    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold border ${
                      c.status === 'Healthy' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                      c.status === 'Watch' ? 'bg-amber-50 text-amber-800 border-amber-200' :
                      'bg-rose-50 text-rose-700 border-rose-200'
                    }`}>{c.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 7 PM WhatsApp Digest Preview Modal */}
      {showDigest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]" onClick={() => setShowDigest(false)}>
          <div className="w-full max-w-sm rounded-2xl overflow-hidden bg-[#ECE5DD] shadow-2xl border border-slate-300" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between bg-[#075E54] px-4 py-3 text-white">
              <div>
                <p className="text-sm font-semibold">QuantumLeap Executive Bot</p>
                <p className="text-[10px] opacity-80">Daily Digest · 7:00 PM IST</p>
              </div>
              <button onClick={() => setShowDigest(false)} className="rounded p-1 hover:bg-white/10"><X className="h-4 w-4" /></button>
            </div>
            <div className="p-4">
              <div className="rounded-xl bg-white p-3.5 shadow-sm text-xs text-slate-800 space-y-2 leading-relaxed">
                <p className="font-bold text-slate-900">📊 Daily Trust Pulse — 21 Dec 2026</p>
                <p>💰 <strong>Collected Today:</strong> {formatINR(25200 + extraCollected)} (UPI 72% · Cheque 28%)</p>
                <p>📅 <strong>YTD Total:</strong> {formatCompactINR(liveCollected)} / {formatCompactINR(campus.target)}</p>
                <p>👩‍🏫 <strong>Attendance:</strong> 93.4% (Lowest: Grade 9B · 84%)</p>
                <p>📝 <strong>Waivers Pending:</strong> {pendingWaivers.length} requests</p>
                <p>🎯 <strong>Admissions:</strong> 14 new enquiries today (2 overdue SLA)</p>
                <div className="pt-2 border-t border-slate-100 flex justify-between items-center">
                  <button onClick={() => { setShowDigest(false); onNotify('Digest delivered to Trustee WhatsApp!') }} className="w-full rounded-lg bg-indigo-50 py-1.5 font-semibold text-indigo-700 hover:bg-indigo-100">
                    Send Test Copy to My Phone
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function KpiCard({ title, value, sub, tone }) {
  const accent = {
    emerald: 'border-l-emerald-600',
    amber: 'border-l-amber-500',
    indigo: 'border-l-indigo-600',
    slate: 'border-l-slate-400',
  }[tone]
  return (
    <div className={`rounded-xl border border-slate-200 border-l-4 ${accent} bg-white p-4`}>
      <p className="text-[11px] font-medium text-slate-500">{title}</p>
      <p className="mt-1 text-2xl font-bold tracking-tight tabular-nums text-slate-900">{value}</p>
      <p className="mt-0.5 text-[11px] text-slate-500">{sub}</p>
    </div>
  )
}
