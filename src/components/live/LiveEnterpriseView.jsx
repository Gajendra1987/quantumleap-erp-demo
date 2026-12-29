import React, { useState, useEffect, useCallback } from 'react'
import { KeyRound, ShieldAlert, Database } from 'lucide-react'
import { enterpriseAiApi } from '../../api/enterpriseAiApi'

export default function LiveEnterpriseView({ can, notify, fail }) {
  const [ov, setOv] = useState(null)
  const [risks, setRisks] = useState([])
  const [sso, setSso] = useState({ protocol: 'OIDC', issuerUri: 'https://', clientId: '', metadataUrl: '', secretRef: 'kms://ql/sso', jitProvisioning: false, enforced: false, enabled: false })
  const [routing, setRouting] = useState({ isolationMode: 'SHARED_RLS', siloDatasourceKey: '', region: 'ap-south-1' })

  const load = useCallback(async () => {
    try {
      if (can('ENTERPRISE_ADMIN')) {
        const res = await enterpriseAiApi.getEnterpriseOverview()
        setOv(res)
        if (res?.ssoConfig) setSso(res.ssoConfig)
        if (res?.dbRouting) setRouting(res.dbRouting)
      }
      if (can('AI_INSIGHTS')) {
        setRisks((await enterpriseAiApi.getEarlyWarningRisks()) || [])
      }
    } catch (err) { fail(err) }
  }, [can, fail])

  useEffect(() => { load() }, [])

  const showAdmin = can('ENTERPRISE_ADMIN')
  return (
    <div className="space-y-4 text-xs">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2"><KeyRound className="h-5 w-5 text-indigo-700" /> {showAdmin ? 'Enterprise SSO, Silo DB & AI Early-Warning' : 'Academic Early-Warning (Attendance & Marks)'}</h1>
        <p className="text-xs text-slate-500">{showAdmin ? 'Single Sign-On, dedicated database isolation & explainable student early-warning · Zero plaintext secrets · Parent opt-out honored' : 'Need-to-Know scoped view — attendance & marks signals only (zero fee or financial data)'}</p>
      </div>

      {can('ENTERPRISE_ADMIN') && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
            <h2 className="text-sm font-bold">SAML 2.0 / OIDC SSO Metadata</h2>
            <div className="flex gap-2">
              <select value={sso.protocol} onChange={(e) => setSso({ ...sso, protocol: e.target.value })} className="rounded border px-2 py-1.5"><option>OIDC</option><option>SAML2</option></select>
              <input value={sso.issuerUri} onChange={(e) => setSso({ ...sso, issuerUri: e.target.value })} placeholder="https://idp.school.edu.in" className="flex-1 rounded border px-2.5 py-1.5" />
            </div>
            <div className="flex gap-2">
              <input value={sso.clientId} onChange={(e) => setSso({ ...sso, clientId: e.target.value })} placeholder="Client / SP ID" className="flex-1 rounded border px-2.5 py-1.5" />
              <input value={sso.secretRef || ''} onChange={(e) => setSso({ ...sso, secretRef: e.target.value })} placeholder="kms://..." className="flex-1 rounded border px-2.5 py-1.5" />
            </div>
            <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={sso.enabled} onChange={(e) => setSso({ ...sso, enabled: e.target.checked })} /> Enabled</label>
            <div><button onClick={async () => { try { await enterpriseAiApi.upsertSso(sso); notify('SSO config saved!'); load() } catch (e) { fail(e) } }} className="rounded-lg bg-indigo-700 text-white px-4 py-1.5 font-bold">Save SSO Config</button></div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
            <h2 className="text-sm font-bold flex items-center gap-1.5"><Database className="h-4 w-4 text-indigo-700" /> Database Isolation Routing</h2>
            <select value={routing.isolationMode} onChange={(e) => setRouting({ ...routing, isolationMode: e.target.value })} className="w-full rounded border px-2.5 py-1.5">
              <option value="SHARED_RLS">Shared Secure Multi-Tenant</option>
              <option value="SILO_DEDICATED">Dedicated School Database</option>
            </select>
            <input value={routing.siloDatasourceKey || ''} onChange={(e) => setRouting({ ...routing, siloDatasourceKey: e.target.value })} placeholder="Dedicated database reference key (when using dedicated DB)" className="w-full rounded border px-2.5 py-1.5" />
            <input value={routing.region} onChange={(e) => setRouting({ ...routing, region: e.target.value })} placeholder="India — Mumbai" className="w-full rounded border px-2.5 py-1.5" />
            <button onClick={async () => { try { await enterpriseAiApi.upsertDbRouting(routing); notify('DB routing saved!'); load() } catch (e) { fail(e) } }} className="rounded-lg bg-slate-900 text-white px-4 py-1.5 font-bold">Save Routing</button>
          </div>
        </div>
      )}

      {can('AI_INSIGHTS') && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
          <h2 className="text-sm font-bold flex items-center gap-1.5"><ShieldAlert className="h-4 w-4 text-indigo-700" /> Explainable AI Early-Warning ({risks.length} students)</h2>
          <div className="divide-y">{risks.map((r) => (
            <div key={r.studentId} className="py-2 flex flex-wrap items-center justify-between gap-2">
              <div>
                <strong>{r.fullName}</strong> <span className="text-slate-400">({r.admissionNo})</span>
                <p className="text-[11px] text-slate-600">{(r.factors || []).join(' · ')}</p>
              </div>
              <span className={`rounded-full border px-2.5 py-0.5 font-bold ${r.riskBand === 'HIGH' ? 'bg-rose-50 text-rose-700 border-rose-200' : r.riskBand === 'MEDIUM' ? 'bg-amber-50 text-amber-800 border-amber-200' : r.riskBand === 'OPTED_OUT' ? 'bg-slate-100 text-slate-600 border-slate-300' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}>
                {r.riskBand}{r.riskScore != null ? ` (${r.riskScore})` : ''}
              </span>
            </div>
          ))}</div>
        </div>
      )}
    </div>
  )
}
