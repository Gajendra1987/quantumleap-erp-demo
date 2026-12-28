import React, { useState, useEffect, useCallback } from 'react'
import { CheckCircle2, ShieldAlert, TrendingUp, Send, AlertTriangle } from 'lucide-react'
import { phase3Api } from '../api/phase3Api'

const fmtINR = (paise) => `₹${(Number(paise || 0) / 100).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`

export function LiveTrustCommandTab({ can, campusId, notify, fail }) {
  const [cc, setCc] = useState(null)
  const [capex, setCapex] = useState({ title: '', category: 'INFRASTRUCTURE', amountPaise: 5000000, justification: '' })
  const [recipient, setRecipient] = useState('+919800099999')
  const [consent, setConsent] = useState(false)

  const load = useCallback(async () => {
    try { setCc(await phase3Api.getCommandCenter()) } catch (e) { fail(e) }
  }, [fail])

  useEffect(() => { load() }, [])

  return (
    <div className="space-y-4 text-xs">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2"><ShieldAlert className="h-5 w-5 text-indigo-700" /> DPDP Privacy &amp; Rights</h1>
        <p className="text-xs text-slate-500">DPDP Act 2023 · DPO registry, Sec. 11/12 DSAR &amp; grievance tracking{can('DPDP_ADMIN') ? ', 72-hr breach SLA' : ''}</p>
      </div>
      {cc && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-xl border bg-white p-3.5"><p className="text-slate-500">Campuses</p><p className="text-xl font-bold">{cc.campusCount}</p></div>
            <div className="rounded-xl border bg-white p-3.5"><p className="text-slate-500">Total Income</p><p className="text-xl font-bold text-emerald-700">{fmtINR(cc.totalIncomePaise)}</p></div>
            <div className="rounded-xl border bg-white p-3.5"><p className="text-slate-500">Net Surplus</p><p className="text-xl font-bold">{fmtINR(cc.netSurplusPaise)}</p></div>
            <div className="rounded-xl border bg-white p-3.5"><p className="text-slate-500">Fee Receivables</p><p className="text-xl font-bold text-indigo-700">{fmtINR(cc.totalPendingFeesPaise)}</p></div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-xl border bg-white p-4 space-y-2">
              <h2 className="text-sm font-bold flex items-center gap-1.5"><TrendingUp className="h-4 w-4 text-indigo-700" /> Branch P&amp;L</h2>
              {cc.branches.map((b) => (
                <div key={b.campusId} className="border-b py-1.5 flex justify-between">
                  <div><strong>{b.name}</strong> ({b.board}) · {b.studentCount} students</div>
                  <span>Surplus <strong>{fmtINR(b.netSurplusPaise)}</strong> · Due {fmtINR(b.pendingFeesPaise)}</span>
                </div>
              ))}
            </div>
            <div className="rounded-xl border bg-white p-4 space-y-2">
              <h2 className="text-sm font-bold">90-Day Cashflow Forecast</h2>
              {cc.forecast90Days.map((f) => (
                <div key={f.horizonDays} className="border-b py-1.5 flex justify-between">
                  <strong>Next {f.horizonDays}d</strong>
                  <span>In {fmtINR(f.projectedInflowPaise)} · Out {fmtINR(f.projectedOutflowPaise)} · Net <strong className={f.projectedNetPaise >= 0 ? 'text-emerald-700' : 'text-rose-700'}>{fmtINR(f.projectedNetPaise)}</strong></span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border bg-white p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold">7 PM Daily Trustee WA Digest (Idempotent)</h2>
              <div className="flex flex-wrap items-center gap-2">
                <input value={recipient} onChange={(e) => setRecipient(e.target.value)} className="w-36 rounded border px-2 py-1" />
                <label className="inline-flex items-center gap-1"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /> Opt-in granted</label>
                <button onClick={async () => { try { const r = await phase3Api.trigger7pmDigest(null, recipient, consent); notify(r.duplicate ? 'Digest already queued today.' : `Digest ${r.outboxStatus}!`); load() } catch (e) { fail(e) } }} className="rounded bg-indigo-700 text-white px-3 py-1 font-bold inline-flex items-center gap-1"><Send className="h-3 w-3" /> Queue Digest</button>
              </div>
            </div>
            {(cc.recentDigests || []).map((d) => <div key={d.id} className="border-b py-1 flex justify-between"><span><strong>{d.digestDate}</strong> · {d.recipient}</span><span>Collected {fmtINR(d.collectedTodayPaise)} · Open Capex {d.openCapexCount}</span></div>)}
          </div>

          <div className="rounded-xl border bg-white p-4 space-y-2.5">
            <h2 className="text-sm font-bold">2-Approver Capex Requests (Strict SoD)</h2>
            {can('CAPEX_REQUEST') && (
              <div className="flex flex-wrap gap-1.5">
                <input value={capex.title} onChange={(e) => setCapex({ ...capex, title: e.target.value })} placeholder="Capex title" className="rounded border px-2 py-1 flex-1 min-w-[140px]" />
                <input type="number" value={capex.amountPaise} onChange={(e) => setCapex({ ...capex, amountPaise: Number(e.target.value) })} className="w-28 rounded border px-2 py-1" placeholder="Paise" />
                <input value={capex.justification} onChange={(e) => setCapex({ ...capex, justification: e.target.value })} placeholder="Justification" className="rounded border px-2 py-1 flex-1 min-w-[140px]" />
                <button onClick={async () => { try { await phase3Api.createCapex({ ...capex, campusId }); notify('Capex submitted!'); setCapex({ ...capex, title: '', justification: '' }); load() } catch (e) { fail(e) } }} className="rounded bg-slate-900 text-white px-3 py-1 font-bold">Request</button>
              </div>
            )}
            {(cc.capexRequests || []).map((cr) => (
              <div key={cr.id} className="border-b py-1.5 flex justify-between items-center gap-2">
                <span><strong>{cr.requestCode}</strong> · {cr.title} ({cr.campusCode}) · {fmtINR(cr.amountPaise)} · <strong>{cr.status}</strong></span>
                {can('CAPEX_APPROVE') && (cr.status === 'PENDING' || cr.status === 'FIRST_APPROVED') && (
                  <button onClick={async () => { try { const r = await phase3Api.approveCapex(cr.id); notify(`Capex → ${r.status}`); load() } catch (e) { fail(e) } }} className="rounded bg-emerald-700 text-white px-2.5 py-1 font-bold inline-flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> Approve</button>
                )}
              </div>
            ))}
          </div>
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

  const load = useCallback(async () => {
    try {
      const ov = await phase3Api.getDpdpOverview()
      setData(ov)
      if (ov.dpoConfig) setDpo(ov.dpoConfig)
    } catch (e) { fail(e) }
  }, [fail])

  useEffect(() => { load() }, [])

  return (
    <div className="space-y-4 text-xs">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2"><ShieldAlert className="h-5 w-5 text-indigo-700" /> DPDP Privacy &amp; Rights</h1>
        <p className="text-xs text-slate-500">DPDP Act 2023 · DPO registry, Sec. 11/12 DSAR &amp; grievance tracking{can('DPDP_ADMIN') ? ', 72-hr breach SLA' : ''}</p>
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
            <p><strong>{data.dpoConfig.dpoName}</strong> · {data.dpoConfig.dpoEmail} (Notice {data.dpoConfig.noticeVersion})</p>
          ) : <p className="text-slate-500">DPO details not configured yet.</p>}
        </div>

        <div className="rounded-xl border bg-white p-4 space-y-2.5">
          <h2 className="text-sm font-bold">Submit DPDP Sec. 11/12 DSAR / Grievance</h2>
          <div className="flex flex-wrap gap-1.5">
            <select value={dsar.requestType} onChange={(e) => setDsar({ ...dsar, requestType: e.target.value })} className="rounded border px-2 py-1">
              <option>ACCESS_SUMMARY</option><option>CORRECTION</option><option>ERASURE</option><option>GRIEVANCE</option>
            </select>
            <input value={dsar.description} onChange={(e) => setDsar({ ...dsar, description: e.target.value })} placeholder="Request details..." className="rounded border px-2 py-1 flex-1 min-w-[140px]" />
            <button onClick={async () => { try { await phase3Api.submitDsar(dsar); notify('DSAR request submitted!'); setDsar({ ...dsar, description: '' }); load() } catch (e) { fail(e) } }} className="rounded bg-slate-900 text-white px-3 py-1 font-bold">Submit</button>
          </div>
        </div>
      </div>

      <div className="rounded-xl border bg-white p-4 space-y-2">
        <h3 className="font-bold">DSAR &amp; Grievance Queue ({data.dsarRequests?.length || 0})</h3>
        {(data.dsarRequests || []).length === 0 && <p className="text-slate-400">No DPDP requests submitted yet.</p>}
        {(data.dsarRequests || []).map((r) => (
          <div key={r.id} className="border-b py-1.5 flex flex-wrap justify-between items-center gap-2">
            <div><strong>{r.requestCode}</strong> · {r.requestType} · <span className="font-semibold">{r.status}</span><p className="text-[11px] text-slate-600">{r.description}</p></div>
            {can('DPDP_ADMIN') && r.status === 'OPEN' && (
              <button onClick={async () => { try { await phase3Api.resolveDsar(r.id, 'COMPLETED', ''); notify('DSAR completed!'); load() } catch (e) { fail(e) } }} className="rounded bg-emerald-700 text-white px-2.5 py-1 font-bold">Complete</button>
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
          {(data.breachIncidents || []).map((b) => <div key={b.id} className="border-b py-1 flex justify-between"><span><strong>{b.incidentCode} [{b.severity}]</strong> · {b.summary}</span><span>{b.status} · SLA {new Date(b.boardSlaDueAt).toISOString().slice(0, 16)}Z</span></div>)}
        </div>
      )}
    </div>
  )
}
