import React, { useState, useEffect } from 'react'
import { UploadCloud, CheckCircle2, Sun, ShieldCheck, FileDown, Send, AlertTriangle } from 'lucide-react'
import { MIGRATION_PRESETS, PAYROLL_SAMPLE, UDISE_ITEMS, formatINR } from '../data/mockData'

export default function OpsView({ initialTab, onNotify }) {
  const [tab, setTab] = useState(initialTab || 'migration')
  const [preset, setPreset] = useState('Entab')
  const [blastPct, setBlastPct] = useState(0)
  const [checks, setChecks] = useState({ c1: true, c2: true, c3: false, c4: false })
  const [sunlightMode, setSunlightMode] = useState(false)
  const [otp, setOtp] = useState('')
  const [released, setReleased] = useState(false)

  useEffect(() => { if (initialTab) setTab(initialTab) }, [initialTab])

  const startBlast = () => {
    setBlastPct(22)
    setTimeout(() => setBlastPct(58), 400)
    setTimeout(() => setBlastPct(84), 850)
    setTimeout(() => { setBlastPct(100); onNotify('WhatsApp Magic-Link invites sent to 2,000 parents! 74% activated & DPDP consent captured.') }, 1300)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Onboarding Studio & Campus Ops</h1>
          <p className="text-xs text-slate-500">48-hr AI Migration · Statutory Payroll · Outdoor 7:1 OTP Gate Pass · UDISE+</p>
        </div>
        <div className="flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
          {[
            ['migration', '48-Hr Migration'],
            ['payroll', 'Payroll (PF/ESI/TDS)'],
            ['gate', 'OTP Gate Pass'],
            ['udise', 'UDISE+ Ready'],
          ].map(([k, label]) => (
            <button key={k} onClick={() => setTab(k)} className={`rounded-md px-3 py-1.5 font-medium transition ${tab === k ? 'bg-indigo-700 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'migration' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <UploadCloud className="h-5 w-5 text-indigo-600" />
                <h2 className="text-sm font-bold text-slate-900">AI CSV / Legacy ERP Auto-Mapper</h2>
              </div>
              <div className="flex gap-1.5 text-xs">
                {Object.keys(MIGRATION_PRESETS).map((p) => (
                  <button key={p} onClick={() => setPreset(p)} className={`rounded-full px-3 py-1 font-semibold border ${preset === p ? 'bg-indigo-700 border-indigo-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-700'}`}>{p}</button>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-2">Raw {preset} Column</th>
                    <th className="px-3 py-2">Mapped Field</th>
                    <th className="px-3 py-2">Sample Cleaned</th>
                    <th className="px-3 py-2">AI Confidence</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {MIGRATION_PRESETS[preset].map((row) => (
                    <tr key={row.raw}>
                      <td className="px-3 py-2 font-mono text-slate-600">{row.raw}</td>
                      <td className="px-3 py-2 font-mono font-semibold text-indigo-700">{row.mapped}</td>
                      <td className="px-3 py-2 text-slate-800">{row.sample}</td>
                      <td className="px-3 py-2"><span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">{row.conf}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs">
              <span className="font-semibold text-emerald-900">ERP Export vs. Tally Opening Balance Check</span>
              <span className="font-bold text-emerald-800 tabular-nums">Variance: ₹0.00 ✓</span>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
              <h2 className="text-sm font-bold text-slate-900">5-Minute Parent Mass Launch</h2>
              <p className="text-xs text-slate-500">Zero passwords — personalized WhatsApp magic links bind sibling profiles & capture DPDP consent.</p>
              <div className="h-3 rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full bg-emerald-600 transition-all duration-300" style={{ width: `${blastPct}%` }} />
              </div>
              <div className="flex justify-between text-[11px] font-medium text-slate-600">
                <span>{blastPct > 0 ? `${blastPct}% Sent (${blastPct * 20} / 2,000)` : 'Ready to launch'}</span>
                {blastPct === 100 && <span className="text-emerald-700 font-bold">74% Activated!</span>}
              </div>
              <button onClick={startBlast} className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 py-2 text-xs font-semibold text-white hover:bg-emerald-700">
                <Send className="h-3.5 w-3.5" /> Simulate 2,000-Parent WA Blast
              </button>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
              <h2 className="text-sm font-bold text-slate-900">Shadow Receipt Checklist</h2>
              {[
                ['c1', '5 sample receipts printed & header verified'],
                ['c2', 'GST-exempt vs taxable prefixes checked'],
                ['c3', 'Tally XML preview approved by Trust CA'],
                ['c4', 'Principal signed 10-sec attendance test'],
              ].map(([k, label]) => (
                <label key={k} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer py-1">
                  <input type="checkbox" checked={checks[k]} onChange={() => setChecks({ ...checks, [k]: !checks[k] })} className="rounded border-slate-300 text-indigo-700 focus:ring-indigo-500" />
                  <span className={checks[k] ? 'line-through text-slate-400' : ''}>{label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'payroll' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Indian Statutory Payroll (December 2026)</h2>
              <p className="text-[11px] text-slate-500">EPF 12% · ESI 0.75%/3.25% (&lt;₹21k) · State PT Slabs · TDS Sec. 192 (Old/New Regime)</p>
            </div>
            <button onClick={() => onNotify('Exported Bank NEFT Advice CSV + Form 24Q + Tally Salary Journal XML!')} className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-800">
              <FileDown className="h-3.5 w-3.5" /> Export Bank + 24Q
            </button>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-2">Staff</th>
                <th className="px-4 py-2 text-right">Basic + HRA</th>
                <th className="px-4 py-2 text-right">EPF</th>
                <th className="px-4 py-2 text-right">ESI</th>
                <th className="px-4 py-2 text-right">PT</th>
                <th className="px-4 py-2 text-right">TDS 192</th>
                <th className="px-4 py-2 text-right">Net Pay</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {PAYROLL_SAMPLE.map((p) => (
                <tr key={p.name}>
                  <td className="px-4 py-2.5"><strong className="text-slate-900">{p.name}</strong><div className="text-[11px] text-slate-500">{p.role}</div></td>
                  <td className="px-4 py-2.5 text-right">{formatINR(p.basic + p.hra)}</td>
                  <td className="px-4 py-2.5 text-right text-slate-600">{formatINR(p.pf)}</td>
                  <td className="px-4 py-2.5 text-right text-slate-600">{formatINR(p.esi)}</td>
                  <td className="px-4 py-2.5 text-right text-slate-600">{formatINR(p.pt)}</td>
                  <td className="px-4 py-2.5 text-right text-slate-600">{formatINR(p.tds)}</td>
                  <td className="px-4 py-2.5 text-right font-bold text-emerald-700">{formatINR(p.net)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'gate' && (
        <div className={`mx-auto max-w-md rounded-2xl border-2 p-5 space-y-4 transition ${sunlightMode ? 'border-black bg-white text-black' : 'border-slate-200 bg-white'}`}>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold">Early Pickup OTP Gate</h2>
              <p className={`text-xs ${sunlightMode ? 'text-black font-medium' : 'text-slate-500'}`}>Sample valid OTP: <strong>4821</strong></p>
            </div>
            <button onClick={() => setSunlightMode(!sunlightMode)} className={`inline-flex items-center gap-1 rounded-lg border-2 px-3 py-1.5 text-xs font-bold ${sunlightMode ? 'border-black bg-black text-white' : 'border-slate-200 text-slate-700'}`}>
              <Sun className="h-3.5 w-3.5" /> {sunlightMode ? '7:1 ON' : 'Sunlight Mode'}
            </button>
          </div>
          <div className={`rounded-xl border-2 p-3 text-sm ${sunlightMode ? 'border-black' : 'border-slate-200 bg-slate-50'}`}>
            <strong>Diya Sharma (Grade 3B)</strong>
            <p className="text-xs mt-0.5">Pickup by: Mother (Mrs. Kavita Sharma) · Dentist appt</p>
          </div>
          <input
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            maxLength={4}
            placeholder="Enter 4-digit Parent OTP"
            className={`w-full rounded-xl border-2 px-4 py-3 text-center text-xl font-bold tracking-[0.4em] outline-none ${sunlightMode ? 'border-black text-black' : 'border-slate-300 focus:border-indigo-700'}`}
          />
          <button
            onClick={() => {
              if (otp === '4821') { setReleased(true); onNotify('OTP verified! Student exit logged with timestamp & parent SMS/WA confirmation.') }
              else onNotify('Invalid OTP — try sample code 4821.')
            }}
            className={`w-full rounded-xl py-3.5 text-sm font-bold ${sunlightMode ? 'bg-black text-white' : 'bg-indigo-700 text-white hover:bg-indigo-800'}`}
          >
            {released ? 'Released & Logged ✓' : 'Verify OTP & Release Student'}
          </button>
        </div>
      )}

      {tab === 'udise' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-emerald-600" /> UDISE+ Compliance Readiness</h2>
              <p className="text-xs text-slate-500">Turns 3 weeks of annual MoE Excel drudgery into a 5-minute 1-click export</p>
            </div>
            <button onClick={() => onNotify('UDISE+ column-mapped Excel downloaded (APAAR, PEN, RTE, TET verified)!')} className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-800">
              <FileDown className="h-3.5 w-3.5" /> 1-Click UDISE+ Export
            </button>
          </div>
          <div className="space-y-3">
            {UDISE_ITEMS.map((u) => (
              <div key={u.field} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">{u.field}</span>
                  <span className="inline-flex items-center gap-1.5 tabular-nums font-bold">
                    {u.missing > 0 ? <span className="text-amber-700 flex items-center gap-1"><AlertTriangle className="h-3 w-3" /> {u.missing} missing</span> : <span className="text-emerald-700 flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> Complete</span>}
                    <span className="text-slate-900">{u.pct}%</span>
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div className={`h-full rounded-full ${u.pct === 100 ? 'bg-emerald-600' : u.pct >= 94 ? 'bg-indigo-600' : 'bg-amber-500'}`} style={{ width: `${u.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
