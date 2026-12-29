import React, { useState, useEffect, useCallback } from 'react'
import { CheckCircle2, ShieldAlert, TrendingUp, Send, AlertTriangle, Landmark, Download } from 'lucide-react'
import { attendanceApi } from '../api/client'
import { phase3Api } from '../api/phase3Api'
import { useMutationAction } from '../hooks/useMutationAction'
import { fmtINR, formatPrivacyCode, cleanDisplayName, formatDateTimeWithTz } from '../utils/formatters'
import { downloadBlob } from '../utils/download'

export function LiveTrustCommandTab({ viewMode = 'overview', can, campusId, notify, fail }) {
  const [cc, setCc] = useState(null)
  const [capex, setCapex] = useState({ title: '', category: 'INFRASTRUCTURE', amountRupees: 50000, justification: '' })
  const [rejectModal, setRejectModal] = useState(null)
  const [rejectReason, setRejectReason] = useState('')
  const [recipient, setRecipient] = useState('+919800099999')
  const [consent, setConsent] = useState(false)
  const { run: runMut, isBusy } = useMutationAction()

  const load = useCallback(async () => {
    try { setCc(await phase3Api.getCommandCenter()) } catch (e) { fail(e) }
  }, [fail])

  useEffect(() => { load() }, [])

  const isGov = viewMode === 'governance'
  const buckets = cc?.agingBuckets || []
  const totalPend = Number(cc?.totalPendingFeesPaise || 0)

  return (
    <div className="space-y-4 text-xs">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
          <Landmark className="h-5 w-5 text-indigo-700" />
          {isGov ? 'Board Governance & Capex Approvals' : 'Multi-Campus Trust Command Center'}
        </h1>
        <p className="text-xs text-slate-500">
          {isGov
            ? 'Two-approver Capex Segregation of Duties, statutory compliance checklist & daily 7 PM leadership digest'
            : 'Consolidated branch cashflow, allocated payroll/PO commitments, seat utilization & live receivables aging'}
        </p>
      </div>
      {cc && (
        <>
          {!isGov && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="rounded-xl border bg-white p-3.5"><p className="text-slate-500">Campuses</p><p className="text-xl font-bold">{cc.campusCount}</p></div>
                <div className="rounded-xl border bg-white p-3.5"><p className="text-slate-500">Cash Collected</p><p className="text-xl font-bold text-emerald-700">{fmtINR(cc.totalCashCollectedPaise ?? cc.totalIncomePaise)}</p><p className="text-[10px] text-slate-400">Fee Waivers: {fmtINR(Math.max(0, Number(cc.totalExpensePaise || 0) - Number(cc.voucherExpensePaise || 0)))}</p></div>
                <div className="rounded-xl border bg-white p-3.5"><p className="text-slate-500">Net Operating Surplus</p><p className={`text-xl font-bold ${(cc.netSurplusPaise || 0) < 0 ? 'text-rose-700' : 'text-slate-900'}`}>{fmtINR(cc.netSurplusPaise)}</p><p className="text-[10px] text-slate-400">After payroll, POs &amp; vouchers</p></div>
                <div className="rounded-xl border bg-white p-3.5"><p className="text-slate-500">Fee Receivables</p><p className="text-xl font-bold text-indigo-700">{fmtINR(cc.totalPendingFeesPaise)}</p></div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 flex flex-wrap gap-4 text-[11px]">
                <span><strong>Monthly Gross Payroll:</strong> {fmtINR(cc.monthlyGrossPayrollPaise ?? 0)}</span>
                <span><strong>Committed POs:</strong> {fmtINR(cc.committedPoPaise ?? 0)}</span>
                <span><strong>Approved Vouchers:</strong> {fmtINR(cc.voucherExpensePaise ?? 0)}</span>
                <span><strong>Fee Waivers:</strong> {fmtINR(Math.max(0, Number(cc.totalExpensePaise || 0) - Number(cc.voucherExpensePaise || 0)))}</span>
                <span><strong>Approved Capex:</strong> {fmtINR(cc.approvedCapexPaise ?? 0)}</span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="rounded-xl border bg-white p-4 space-y-2">
                  <h2 className="text-sm font-bold flex items-center gap-1.5"><TrendingUp className="h-4 w-4 text-indigo-700" /> Branch P&amp;L &amp; Seat Utilization</h2>
                  {cc.branches.map((b) => {
                    const seatCap = Math.max(1, Number(b.seatCap || 100))
                    const capPct = Math.min(100, Math.round(((b.studentCount || 0) / seatCap) * 100))
                    return (
                      <div key={b.campusId} className="border-b py-2 space-y-1">
                        <div className="flex flex-wrap justify-between gap-1">
                          <div><strong>{b.name}</strong> ({b.board}) · {b.studentCount}/{seatCap} seats ({capPct}%)</div>
                          <span>Surplus <strong className={(b.netSurplusPaise || 0) < 0 ? 'text-rose-700' : 'text-emerald-700'}>{fmtINR(b.netSurplusPaise)}</strong> · Due {fmtINR(b.pendingFeesPaise)}</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden"><div className="h-full rounded-full bg-indigo-600" style={{ width: `${capPct}%` }} /></div>
                      </div>
                    )
                  })}
                  <p className="text-[10px] text-slate-400">Branch P&amp;L includes allocated monthly gross payroll, campus POs, and approved expenses.</p>
                </div>
                <div className="rounded-xl border bg-white p-4 space-y-2">
                  <h2 className="text-sm font-bold">90-Day Cashflow Forecast &amp; Receivables Aging</h2>
                  {cc.forecast90Days.map((f) => (
                    <div key={f.horizonDays} className="border-b py-1.5 flex justify-between">
                      <strong>Next {f.horizonDays}d</strong>
                      <span>In {fmtINR(f.projectedInflowPaise)} · Out {fmtINR(f.projectedOutflowPaise)} · Net <strong className={f.projectedNetPaise >= 0 ? 'text-emerald-700' : 'text-rose-700'}>{fmtINR(f.projectedNetPaise)}</strong></span>
                    </div>
                  ))}
                  <div className="pt-2 space-y-1">
                    <p className="text-[10px] font-bold uppercase text-slate-500">Live Receivables Aging (Total {fmtINR(cc.totalPendingFeesPaise)})</p>
                    {(buckets.length > 0 ? buckets : [{ label: '0–30 days', amountPaise: 0, pct: 0 }, { label: '31–60 days', amountPaise: 0, pct: 0 }, { label: '60+ days', amountPaise: 0, pct: 0 }]).map((bk, idx) => {
                      const barPct = bk.pct != null ? Number(bk.pct) : (totalPend > 0 ? Math.round((Number(bk.amountPaise || 0) * 100) / totalPend) : 0)
                      return (
                        <div key={bk.label} className="flex items-center gap-2 text-[11px]">
                          <span className="w-16 text-slate-600">{bk.label}</span>
                          <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden"><div className={`h-full ${idx === 0 ? 'bg-emerald-500' : idx === 1 ? 'bg-amber-500' : 'bg-rose-500'}`} style={{ width: `${Math.min(100, Math.max(0, barPct))}%` }} /></div>
                          <span className="w-24 text-right tabular-nums font-semibold">{fmtINR(bk.amountPaise)}</span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            </>
          )}

          {isGov && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="rounded-xl border border-l-4 border-l-amber-500 bg-white p-4 space-y-1">
                <p className="text-[10px] font-bold uppercase text-slate-500">Open Capex Awaiting Sign-off</p>
                <p className="text-2xl font-extrabold tabular-nums text-amber-700">{(cc.capexRequests || []).filter((c) => c.status === 'PENDING' || c.status === 'FIRST_APPROVED').length}</p>
                <p className="text-[11px] text-slate-500">Strict 2-approver Maker-Checker rule enforced</p>
              </div>
              <div className="rounded-xl border border-l-4 border-l-emerald-600 bg-white p-4 space-y-1">
                <p className="text-[10px] font-bold uppercase text-slate-500">Approved Capex Budget</p>
                <p className="text-2xl font-extrabold tabular-nums text-emerald-700">{fmtINR(cc.approvedCapexPaise ?? 0)}</p>
                <p className="text-[11px] text-slate-500">Committed across {cc.campusCount} campuses</p>
              </div>
              <div className="rounded-xl border border-l-4 border-l-indigo-600 bg-white p-4 space-y-1">
                <p className="text-[10px] font-bold uppercase text-slate-500">Board Governance Checklist</p>
                <ul className="text-[11px] text-slate-700 space-y-0.5 list-disc list-inside">
                  <li>CBSE / ICSE / IB affiliation docs active</li>
                  <li>DPDP Act 2023 DPO &amp; Breach Runbook ready</li>
                  <li>Double-entry ledger verified daily</li>
                </ul>
              </div>
            </div>
          )}

          {isGov && (
          <>
          <div className="rounded-xl border bg-white p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold">7 PM Daily Trustee WhatsApp Digest</h2>
              <div className="flex flex-wrap items-center gap-2">
                <input value={recipient} onChange={(e) => setRecipient(e.target.value)} className="w-36 rounded border px-2 py-1" />
                <label className="inline-flex items-center gap-1"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /> Opt-in granted</label>
                <button disabled={isBusy('digest')} onClick={() => runMut('digest', async () => { try { const r = await phase3Api.trigger7pmDigest(null, recipient, consent); notify(r.duplicate ? 'Digest already queued today.' : `Digest ${r.outboxStatus}!`); load() } catch (e) { fail(e) } })} className="rounded bg-indigo-700 text-white px-3 py-1 font-bold inline-flex items-center gap-1 disabled:opacity-50"><Send className="h-3 w-3" /> {isBusy('digest') ? 'Queuing…' : 'Queue Digest'}</button>
              </div>
            </div>
            {(cc.recentDigests || []).map((d) => <div key={d.id} className="border-b py-1 flex justify-between"><span><strong>{d.digestDate}</strong> · {d.recipient}</span><span>Collected {fmtINR(d.collectedTodayPaise)} · Open Capex {d.openCapexCount}</span></div>)}
          </div>

          <div className="rounded-xl border bg-white p-4 space-y-2.5">
            <h2 className="text-sm font-bold">2-Approver Capex Requests (Segregation of Duties)</h2>
            {can('CAPEX_REQUEST') && (
              <div className="flex flex-wrap gap-1.5">
                <input value={capex.title} onChange={(e) => setCapex({ ...capex, title: e.target.value })} placeholder="Capex title" className="rounded border px-2 py-1 flex-1 min-w-[140px]" />
                <label className="inline-flex items-center gap-1 rounded border px-2 py-1 bg-white">
                  <span className="text-slate-500">₹</span>
                  <input type="number" min="1" value={capex.amountRupees} onChange={(e) => setCapex({ ...capex, amountRupees: Number(e.target.value) })} className="w-24 outline-none tabular-nums" placeholder="Amount (₹)" />
                </label>
                <input value={capex.justification} onChange={(e) => setCapex({ ...capex, justification: e.target.value })} placeholder="Justification" className="rounded border px-2 py-1 flex-1 min-w-[140px]" />
                <button disabled={isBusy('capex-create')} onClick={() => runMut('capex-create', async () => { try { await phase3Api.createCapex({ title: capex.title, category: capex.category, amountPaise: Math.round(Number(capex.amountRupees || 0) * 100), justification: capex.justification, campusId }); notify('Capex submitted!'); setCapex({ ...capex, title: '', justification: '' }); load() } catch (e) { fail(e) } })} className="rounded bg-slate-900 text-white px-3 py-1 font-bold disabled:opacity-50">{isBusy('capex-create') ? 'Submitting…' : 'Request'}</button>
              </div>
            )}
            {(cc.capexRequests || []).map((cr) => (
              <div key={cr.id} className="border-b py-2 flex flex-wrap justify-between items-center gap-2">
                <div className="space-y-0.5">
                  <p><strong>{cr.requestCode}</strong> · {cr.title} ({cr.campusCode}) · {fmtINR(cr.amountPaise)} · <strong className={cr.status === 'APPROVED' ? 'text-emerald-700' : cr.status === 'REJECTED' ? 'text-rose-700' : 'text-amber-700'}>{cr.status.replace('_', ' ')}</strong></p>
                  <p className="text-[10px] text-slate-500">
                    {cr.requesterName ? `Requested by ${cr.requesterName}` : 'Requested by Staff'}
                    {cr.approver1Name ? ` · 1st: ${cr.approver1Name}` : ''}
                    {cr.approver2Name ? ` · 2nd: ${cr.approver2Name}` : ''}
                    {cr.justification ? ` · “${cr.justification}”` : ''}
                  </p>
                </div>
                {can('CAPEX_APPROVE') && (cr.status === 'PENDING' || cr.status === 'FIRST_APPROVED') && (
                  <div className="flex gap-1.5">
                    <button disabled={isBusy(`capex-approve-${cr.id}`)} onClick={() => runMut(`capex-approve-${cr.id}`, async () => { try { const r = await phase3Api.approveCapex(cr.id); notify(`Capex → ${r.status}`); load() } catch (e) { fail(e) } })} className="rounded bg-emerald-700 text-white px-2.5 py-1 font-bold inline-flex items-center gap-1 disabled:opacity-50"><CheckCircle2 className="h-3 w-3" /> {isBusy(`capex-approve-${cr.id}`) ? '…' : 'Approve'}</button>
                    <button type="button" onClick={() => { setRejectModal(cr); setRejectReason('') }} className="rounded border border-rose-300 text-rose-700 px-2.5 py-1 font-bold hover:bg-rose-50">Reject</button>
                  </div>
                )}
              </div>
            ))}
          </div>
          </>
          )}

          {rejectModal && (
            <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4" onClick={() => setRejectModal(null)}>
              <div className="w-full max-w-sm rounded-xl bg-white border p-5 space-y-3 shadow-2xl" onClick={(e) => e.stopPropagation()}>
                <h3 className="text-sm font-bold text-slate-900">Reject Capex: {rejectModal.requestCode}</h3>
                <input value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} placeholder="Rejection reason (recorded in audit log)" className="w-full rounded border px-3 py-2" />
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setRejectModal(null)} className="rounded border px-3 py-1.5">Cancel</button>
                  <button type="button" onClick={async () => { try { await phase3Api.rejectCapex(rejectModal.id, rejectReason); notify(`Rejected ${rejectModal.requestCode}`); setRejectModal(null); load() } catch (e) { fail(e) } }} className="rounded bg-rose-700 text-white px-3 py-1.5 font-bold">Confirm Reject</button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}

export function LiveDpdpTab({ can, notify, fail }) {
  const [data, setData] = useState({ dpoConfig: null, dsarRequests: [], breachIncidents: [] })
  const [dpo, setDpo] = useState({ dpoName: '', dpoEmail: '', dpoPhone: '', noticeVersion: 'v1.0', noticeUrl: '' })
  const [dsar, setDsar] = useState({ requestType: 'ACCESS_SUMMARY', description: '' })
  const [breach, setBreach] = useState({ severity: 'HIGH', summary: '', affectedRecordsEst: 0, runbookNotes: '' })
  const [students, setStudents] = useState([])
  const [exportStudentId, setExportStudentId] = useState('')
  const [exportSummary, setExportSummary] = useState(null)

  const load = useCallback(async () => {
    try {
      const ov = await phase3Api.getDpdpOverview()
      setData(ov)
      if (ov.dpoConfig) setDpo({ ...ov.dpoConfig, dpoName: cleanDisplayName(ov.dpoConfig.dpoName) })
      const list = (can('DPDP_ADMIN') || can('ATTENDANCE_READ') || can('TRUST_COMMAND'))
        ? await attendanceApi.listStudentsMini().catch(() => [])
        : await attendanceApi.myChildren().catch(() => [])
      setStudents(list || [])
      if (!exportStudentId && list?.[0]?.id) setExportStudentId(list[0].id)
    } catch (e) { fail(e) }
  }, [fail, can, exportStudentId])

  useEffect(() => { load() }, [])

  const handleExportSummary = async () => {
    if (!exportStudentId) return
    try {
      const summary = await phase3Api.getStudentDataSummary(exportStudentId)
      setExportSummary(summary)
      const blob = new Blob([JSON.stringify(summary, null, 2)], { type: 'application/json' })
      downloadBlob(blob, `dpdp-data-summary-${summary.admissionNo || 'student'}.json`)
      notify(`Exported DPDP Sec. 11 data summary for ${summary.fullName || 'student'}!`)
    } catch (e) { fail(e) }
  }

  return (
    <div className="space-y-4 text-xs">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2"><ShieldAlert className="h-5 w-5 text-indigo-700" /> DPDP Privacy &amp; Rights</h1>
        <p className="text-xs text-slate-500">DPDP Act 2023 · DPO registry, Sec. 11/12 data requests &amp; grievances{can('DPDP_ADMIN') ? ', 72-hr breach SLA' : ''}</p>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border bg-white p-4 space-y-2.5">
          <h2 className="text-sm font-bold flex items-center gap-1.5"><ShieldAlert className="h-4 w-4 text-indigo-700" /> DPO Registry (DPDP Sec. 10/13)</h2>
          {can('DPDP_ADMIN') ? (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-1.5">
                <input value={dpo.dpoName || ''} onChange={(e) => setDpo({ ...dpo, dpoName: e.target.value })} placeholder="DPO Name" className="rounded border px-2 py-1 flex-1" />
                <input value={dpo.dpoEmail || ''} onChange={(e) => setDpo({ ...dpo, dpoEmail: e.target.value })} placeholder="dpo@school.in" className="rounded border px-2 py-1 flex-1" />
                <input value={dpo.noticeVersion || 'v1.0'} onChange={(e) => setDpo({ ...dpo, noticeVersion: e.target.value })} placeholder="v1.0" className="w-20 rounded border px-2 py-1" />
              </div>
              <button onClick={async () => { try { await phase3Api.upsertDpo(dpo); notify('DPO config saved!'); load() } catch (e) { fail(e) } }} className="rounded bg-indigo-700 text-white px-3 py-1 font-bold">Save DPO</button>
            </div>
          ) : data.dpoConfig ? (
            <p><strong>{cleanDisplayName(data.dpoConfig.dpoName)}</strong> · {data.dpoConfig.dpoEmail} (Notice {data.dpoConfig.noticeVersion})</p>
          ) : <p className="text-slate-500">DPO details not configured yet.</p>}
        </div>

        <div className="rounded-xl border bg-white p-4 space-y-2.5">
          <h2 className="text-sm font-bold">Submit DPDP Sec. 11/12 Data Request / Grievance</h2>
          <div className="flex flex-wrap gap-1.5">
            <select value={dsar.requestType} onChange={(e) => setDsar({ ...dsar, requestType: e.target.value })} className="rounded border px-2 py-1">
              <option value="ACCESS_SUMMARY">Access My Data Summary</option>
              <option value="CORRECTION">Correct Student Record</option>
              <option value="ERASURE">Request Data Erasure</option>
              <option value="GRIEVANCE">Raise Privacy Grievance</option>
            </select>
            <input value={dsar.description} onChange={(e) => setDsar({ ...dsar, description: e.target.value })} placeholder="Request details..." className="rounded border px-2 py-1 flex-1 min-w-[140px]" />
            <button onClick={async () => { try { await phase3Api.submitDsar(dsar); notify('Data request submitted!'); setDsar({ ...dsar, description: '' }); load() } catch (e) { fail(e) } }} className="rounded bg-slate-900 text-white px-3 py-1 font-bold">Submit</button>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 space-y-2.5">
        <h3 className="font-bold text-slate-900 flex items-center gap-1.5"><Download className="h-4 w-4 text-indigo-700" /> Export Student Data Summary (DPDP Sec. 11)</h3>
        <div className="flex flex-wrap items-center gap-2">
          <select value={exportStudentId} onChange={(e) => setExportStudentId(e.target.value)} className="rounded border bg-white px-2.5 py-1.5 flex-1 min-w-[180px]">
            {students.length === 0 ? (
              <option value="">Loading students…</option>
            ) : (
              students.map((s) => <option key={s.id} value={s.id}>{s.fullName} ({s.admissionNo})</option>)
            )}
          </select>
          <button disabled={!exportStudentId} onClick={handleExportSummary} className="rounded bg-indigo-700 text-white px-3 py-1.5 font-bold inline-flex items-center gap-1 disabled:bg-slate-300"><Download className="h-3.5 w-3.5" /> Download My Data</button>
        </div>
        {exportSummary && (
          <p className="text-[11px] text-indigo-900">Loaded summary for <strong>{exportSummary.fullName}</strong> ({exportSummary.admissionNo}) — JSON downloaded.</p>
        )}
      </div>

      <div className="rounded-xl border bg-white p-4 space-y-2">
        <h3 className="font-bold">Data Rights &amp; Grievance Queue ({data.dsarRequests?.length || 0})</h3>
        {(data.dsarRequests || []).length === 0 && <p className="text-slate-400">No DPDP requests submitted yet.</p>}
        {(data.dsarRequests || []).map((r) => (
          <div key={r.id} className="border-b py-1.5 flex flex-wrap justify-between items-center gap-2">
            <div><strong>{formatPrivacyCode(r.requestCode)}</strong> · {String(r.requestType || '').replace('_', ' ')} · <span className="font-semibold">{String(r.status || '').replace('_', ' ')}</span><p className="text-[11px] text-slate-600">{r.description}</p></div>
            {can('DPDP_ADMIN') && r.status === 'OPEN' && (
              <button onClick={async () => { try { await phase3Api.resolveDsar(r.id, 'COMPLETED', ''); notify('Request marked completed!'); load() } catch (e) { fail(e) } }} className="rounded bg-emerald-700 text-white px-2.5 py-1 font-bold">Complete</button>
            )}
          </div>
        ))}
      </div>

      {can('DPDP_ADMIN') && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 space-y-2.5">
          <h3 className="font-bold flex items-center gap-1.5"><AlertTriangle className="h-4 w-4 text-amber-700" /> 72-Hour Breach Incident Runbook ({data.breachIncidents?.length || 0})</h3>
          <div className="flex flex-wrap gap-1.5">
            <select value={breach.severity} onChange={(e) => setBreach({ ...breach, severity: e.target.value })} className="rounded border bg-white px-2 py-1"><option>LOW</option><option>MEDIUM</option><option>HIGH</option><option>CRITICAL</option></select>
            <input value={breach.summary} onChange={(e) => setBreach({ ...breach, summary: e.target.value })} placeholder="Incident summary" className="rounded border bg-white px-2 py-1 flex-1 min-w-[160px]" />
            <button onClick={async () => { try { await phase3Api.reportBreach(breach); notify('Breach logged — 72-hr Board SLA started!'); setBreach({ ...breach, summary: '' }); load() } catch (e) { fail(e) } }} className="rounded bg-rose-700 text-white px-3 py-1 font-bold">Log Incident</button>
          </div>
          {(data.breachIncidents || []).map((b) => <div key={b.id} className="border-b py-1 flex justify-between"><span><strong>{b.incidentCode} [{b.severity}]</strong> · {b.summary}</span><span>{b.status} · SLA {formatDateTimeWithTz(b.boardSlaDueAt)}</span></div>)}
        </div>
      )}
    </div>
  )
}
