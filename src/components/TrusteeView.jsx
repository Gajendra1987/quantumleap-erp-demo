import React, { useState, useEffect } from 'react'
import {
  CheckCircle2, XCircle, MessageCircle, AlertTriangle, TrendingUp, Send,
  ShieldCheck, X, History, Calculator, Landmark, Plus, Megaphone, Save
} from 'lucide-react'
import { CAMPUSES, CASHFLOW_SERIES, formatCompactINR, formatINR } from '../data/mockData'
import RichTextEditor, { FormattedText } from './RichTextEditor'
import AttachmentPicker, { AttachmentChips } from './AttachmentPicker'

export default function TrusteeView({
  state, activeTab = 'overview', density,
  onApproveWaiver, onRejectWaiver, onNudgeBucket, onOpenStudent360, onNotify,
  onUpdateCampusTargets, onAddCapex, onDecideCapex, onPostDirective,
}) {
  const [campusId, setCampusId] = useState('all')
  const [showDigest, setShowDigest] = useState(false)
  const [drillBucket, setDrillBucket] = useState(null)
  const [rejectTarget, setRejectTarget] = useState(null)
  const [rejectReason, setRejectReason] = useState('')
  const [rejectFiles, setRejectFiles] = useState([])
  const [showAudit, setShowAudit] = useState(false)

  // Governance state
  const [targets, setTargets] = useState(state.campusTargets || [])
  const [capexTitle, setCapexTitle] = useState('')
  const [capexCampus, setCapexCampus] = useState('Pune Main')
  const [capexAmt, setCapexAmt] = useState('')
  const [capexRationale, setCapexRationale] = useState('')
  const [capexFiles, setCapexFiles] = useState([])
  const [dirTitle, setDirTitle] = useState('')
  const [dirBody, setDirBody] = useState('')
  const [dirFiles, setDirFiles] = useState([])

  // Interactive ROI Estimator
  const [roiStudents, setRoiStudents] = useState(1200)
  const [roiAvgFee, setRoiAvgFee] = useState(60000)

  useEffect(() => {
    setTargets(state.campusTargets || [])
  }, [state.campusTargets])

  // Unified Campus List derived from single source of truth: state.campusMaster
  const masterList = (state.campusMaster || []).filter((c) => c.active !== false)
  const campusRows = masterList.length > 0
    ? masterList.map((c) => ({
        id: c.id, name: `${c.name} (${c.board})`, short: c.short || c.name, board: c.board,
        students: c.seatCapacity || 800,
        collected: c.collectedSeed ?? 0,
        target: Math.round((c.targetFeeCr || 4) * 10000000),
        pendingParent: c.pendingParentSeed ?? 0,
        rteGovtDue: c.rteGovtDue ?? 0,
        attendancePct: c.attendancePct ?? 94.0,
        openLeads: c.openLeads ?? 0,
        conversionPct: c.conversionPct ?? 30,
        surplusPerStudent: c.surplusPerStudent ?? 12000,
        status: c.status || 'Healthy',
      }))
    : CAMPUSES.filter((c) => c.id !== 'all')
  const allCampusAgg = {
    id: 'all', name: `All ${campusRows.length} Campuses`, short: `All ${campusRows.length}`,
    students: campusRows.reduce((s, c) => s + c.students, 0),
    collected: campusRows.reduce((s, c) => s + c.collected, 0),
    target: campusRows.reduce((s, c) => s + c.target, 0),
    pendingParent: campusRows.reduce((s, c) => s + c.pendingParent, 0),
    rteGovtDue: campusRows.reduce((s, c) => s + c.rteGovtDue, 0),
    attendancePct: Number((campusRows.reduce((s, c) => s + c.attendancePct, 0) / Math.max(1, campusRows.length)).toFixed(1)),
    openLeads: campusRows.reduce((s, c) => s + c.openLeads, 0),
    conversionPct: Number((campusRows.reduce((s, c) => s + c.conversionPct, 0) / Math.max(1, campusRows.length)).toFixed(1)),
    surplusPerStudent: Math.round(campusRows.reduce((s, c) => s + c.surplusPerStudent, 0) / Math.max(1, campusRows.length)),
    status: 'Healthy',
  }
  const allCampuses = [allCampusAgg, ...campusRows]
  const campus = allCampuses.find((c) => c.id === campusId) || allCampusAgg

  // Filter live receipts strictly by selected campus (never lump Jaipur/Indore into Pune!)
  const exemptReceiptNet = state.receipts.reduce((sum, r) => {
    if (r.gstClass === 'taxable') return sum
    if (campusId !== 'all' && (r.campus || 'pune') !== campusId) return sum
    if (r.isSeed) return (r.bounced || r.cancelled) ? sum - r.amount : sum
    return (!r.bounced && !r.cancelled) ? sum + r.amount : sum
  }, 0)
  const taxableStoreNet = state.receipts.reduce((sum, r) => {
    if (r.gstClass !== 'taxable' || r.bounced || r.cancelled) return sum
    if (campusId !== 'all' && (r.campus || 'pune') !== campusId) return sum
    return sum + r.amount
  }, 0)

  const liveCollected = Math.max(0, campus.collected + exemptReceiptNet)
  const livePending = Math.max(0, campus.pendingParent - exemptReceiptNet)
  const payrollPct = campusId === 'pune' ? '56.4%' : campusId === 'jaipur' ? '61.2%' : campusId === 'indore' ? '67.8%' : '59.6%'
  const pendingWaivers = state.waivers.filter((w) => w.status === 'pending')
  const pendingCapex = (state.capexRequests || []).filter((c) => c.status === 'pending')
  const openLeadsDelta = state.leads.filter((l) => l.stage !== 'Lost' && l.stage !== 'Enrolled' && (campusId === 'all' || (l.campus || '').toLowerCase().includes(campusId))).length - (campusId === 'all' ? 5 : 0)
  const activeStudentsCount = state.students.filter((s) => s.active !== false && (campusId === 'all' || (s.campus || 'pune') === campusId)).length
  const headcountDelta = campusId === 'all' ? activeStudentsCount - 8 : 0

  // ROI Calculations (incl. non-creditable 18% GST for Educational Trusts + WhatsApp BSP estimate)
  const annualFeePool = roiStudents * roiAvgFee
  const leakageRecovered = Math.round(annualFeePool * 0.015)
  const dsoSavings = Math.round((annualFeePool / 12) * 0.06)
  const smsSavings = roiStudents * 95
  const totalBenefit = leakageRecovered + dsoSavings + smsSavings
  const baseSaasCost = roiStudents * 320
  const gstOnSaas = Math.round(baseSaasCost * 0.18) // Non-creditable for GST-exempt schools
  const waBspCost = roiStudents * 18
  const annualSaasCost = baseSaasCost + gstOnSaas + waBspCost
  const roiMultiple = (totalBenefit / Math.max(1, annualSaasCost)).toFixed(1)
  const paybackDays = Math.max(12, Math.round((annualSaasCost / Math.max(1, totalBenefit)) * 365))

  const campusProfile = {
    all: { shares: [38, 28, 20, 14], counts: [148, 96, 64, 41] },
    pune: { shares: [48, 27, 16, 9], counts: [62, 34, 19, 10] },
    jaipur: { shares: [34, 30, 22, 14], counts: [52, 39, 26, 17] },
    indore: { shares: [28, 27, 23, 22], counts: [34, 23, 19, 14] },
  }[campusId] || { shares: [38, 28, 20, 14], counts: [148, 96, 64, 41] }

  const buckets = [
    { key: '0-30', label: '0–30 days', min: 1, max: 30, color: 'bg-indigo-500' },
    { key: '31-60', label: '31–60 days', min: 31, max: 60, color: 'bg-amber-500' },
    { key: '61-90', label: '61–90 days', min: 61, max: 90, color: 'bg-orange-500' },
    { key: '90+', label: '90+ days', min: 91, max: 9999, color: 'bg-rose-600' },
  ].map((b, i) => ({
    ...b,
    pct: campusProfile.shares[i],
    count: campusProfile.counts[i],
    amount: Math.round((livePending * campusProfile.shares[i]) / 100),
  }))

  const cfScale = campus.target / CAMPUSES[0].target
  const campusCashflow = CASHFLOW_SERIES.map((m) => ({
    month: m.month,
    inflow: Math.round(m.inflow * cfScale),
    outflow: Math.round(m.outflow * cfScale),
  }))
  const cfMax = Math.max(10, ...campusCashflow.flatMap((m) => [m.inflow, m.outflow])) * 1.15

  const drillStudents = drillBucket
    ? state.students.filter((s) => !s.rte && s.active !== false && s.pending > 0 && s.daysOverdue >= drillBucket.min && s.daysOverdue <= drillBucket.max)
    : []

  const pad = density === 'compact' ? 'py-1.5 px-2.5 text-xs' : 'py-3 px-4 text-sm'

  const handleSaveCapex = (e) => {
    e.preventDefault()
    if (!capexTitle.trim() || !Number(capexAmt)) return
    onAddCapex({
      title: capexTitle.trim(),
      campus: capexCampus,
      amount: Number(capexAmt),
      rationale: capexRationale.trim() || 'Board capital expenditure proposal',
      attachments: capexFiles,
    })
    setCapexTitle(''); setCapexAmt(''); setCapexRationale(''); setCapexFiles([])
  }

  return (
    <div className="space-y-5">
      {/* OVERVIEW */}
      {activeTab === 'overview' && (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-slate-900">Executive Overview</h1>
                <span className="rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600">
                  {campus.students + (campusId === 'all' ? headcountDelta : 0)} students · Live deltas
                </span>
              </div>
              <p className="text-xs text-slate-500">AY 2026–27 · Click any Aging Bucket to drill into sample families · Manage targets &amp; Capex in Board Governance</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
                {allCampuses.map((c) => (
                  <button key={c.id} onClick={() => setCampusId(c.id)} className={`rounded-md px-2.5 py-1.5 font-medium transition ${campusId === c.id ? 'bg-indigo-700 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>{c.short}</button>
                ))}
              </div>
              <button onClick={() => setShowAudit(!showAudit)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><History className="h-3.5 w-3.5" /> Audit ({state.auditLogs.length})</button>
              <button onClick={() => setShowDigest(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"><MessageCircle className="h-3.5 w-3.5" /> 7 PM WA Digest</button>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
            <KpiCard title="Collected YTD (Exempt)" value={formatCompactINR(liveCollected)} sub={`of ${formatCompactINR(campus.target)} · +${formatINR(taxableStoreNet)} Store`} tone="emerald" />
            <KpiCard title="Pending Parent Dues" value={formatCompactINR(livePending)} sub={`Excludes ${formatCompactINR(campus.rteGovtDue)} RTE Govt.`} tone="amber" />
            <KpiCard title="Staff Cost / Fee Ratio" value={payrollPct} sub="Target band: 55–68% (Healthy)" tone="indigo" />
            <KpiCard title="Attendance Today" value={`${campus.attendancePct}%`} sub={`${(campus.students + (campusId === 'all' ? headcountDelta : 0)).toLocaleString('en-IN')} active students`} tone="slate" />
            <KpiCard title="Open Enquiries" value={String(Math.max(0, campus.openLeads + openLeadsDelta))} sub={`${campus.conversionPct}% enquiry → seat`} tone="slate" />
          </div>

          {showAudit && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 space-y-2">
              <div className="flex items-center justify-between"><h2 className="text-xs font-bold uppercase tracking-wider text-indigo-900">Immutable Audit Log</h2><button aria-label="Close audit log" onClick={() => setShowAudit(false)}><X className="h-4 w-4 text-slate-500" /></button></div>
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {state.auditLogs.map((l) => (
                  <div key={l.id} className="flex flex-wrap justify-between gap-2 rounded-lg bg-white border border-slate-200 px-3 py-2 text-xs"><span><strong>{l.actor}:</strong> {l.action}</span><span className="text-[11px] text-slate-400">{l.ts}</span></div>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 space-y-4">
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">Fee Default Aging Buckets <span className="text-[11px] font-normal text-indigo-700">(Click to drill down)</span></h2>
                    <p className="text-[11px] text-slate-500">Illustrative group total · RTE Sec. 12(1)(c) state claims isolated separately</p>
                  </div>
                  <span className="text-xs font-semibold tabular-nums">{formatCompactINR(livePending)}</span>
                </div>
                <div className="space-y-2.5">
                  {buckets.map((b) => {
                    const nudged = state.nudgedBuckets.includes(b.key)
                    return (
                      <div key={b.key} className="flex items-center gap-3">
                        <button onClick={() => setDrillBucket(b)} className="w-20 text-left text-xs font-semibold text-indigo-700 hover:underline">{b.label}</button>
                        <button onClick={() => setDrillBucket(b)} className="flex-1 h-6 rounded-md bg-slate-100 overflow-hidden relative text-left group">
                          <div className={`h-full ${b.color} rounded-md transition-all group-hover:opacity-90`} style={{ width: `${b.pct}%` }} />
                          <span className="absolute inset-y-0 left-2 flex items-center text-[11px] font-semibold text-white drop-shadow-xs">{b.count} families</span>
                        </button>
                        <div className="w-20 text-right text-xs font-semibold tabular-nums">{formatCompactINR(b.amount)}</div>
                        <button onClick={() => onNudgeBucket(b.key, b.count)} disabled={nudged} className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${nudged ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200'}`}>
                          {nudged ? <><CheckCircle2 className="h-3 w-3" /> Sent</> : <><Send className="h-3 w-3" /> Nudge</>}
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2"><TrendingUp className="h-4 w-4 text-indigo-600" /><h2 className="text-sm font-semibold">90-Day Cash-Flow Forecast (₹ Lakhs)</h2></div>
                  <div className="flex items-center gap-3 text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-xs bg-indigo-600" /> Inflow</span>
                    <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-xs bg-slate-300" /> Outflow</span>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-6 pt-2 items-end h-36">
                  {campusCashflow.map((m) => (
                    <div key={m.month} className="flex flex-col items-center gap-1.5 h-full justify-end">
                      <div className="flex items-end gap-2 w-full justify-center h-24">
                        <div className="w-8 rounded-t bg-indigo-600 relative transition-all duration-300" style={{ height: `${Math.max(8, (m.inflow / cfMax) * 100)}%` }}><span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[10px] font-semibold tabular-nums text-indigo-700">{m.inflow}L</span></div>
                        <div className="w-8 rounded-t bg-slate-300 relative transition-all duration-300" style={{ height: `${Math.max(8, (m.outflow / cfMax) * 100)}%` }}><span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[10px] font-medium tabular-nums text-slate-500">{m.outflow}L</span></div>
                      </div>
                      <span className="text-xs font-semibold text-slate-700">{m.month} 2027</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-4 flex flex-col">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-amber-600" /><h2 className="text-sm font-semibold">Exception &amp; Waiver Radar</h2></div>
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
                        <div><p className="text-xs font-semibold text-slate-900">{w.studentName}</p><p className="text-[11px] text-slate-500">{w.campus} · by {w.requestedBy}</p></div>
                        <span className="tabular-nums text-sm font-bold text-rose-700">{formatINR(w.amount)}</span>
                      </div>
                      <p className="text-xs text-slate-700 bg-white rounded border border-slate-200 px-2.5 py-1.5">"{w.reason}"</p>
                      {w.attachments && w.attachments.length > 0 && <AttachmentChips files={w.attachments} compact />}
                      <div className="flex items-center gap-2 pt-0.5">
                        <button onClick={() => onApproveWaiver(w.id)} className="flex-1 inline-flex items-center justify-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"><CheckCircle2 className="h-3.5 w-3.5" /> Approve</button>
                        <button onClick={() => { setRejectTarget(w); setRejectReason(''); setRejectFiles([]) }} className="flex-1 inline-flex items-center justify-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"><XCircle className="h-3.5 w-3.5" /> Reject</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {state.waivers.some((w) => w.status !== 'pending') && (
                <div className="mt-3 pt-3 border-t border-slate-100 space-y-1.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Recent Audit Decisions</p>
                  {state.waivers.filter((w) => w.status !== 'pending').slice(0, 3).map((w) => (
                    <div key={w.id} className="text-[11px] text-slate-600 space-y-1">
                      <div className="flex justify-between gap-2">
                        <span>{w.studentName} ({formatINR(w.amount)}){w.decisionNote ? ` · ${w.decisionNote}` : ''}</span>
                        <span className={`font-semibold uppercase ${w.status === 'approved' ? 'text-emerald-700' : 'text-rose-700'}`}>{w.status}</span>
                      </div>
                      {w.decisionAttachments && w.decisionAttachments.length > 0 && <AttachmentChips files={w.decisionAttachments} compact />}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
            <div className="border-b border-slate-200 px-4 py-3 flex items-center justify-between"><h2 className="text-sm font-semibold">Branch-vs-Branch Benchmarking Matrix</h2><span className="text-[11px] text-slate-500">Normalized Trust KPIs</span></div>
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200"><tr><th className={pad}>Campus</th><th className={`${pad} text-right`}>Students</th><th className={`${pad} text-right`}>Collection %</th><th className={`${pad} text-right`}>Attendance %</th><th className={`${pad} text-right`}>Lead → Seat</th><th className={`${pad} text-right`}>Surplus / Student</th><th className={pad}>Status</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {campusRows.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50"><td className={`${pad} font-semibold`}>{c.name}</td><td className={`${pad} text-right tabular-nums`}>{c.students.toLocaleString('en-IN')}</td><td className={`${pad} text-right tabular-nums font-medium`}>{Math.round((c.collected / c.target) * 100)}%</td><td className={`${pad} text-right tabular-nums`}>{c.attendancePct}%</td><td className={`${pad} text-right tabular-nums`}>{c.conversionPct}%</td><td className={`${pad} text-right tabular-nums font-semibold`}>{formatINR(c.surplusPerStudent)}</td><td className={pad}><span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold border ${c.status === 'Healthy' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : c.status === 'Watch' ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>{c.status}</span></td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* BOARD GOVERNANCE (Trustee Data Entry!) */}
      {activeTab === 'governance' && (
        <div className="space-y-5">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">Board Governance &amp; Targets</h1>
            <p className="text-xs text-slate-500">Trustee-level write actions: set annual campus budgets, approve/log Capex, and publish Chairman directives</p>
          </div>

          {/* 1. Editable Annual Campus Budget Targets */}
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-slate-200 bg-slate-50">
              <div className="flex items-center gap-2">
                <Landmark className="h-4 w-4 text-indigo-700" />
                <h2 className="text-sm font-bold text-slate-900">Annual Campus Targets (AY 2026–27)</h2>
              </div>
              <button
                onClick={() => onUpdateCampusTargets(targets)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-indigo-800"
              >
                <Save className="h-3.5 w-3.5" /> Save Board Targets
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/70 text-[11px] uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-2.5">Campus</th>
                    <th className="px-5 py-2.5">Fee Target (₹ Cr)</th>
                    <th className="px-5 py-2.5">Surplus / Student Goal (₹)</th>
                    <th className="px-5 py-2.5">Seat Capacity Target</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {targets.map((t, idx) => (
                    <tr key={t.id}>
                      <td className="px-5 py-3 font-semibold text-slate-900">{t.name}</td>
                      <td className="px-5 py-3">
                        <input
                          type="number" step="0.1" value={t.targetFeeCr}
                          onChange={(e) => setTargets(targets.map((x, i) => i === idx ? { ...x, targetFeeCr: Number(e.target.value) } : x))}
                          className="w-28 rounded border border-slate-300 px-2.5 py-1.5 font-bold tabular-nums outline-none focus:border-indigo-600"
                        />
                      </td>
                      <td className="px-5 py-3">
                        <input
                          type="number" step="500" value={t.surplusGoal}
                          onChange={(e) => setTargets(targets.map((x, i) => i === idx ? { ...x, surplusGoal: Number(e.target.value) } : x))}
                          className="w-32 rounded border border-slate-300 px-2.5 py-1.5 font-bold tabular-nums outline-none focus:border-indigo-600"
                        />
                      </td>
                      <td className="px-5 py-3">
                        <input
                          type="number" step="10" value={t.seatTarget}
                          onChange={(e) => setTargets(targets.map((x, i) => i === idx ? { ...x, seatTarget: Number(e.target.value) } : x))}
                          className="w-28 rounded border border-slate-300 px-2.5 py-1.5 font-bold tabular-nums outline-none focus:border-indigo-600"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* 2. Capex Proposals & Log */}
            <div className="lg:col-span-6 space-y-4">
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-900">Capex Approval Queue</h2>
                  <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">{pendingCapex.length} pending</span>
                </div>
                <div className="space-y-2.5">
                  {(state.capexRequests || []).map((c) => (
                    <div key={c.id} className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-2 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-slate-900">{c.title}</p>
                          <p className="text-[11px] text-slate-500">{c.campus} · by {c.requestedBy} · {c.id}</p>
                        </div>
                        <span className="font-extrabold tabular-nums text-indigo-800">{formatCompactINR(c.amount)}</span>
                      </div>
                      <p className="text-slate-600">{c.rationale}</p>
                      {c.attachments && c.attachments.length > 0 && <AttachmentChips files={c.attachments} compact />}
                      {c.status === 'pending' ? (
                        <div className="flex gap-2">
                          <button onClick={() => onDecideCapex(c.id, 'approved')} className="flex-1 rounded-md bg-emerald-600 py-1.5 font-bold text-white hover:bg-emerald-700">Sanction Capex</button>
                          <button onClick={() => onDecideCapex(c.id, 'rejected')} className="flex-1 rounded-md border border-slate-300 bg-white py-1.5 font-semibold text-slate-700 hover:bg-slate-100">Hold / Reject</button>
                        </div>
                      ) : (
                        <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${c.status === 'approved' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>{c.status}</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <form onSubmit={handleSaveCapex} className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 text-xs">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5"><Plus className="h-4 w-4 text-indigo-700" /> Log New Capex Proposal</h3>
                <input required value={capexTitle} onChange={(e) => setCapexTitle(e.target.value)} placeholder="e.g. 2 Electric School Buses (Route R-05)" className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-indigo-600" />
                <div className="grid grid-cols-2 gap-2">
                  <select value={capexCampus} onChange={(e) => setCapexCampus(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2.5 py-2">
                    {masterList.map((c) => <option key={c.id}>{c.name}</option>)}
                    <option>All Campuses</option>
                  </select>
                  <input required type="number" min={1} value={capexAmt} onChange={(e) => setCapexAmt(e.target.value)} placeholder="Amount (₹)" className="rounded-lg border border-slate-300 px-3 py-2 tabular-nums outline-none focus:border-indigo-600" />
                </div>
                <textarea rows={2} value={capexRationale} onChange={(e) => setCapexRationale(e.target.value)} placeholder="ROI / payback rationale for Trust board..." className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-indigo-600" />
                <AttachmentPicker compact files={capexFiles} onChange={setCapexFiles} label="Attach vendor quote / DPR" sampleLabel="solar-vendor-quote.pdf" />
                <button type="submit" className="w-full rounded-lg bg-slate-900 py-2 font-bold text-white hover:bg-indigo-800">Add to Capex Register</button>
              </form>
            </div>

            {/* 3. Board Directive / Chairman Announcement */}
            <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-4 space-y-3 h-fit">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2"><Megaphone className="h-4 w-4 text-indigo-700" /> Issue Board / Chairman Directive</h2>
                <span className="text-[10px] font-semibold text-slate-400">Syncs to Diary &amp; WA Outbox</span>
              </div>
              <input value={dirTitle} onChange={(e) => setDirTitle(e.target.value)} placeholder="Directive title (e.g. AY 2027–28 Fee Structure Freeze)" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none focus:border-indigo-600" />
              <RichTextEditor
                value={dirBody}
                onChange={setDirBody}
                rows={5}
                placeholder={'## Trust Board Resolution\n- Key policy decision for **all campuses**\n1. Action owner and effective date'}
              />
              <AttachmentPicker files={dirFiles} onChange={setDirFiles} label="Attach signed resolution PDF" sampleLabel="board-resolution-2027.pdf" />
              <button
                onClick={() => {
                  if (!dirTitle.trim()) return
                  onPostDirective({ title: dirTitle.trim(), body: dirBody.trim(), attachments: dirFiles })
                  setDirTitle(''); setDirBody(''); setDirFiles([])
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-700 py-2.5 text-xs font-bold text-white hover:bg-indigo-800"
              >
                <Send className="h-3.5 w-3.5" /> Publish Directive to Leadership &amp; Parents
              </button>

              <div className="pt-2 border-t border-slate-100 space-y-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Recent Board Directives</p>
                {state.diary.filter((d) => d.subject === 'Board Directive').slice(0, 2).map((d) => (
                  <div key={d.id} className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs space-y-1">
                    <p className="font-bold text-slate-900">{d.title}</p>
                    {d.body && <FormattedText text={d.body} />}
                    {d.attachments && d.attachments.length > 0 && <AttachmentChips files={d.attachments} compact />}
                  </div>
                ))}
                {!state.diary.some((d) => d.subject === 'Board Directive') && (
                  <p className="text-[11px] text-slate-400">No board directives published in this session yet.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ROI & SAAS PLANS */}
      {activeTab === 'roi' && (
        <div className="space-y-5">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">Year-1 ROI Estimator &amp; SaaS Plans</h1>
            <p className="text-xs text-slate-500">Conservative Indian K-12 benchmark (1.5% leakage recovery, DSO float &amp; SMS → Push/WA cut)</p>
          </div>

          <div className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50/80 via-white to-emerald-50/60 p-6 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
              <label className="space-y-2">
                <span className="flex justify-between text-sm font-semibold text-slate-800"><span>Total Students Across Trust</span><strong className="tabular-nums text-indigo-800">{roiStudents.toLocaleString('en-IN')}</strong></span>
                <input type="range" min={300} max={5000} step={100} value={roiStudents} onChange={(e) => setRoiStudents(Number(e.target.value))} className="w-full accent-indigo-700" />
              </label>
              <label className="space-y-2">
                <span className="flex justify-between text-sm font-semibold text-slate-800"><span>Average Annual Fee / Student</span><strong className="tabular-nums text-indigo-800">{formatCompactINR(roiAvgFee)}</strong></span>
                <input type="range" min={20000} max={200000} step={5000} value={roiAvgFee} onChange={(e) => setRoiAvgFee(Number(e.target.value))} className="w-full accent-indigo-700" />
              </label>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-center">
              <div className="rounded-xl bg-white border border-slate-200 p-4"><p className="text-[11px] text-slate-500">Leakage + DSO + SMS Gain</p><p className="text-xl font-extrabold text-emerald-700 tabular-nums mt-1">{formatCompactINR(totalBenefit)}</p></div>
              <div className="rounded-xl bg-white border border-slate-200 p-4"><p className="text-[11px] text-slate-500">All-In Cost (₹320 + 18% GST + WA)</p><p className="text-xl font-extrabold text-slate-900 tabular-nums mt-1">{formatCompactINR(annualSaasCost)}</p><p className="text-[10px] text-slate-400">₹{Math.round(annualSaasCost / Math.max(1, roiStudents))}/st/yr cash</p></div>
              <div className="rounded-xl bg-white border border-slate-200 p-4"><p className="text-[11px] text-slate-500">Net Year-1 Surplus</p><p className="text-xl font-extrabold text-indigo-800 tabular-nums mt-1">{formatCompactINR(totalBenefit - annualSaasCost)}</p></div>
              <div className="rounded-xl bg-emerald-600 text-white p-4"><p className="text-[11px] text-emerald-100">ROI &amp; Payback</p><p className="text-xl font-extrabold tabular-nums mt-1">{roiMultiple}x · {paybackDays}d</p></div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            {[
              { name: 'Core', price: '₹200', sub: 'per student / yr', desc: '500–1,000 student single branch', items: ['Fee Engine + UPI + Receipts', '10-Sec Offline Attendance', 'Parent & Teacher App', 'Digital Diary & Basic Exams'], hl: false },
              { name: 'Growth (Hero)', price: '₹320', sub: 'per student / yr', desc: '800–2,500 aspirational K-12', items: ['Everything in Core +', 'Admissions CRM & 48-Hr Studio', 'Balanced Tally Prime XML Sync', 'NEP 2020 HPC, Payroll & UDISE+'], hl: true },
              { name: 'Enterprise', price: '₹450', sub: 'volume down to ₹360', desc: 'Multi-branch trusts & IB groups', items: ['Everything in Growth +', 'Multi-Branch P&L & Forecasting', 'SAML/SSO & Silo DB Option', 'AI Timetable, Copilot & EMI API'], hl: false },
            ].map((t) => (
              <div key={t.name} className={`rounded-2xl border p-5 space-y-3 ${t.hl ? 'border-indigo-700 bg-indigo-50/40 ring-1 ring-indigo-700' : 'border-slate-200 bg-white'}`}>
                <div><p className="font-bold text-slate-900 text-sm">{t.name}</p><p className="text-3xl font-extrabold tabular-nums text-indigo-800 mt-1">{t.price}</p><p className="text-[11px] text-slate-500">{t.sub} · {t.desc}</p></div>
                <ul className="space-y-1.5 text-slate-700">{t.items.map((x) => <li key={x} className="flex items-start gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" /> {x}</li>)}</ul>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Aging Bucket Modal */}
      {drillBucket && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" onClick={() => setDrillBucket(null)}>
          <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-3.5 bg-slate-50 border-b border-slate-200">
              <div><h3 className="text-sm font-bold text-slate-900">Overdue Families ({drillBucket.label})</h3><p className="text-[11px] text-slate-500">Showing {drillStudents.length} of {drillBucket.count} families loaded in interactive sandbox</p></div>
              <button aria-label="Close overdue families" onClick={() => setDrillBucket(null)}><X className="h-4 w-4 text-slate-400" /></button>
            </div>
            <div className="p-4 space-y-2 max-h-[60vh] overflow-y-auto">
              {drillStudents.length === 0 ? <p className="text-xs text-slate-500 py-6 text-center">All sandbox families in this bucket are paid!</p> : drillStudents.map((s) => (
                <div key={s.id} className="flex items-center justify-between rounded-lg border border-slate-200 p-3 text-xs">
                  <div>
                    <button onClick={() => { setDrillBucket(null); onOpenStudent360(s) }} className="font-bold text-indigo-800 hover:underline">{s.name} ({s.grade}{s.sec})</button>
                    <p className="text-[11px] text-slate-500">{s.guardian} · {s.phone} · {s.daysOverdue}d overdue</p>
                  </div>
                  <span className="tabular-nums font-bold text-rose-700">{formatINR(s.pending)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {rejectTarget && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" onClick={() => setRejectTarget(null)}>
          <div className="w-full max-w-md rounded-xl bg-white border border-slate-200 p-5 space-y-3 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-sm font-bold">Reject Waiver ({rejectTarget.studentName})</h3>
            <textarea rows={2} value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} placeholder="Detailed reason visible to clerk (e.g. policy requires principal attestation)" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none focus:border-indigo-600" />
            <AttachmentPicker compact files={rejectFiles} onChange={setRejectFiles} label="Attach policy memo / note" />
            <div className="flex justify-end gap-2"><button onClick={() => setRejectTarget(null)} className="rounded border border-slate-300 px-3 py-1.5 text-xs">Cancel</button><button disabled={!rejectReason.trim()} onClick={() => { onRejectWaiver(rejectTarget.id, rejectReason.trim(), rejectFiles); setRejectFiles([]); setRejectTarget(null) }} className="rounded bg-rose-700 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-40">Confirm Reject</button></div>
          </div>
        </div>
      )}

      {showDigest && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]" onClick={() => setShowDigest(false)}>
          <div className="w-full max-w-sm rounded-2xl overflow-hidden bg-[#ECE5DD] shadow-2xl border border-slate-300" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between bg-[#075E54] px-4 py-3 text-white"><div><p className="text-sm font-semibold">{state.brand?.schoolName || 'QuantumLeap'} Bot</p><p className="text-[10px] opacity-80">Daily Digest · 7:00 PM IST</p></div><button aria-label="Close digest" onClick={() => setShowDigest(false)} className="rounded p-1 hover:bg-white/10"><X className="h-4 w-4" /></button></div>
            <div className="p-4">
              <div className="rounded-xl bg-white p-3.5 shadow-sm text-xs text-slate-800 space-y-2 leading-relaxed">
                <p className="font-bold text-slate-900">📊 Daily Trust Pulse — {state.workingDate}</p>
                <p>💰 <strong>Collected YTD:</strong> {formatCompactINR(liveCollected)} / {formatCompactINR(campus.target)}</p>
                <p>👩‍🏫 <strong>Attendance ({campus.short}):</strong> {campus.attendancePct}% (Sandbox classes: 7A, 3B)</p>
                <p>📝 <strong>Waivers Pending:</strong> {pendingWaivers.length} · Capex: {pendingCapex.length}</p>
                <p>🎯 <strong>Open Pipeline:</strong> {Math.max(0, campus.openLeads + openLeadsDelta)} enquiries</p>
                <button onClick={() => { setShowDigest(false); onNotify('Digest preview sent to Trustee WA Outbox!') }} className="w-full rounded-lg bg-indigo-50 py-1.5 font-semibold text-indigo-700 hover:bg-indigo-100">Queue Test Copy in WA Outbox</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function KpiCard({ title, value, sub, tone }) {
  const accent = { emerald: 'border-l-emerald-600', amber: 'border-l-amber-500', indigo: 'border-l-indigo-600', slate: 'border-l-slate-400' }[tone]
  return (
    <div className={`rounded-xl border border-slate-200 border-l-4 ${accent} bg-white p-4`}>
      <p className="text-[11px] font-medium text-slate-500">{title}</p>
      <p className="mt-1 text-2xl font-bold tracking-tight tabular-nums text-slate-900">{value}</p>
      <p className="mt-0.5 text-[11px] text-slate-500">{sub}</p>
    </div>
  )
}
