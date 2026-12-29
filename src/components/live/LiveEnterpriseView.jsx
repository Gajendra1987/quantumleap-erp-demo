import React, { useState, useEffect, useCallback } from 'react'
import { KeyRound, ShieldAlert, Database } from 'lucide-react'
import { enterpriseAiApi } from '../../api/enterpriseAiApi'

const formatRegion = (val) => {
  if (!val || val === 'ap-south-1') return 'India — Mumbai'
  if (val === 'ap-south-2') return 'India — Hyderabad'
  return val
}

export default function LiveEnterpriseView({ can, notify, fail }) {
  const [risks, setRisks] = useState([])
  const [riskFilter, setRiskFilter] = useState('ALL')
  const [riskSearch, setRiskSearch] = useState('')
  const [sso, setSso] = useState({ protocol: 'OIDC', issuerUri: 'https://', clientId: '', metadataUrl: '', secretRef: '', jitProvisioning: false, enforced: false, enabled: false })
  const [routing, setRouting] = useState({ isolationMode: 'SHARED_RLS', siloDatasourceKey: '', region: 'India — Mumbai' })

  const load = useCallback(async () => {
    try {
      if (can('ENTERPRISE_ADMIN')) {
        const res = await enterpriseAiApi.getEnterpriseOverview()
        if (res?.ssoConfig) {
          const ref = String(res.ssoConfig.secretRef || '')
          setSso({
            ...res.ssoConfig,
            secretRef: ref.startsWith('arn:aws:') ? 'vault://school-sso-secret' : ref,
          })
        }
        if (res?.dbRouting) {
          setRouting({
            ...res.dbRouting,
            region: formatRegion(res.dbRouting.region),
          })
        }
      }
      if (can('AI_INSIGHTS')) {
        setRisks((await enterpriseAiApi.getEarlyWarningRisks()) || [])
      }
    } catch (err) { fail(err) }
  }, [can, fail])

  useEffect(() => { load() }, [])

  const showAdmin = can('ENTERPRISE_ADMIN')
  const shownRisks = risks.filter((r) =>
    (riskFilter === 'ALL' || r.riskBand === riskFilter) &&
    `${r.fullName} ${r.admissionNo} ${(r.factors || []).join(' ')}`.toLowerCase().includes(riskSearch.toLowerCase())
  )

  return (
    <div className="space-y-4 text-xs">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2"><KeyRound className="h-5 w-5 text-indigo-700" /> {showAdmin ? 'Enterprise SSO, Data Isolation & AI Early-Warning' : 'Academic Early-Warning (Attendance & Marks)'}</h1>
        <p className="text-xs text-slate-500">{showAdmin ? 'Single Sign-On, dedicated database isolation & explainable student early-warning · Zero plaintext secrets · Parent opt-out honored' : 'Need-to-Know scoped view — attendance & marks signals only (zero fee or financial data)'}</p>
      </div>

      {can('ENTERPRISE_ADMIN') && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
            <h2 className="text-sm font-bold">Single Sign-On (SAML 2.0 / OIDC)</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <label className="space-y-0.5"><span className="text-[10px] font-semibold text-slate-500">Protocol</span><select value={sso.protocol} onChange={(e) => setSso({ ...sso, protocol: e.target.value })} className="w-full rounded border px-2 py-1.5"><option>OIDC</option><option>SAML2</option></select></label>
              <label className="space-y-0.5 sm:col-span-2"><span className="text-[10px] font-semibold text-slate-500">Identity Provider URL</span><input value={sso.issuerUri} onChange={(e) => setSso({ ...sso, issuerUri: e.target.value })} placeholder="https://idp.school.edu.in" className="w-full rounded border px-2.5 py-1.5" /></label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label className="space-y-0.5"><span className="text-[10px] font-semibold text-slate-500">Client / Service Provider ID</span><input value={sso.clientId} onChange={(e) => setSso({ ...sso, clientId: e.target.value })} placeholder="School SSO Client ID" className="w-full rounded border px-2.5 py-1.5" /></label>
              <label className="space-y-0.5"><span className="text-[10px] font-semibold text-slate-500">Managed Secret Reference</span><input value={sso.secretRef || ''} onChange={(e) => setSso({ ...sso, secretRef: e.target.value })} placeholder="vault://school-sso-secret" className="w-full rounded border px-2.5 py-1.5" /></label>
            </div>
            <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={sso.enabled} onChange={(e) => setSso({ ...sso, enabled: e.target.checked })} /> Enable SSO sign-in for staff</label>
            <div><button onClick={async () => { try { await enterpriseAiApi.upsertSso(sso); notify('SSO configuration saved!'); load() } catch (e) { fail(e) } }} className="rounded-lg bg-indigo-700 text-white px-4 py-1.5 font-bold">Save SSO Settings</button></div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
            <h2 className="text-sm font-bold flex items-center gap-1.5"><Database className="h-4 w-4 text-indigo-700" /> Data Isolation &amp; Region</h2>
            <label className="block space-y-0.5"><span className="text-[10px] font-semibold text-slate-500">Isolation Mode</span><select value={routing.isolationMode} onChange={(e) => setRouting({ ...routing, isolationMode: e.target.value })} className="w-full rounded border px-2.5 py-1.5">
              <option value="SHARED_RLS">Shared Secure Multi-Tenant</option>
              <option value="SILO_DEDICATED">Dedicated School Database</option>
            </select></label>
            <label className="block space-y-0.5"><span className="text-[10px] font-semibold text-slate-500">Dedicated Database Reference</span><input value={routing.siloDatasourceKey || ''} onChange={(e) => setRouting({ ...routing, siloDatasourceKey: e.target.value })} placeholder="Optional (for dedicated database plan)" className="w-full rounded border px-2.5 py-1.5" /></label>
            <label className="block space-y-0.5"><span className="text-[10px] font-semibold text-slate-500">Hosting Region (India Residency)</span><input value={routing.region} onChange={(e) => setRouting({ ...routing, region: e.target.value })} placeholder="India — Mumbai" className="w-full rounded border px-2.5 py-1.5" /></label>
            <button onClick={async () => { try { await enterpriseAiApi.upsertDbRouting(routing); notify('Data isolation settings saved!'); load() } catch (e) { fail(e) } }} className="rounded-lg bg-slate-900 text-white px-4 py-1.5 font-bold">Save Isolation Settings</button>
          </div>
        </div>
      )}

      {can('AI_INSIGHTS') && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold flex items-center gap-1.5"><ShieldAlert className="h-4 w-4 text-indigo-700" /> Explainable AI Early-Warning ({shownRisks.length}/{risks.length} students)</h2>
            <div className="flex flex-wrap items-center gap-1.5">
              <input value={riskSearch} onChange={(e) => setRiskSearch(e.target.value)} placeholder="Search student…" className="rounded border px-2.5 py-1 w-36" />
              {['ALL', 'HIGH', 'MEDIUM', 'OPTED_OUT', 'LOW'].map((band) => (
                <button key={band} type="button" onClick={() => setRiskFilter(band)} className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${riskFilter === band ? 'bg-indigo-700 text-white border-indigo-700' : 'bg-white text-slate-600 border-slate-200'}`}>{band.replace('_', ' ')}</button>
              ))}
            </div>
          </div>
          <div className="divide-y max-h-96 overflow-y-auto">{shownRisks.map((r) => (
            <div key={r.studentId} className="py-2 flex flex-wrap items-center justify-between gap-2">
              <div>
                <strong>{r.fullName}</strong> <span className="text-slate-400">({r.admissionNo})</span>
                <p className="text-[11px] text-slate-600">{(r.factors || []).join(' · ')}</p>
              </div>
              <span className={`rounded-full border px-2.5 py-0.5 font-bold ${r.riskBand === 'HIGH' ? 'bg-rose-50 text-rose-700 border-rose-200' : r.riskBand === 'MEDIUM' ? 'bg-amber-50 text-amber-800 border-amber-200' : r.riskBand === 'OPTED_OUT' ? 'bg-slate-100 text-slate-600 border-slate-300' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}>
                {r.riskBand.replace('_', ' ')}{r.riskScore != null ? ` (${r.riskScore})` : ''}
              </span>
            </div>
          ))}</div>
        </div>
      )}
    </div>
  )
}
