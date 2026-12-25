import React, { useState, useEffect } from 'react'
import { UploadCloud, CheckCircle2, Sun, ShieldCheck, FileDown, Send, AlertTriangle, UserPlus, Sparkles, Bus } from 'lucide-react'
import { MIGRATION_PRESETS, SAMPLE_ENTAB_CSV, parseCsvLine, csvCell, downloadCsvUtf8, formatINR, normalizeIndianPhone, phoneDigits10 } from '../data/mockData'
import AttachmentPicker, { AttachmentChips } from './AttachmentPicker'

function downloadCsv(content, filename) {
  const blob = new Blob([content], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export default function OpsView({ state, initialTab, onImportStudents, onAddStaff, onToggleRegime, onAddVisitor, onCheckOutVisitor, onReleaseGatePass, onToggleBusAlert, onFixUdise, onOpenStudent360, onNotify }) {
  const tab = initialTab || 'migration'
  const [preset, setPreset] = useState('Entab')
  const [parsedRows, setParsedRows] = useState([])
  const [siblingPairsCount, setSiblingPairsCount] = useState(0)
  const [blastPct, setBlastPct] = useState(0)
  const [checks, setChecks] = useState({ c1: true, c2: true, c3: false, c4: false })
  const [showAddStaff, setShowAddStaff] = useState(false)
  const [stForm, setStForm] = useState({ name: '', role: 'TGT English', basic: '32000', hra: '', bankAcc: '', ifsc: '' })
  const [staffFiles, setStaffFiles] = useState([])
  const [gateMode, setGateMode] = useState('pickup')
  const [sunlightMode, setSunlightMode] = useState(false)
  const [otp, setOtp] = useState('')
  const [pickupFiles, setPickupFiles] = useState([])
  const [released, setReleased] = useState(false)
  const [visitorName, setVisitorName] = useState('')
  const [visitorPurpose, setVisitorPurpose] = useState('')
  const [visitorFiles, setVisitorFiles] = useState([])

  const allChecked = Object.values(checks).every(Boolean)

  const parseCsvText = (text, label) => {
    const lines = text.split(/\r?\n/).filter((l) => l.trim())
    if (lines.length < 2) return
    const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase())
    const totalRows = lines.length - 1
    const truncated = totalRows > 24
    const rows = lines.slice(1, 25).map((line) => {
      const cols = parseCsvLine(line)
      const obj = {}
      headers.forEach((h, i) => { obj[h] = cols[i] || '' })
      return {
        name: obj['student name'] || obj['stud_name'] || obj['name'] || cols[1] || 'Imported Student',
        grade: String(obj['class'] || obj['grade'] || '6'),
        sec: obj['sec'] || 'A',
        guardian: obj['father_name'] || obj['f.name'] || obj['guardian'] || cols[4] || 'Guardian',
        phone: normalizeIndianPhone(obj['father_mob'] || obj['mob 1'] || obj['phone'] || cols[5] || '9876500111'),
        pending: Number((obj['bal_due_q3'] || obj['pending fee'] || '0').replace(/\D/g, '')) || 0,
        busZone: obj['bus_zone'] || obj['bus zone'] || 'None',
        rte: String(obj['is_rte_flag'] || obj['rte'] || '').toUpperCase().startsWith('Y'),
      }
    })
    const phoneCounts = {}
    rows.forEach((r) => { const k = phoneDigits10(r.phone); if (k.length === 10) phoneCounts[k] = (phoneCounts[k] || 0) + 1 })
    const sibPairs = Object.values(phoneCounts).filter((c) => c > 1).length
    setSiblingPairsCount(sibPairs)
    setParsedRows(rows)
    onNotify(`RFC-4180 Parser cleaned ${rows.length}${truncated ? ` of ${totalRows} (demo capped at 24 rows!)` : ''} rows (${sibPairs} sibling group${sibPairs === 1 ? '' : 's'} auto-detected!) from ${label}`)
  }

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => parseCsvText(String(reader.result || ''), file.name)
    reader.readAsText(file)
  }

  const startBlast = () => {
    setBlastPct(22)
    setTimeout(() => setBlastPct(58), 350)
    setTimeout(() => setBlastPct(84), 750)
    setTimeout(() => { setBlastPct(100); onNotify('WhatsApp Magic-Link invites sent to 2,000 parents! 74% activated & DPDP consent captured.') }, 1150)
  }

  const activeStudents = state.students.filter((s) => s.active !== false)
  const missingApaar = activeStudents.filter((s) => !s.apaar)
  const missingPen = activeStudents.filter((s) => !s.pen)
  const apaarPct = Math.round(((activeStudents.length - missingApaar.length) / Math.max(1, activeStudents.length)) * 100)
  const penPct = Math.round(((activeStudents.length - missingPen.length) / Math.max(1, activeStudents.length)) * 100)

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            {{
              migration: '48-Hour Migration Studio',
              transport: 'Transport & Fleet Safety',
              payroll: 'Indian Statutory Payroll',
              gate: 'OTP Gate Pass & Visitors',
              udise: 'UDISE+ Live Completeness',
            }[tab] || 'Onboarding Studio & Campus Ops'}
          </h1>
          <p className="text-xs text-slate-500">1-Click Sample CSV · Transport Fleet Safety · Payroll · Visitor + OTP Gate · UDISE+</p>
        </div>
      </div>

      {/* MIGRATION STUDIO */}
      {tab === 'migration' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2"><UploadCloud className="h-5 w-5 text-indigo-600" /><h2 className="text-sm font-bold">AI CSV / Legacy ERP Auto-Mapper</h2></div>
              <div className="flex gap-1 text-xs">
                {Object.keys(MIGRATION_PRESETS).map((p) => (
                  <button key={p} onClick={() => setPreset(p)} className={`rounded-full px-2.5 py-1 font-semibold border ${preset === p ? 'bg-indigo-700 border-indigo-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-700'}`}>{p}</button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <label className="sm:col-span-8 flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-indigo-200 bg-indigo-50/40 p-4 cursor-pointer hover:bg-indigo-50 transition text-center">
                <UploadCloud className="h-5 w-5 text-indigo-600 mb-1" />
                <span className="text-xs font-semibold text-indigo-900">Upload any CSV export (handles quoted commas & ₹)</span>
                <span className="text-[11px] text-slate-500">Parsed locally in browser</span>
                <input type="file" accept=".csv" onChange={handleFileUpload} className="hidden" />
              </label>
              <button onClick={() => parseCsvText(SAMPLE_ENTAB_CSV, 'sample-entab-export.csv')} className="sm:col-span-4 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 p-3 text-xs font-bold text-emerald-900 flex flex-col items-center justify-center gap-1 transition">
                <Sparkles className="h-5 w-5 text-emerald-600" />
                <span>Try Sample Entab CSV</span>
                <span className="text-[10px] font-medium text-emerald-700">(5 messy rows, 1 click)</span>
              </button>
            </div>

            {/* Visual 48-Hr Go-Live Timeline Strip */}
            <div className="grid grid-cols-5 gap-1.5 text-[10px]">
              {[['Hr 0–4', 'Raw Drop'], ['Hr 4–12', 'AI Clean'], ['Hr 12–24', 'Tally Match'], ['Hr 24–36', 'Shadow Run'], ['Hr 36–48', 'WA Launch']].map(([hr, lbl], idx) => (
                <div key={hr} className={`rounded-lg border px-2 py-1.5 text-center ${idx <= 2 ? 'border-indigo-200 bg-indigo-50/70 text-indigo-900' : 'border-emerald-200 bg-emerald-50/70 text-emerald-900'}`}>
                  <div className="font-bold">{hr}</div><div className="truncate">{lbl}</div>
                </div>
              ))}
            </div>

            {parsedRows.length > 0 ? (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-emerald-800">{parsedRows.length} rows cleaned{siblingPairsCount > 0 ? ` · ${siblingPairsCount} sibling pair auto-grouped!` : ''}</span>
                  <button onClick={() => { onImportStudents(parsedRows); setParsedRows([]); setSiblingPairsCount(0) }} className="rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white hover:bg-emerald-700">Import Into Live Students</button>
                </div>
                <div className="rounded-lg border border-slate-200 max-h-44 overflow-y-auto">
                  <table className="w-full text-left text-[11px]"><tbody className="divide-y divide-slate-100">
                    {parsedRows.map((r, i) => <tr key={i}><td className="px-3 py-1.5 font-semibold">{r.name}</td><td className="px-3 py-1.5">Gr {r.grade}{r.sec}</td><td className="px-3 py-1.5">{r.phone}</td><td className="px-3 py-1.5 text-right tabular-nums">{r.rte ? 'RTE Govt.' : formatINR(r.pending)}</td></tr>)}
                  </tbody></table>
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-slate-200 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-200"><tr><th className="px-3 py-2">Raw {preset} Column</th><th className="px-3 py-2">Mapped Field</th><th className="px-3 py-2">Sample</th><th className="px-3 py-2">Confidence</th></tr></thead>
                  <tbody className="divide-y divide-slate-100">{MIGRATION_PRESETS[preset].map((row) => <tr key={row.raw}><td className="px-3 py-2 font-mono text-slate-600">{row.raw}</td><td className="px-3 py-2 font-mono font-semibold text-indigo-700">{row.mapped}</td><td className="px-3 py-2">{row.sample}</td><td className="px-3 py-2"><span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">{row.conf}</span></td></tr>)}</tbody>
                </table>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
              <h2 className="text-sm font-bold">5-Minute Parent Mass Launch</h2>
              <div className="h-3 rounded-full bg-slate-100 overflow-hidden"><div className="h-full bg-emerald-600 transition-all duration-300" style={{ width: `${blastPct}%` }} /></div>
              <button onClick={startBlast} className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 py-2 text-xs font-semibold text-white hover:bg-emerald-700"><Send className="h-3.5 w-3.5" /> Simulate 2,000-Parent WA Blast</button>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
              <div className="flex items-center justify-between"><h2 className="text-sm font-bold">Shadow Receipt Checklist</h2>{allChecked && <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-bold text-white"><Sparkles className="h-3 w-3" /> READY TO GO LIVE!</span>}</div>
              {[['c1', '5 sample receipts printed & header verified'], ['c2', 'GST-exempt vs taxable prefixes checked'], ['c3', 'Balanced Tally XML approved by Trust CA'], ['c4', 'Principal signed 10-sec attendance test']].map(([k, label]) => (
                <label key={k} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer py-1"><input type="checkbox" checked={checks[k]} onChange={() => setChecks({ ...checks, [k]: !checks[k] })} className="accent-indigo-700" /><span className={checks[k] ? 'line-through text-slate-400' : ''}>{label}</span></label>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TRANSPORT & FLEET SAFETY */}
      {tab === 'transport' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {state.routes.map((r) => {
                const fcDate = new Date(r.fcExpiry)
                const refDate = new Date(`${state.workingDate}T00:00:00`)
                const daysToFc = Number.isNaN(fcDate.getTime()) ? NaN : Math.ceil((fcDate - refDate) / 86400000)
                const fcSoon = !Number.isNaN(daysToFc) && daysToFc <= 30
                return (
            <div key={r.id} className={`rounded-xl border bg-white p-4 space-y-3 ${r.safetyAlert ? 'border-rose-400 ring-2 ring-rose-100' : 'border-slate-200'}`}>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2"><div className={`rounded-lg p-2 ${r.safetyAlert ? 'bg-rose-600 text-white' : 'bg-indigo-50 text-indigo-700'}`}><Bus className="h-4 w-4" /></div><div><p className="text-sm font-bold text-slate-900">{r.id} · {r.vehicle}</p><p className="text-[11px] text-slate-500">{r.name}</p></div></div>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${fcSoon ? 'bg-rose-50 text-rose-700 border-rose-200' : r.status === 'Healthy' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : r.status === 'Watch' ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>{fcSoon ? `FC ${daysToFc}d!` : r.status}</span>
              </div>
              <div className="text-xs space-y-1 text-slate-600">
                <div className="flex justify-between"><span>Driver</span><strong className="text-slate-900">{r.driver}</strong></div>
                <div className="flex justify-between"><span>Occupancy</span><strong className="tabular-nums">{r.seats}</strong></div>
                <div className="flex justify-between"><span>Live ETA</span><strong className="text-emerald-700">{r.eta}</strong></div>
                <div className="flex justify-between"><span>Fitness Cert Expiry</span><strong className={fcSoon ? 'text-rose-700' : ''}>{r.fcExpiry}</strong></div>
              </div>
              <button onClick={() => onToggleBusAlert(r.id)} className={`w-full rounded-lg py-2 text-xs font-bold transition ${r.safetyAlert ? 'bg-emerald-600 text-white' : 'border border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100'}`}>
                {r.safetyAlert ? 'Resolve Safety Alert ✓' : 'Simulate Unaccounted-Child Alert'}
              </button>
            </div>
                )
              })}
        </div>
      )}

      {/* PAYROLL */}
      {tab === 'payroll' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-200">
            <div><h2 className="text-sm font-bold">Indian Statutory Payroll (EPF / ESI / PT / TDS 192)</h2><p className="text-[11px] text-slate-500">Toggle Old/New TDS Regime · Add staff live</p></div>
            <div className="flex gap-2">
              <button onClick={() => setShowAddStaff(!showAddStaff)} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold"><UserPlus className="h-3.5 w-3.5" /> Add Staff</button>
              <button
                onClick={() => {
                  const hdr = 'StaffId,Name,Role,PAN,BankAccount,IFSC,Regime,Basic,HRA,EPF_Emp,EmployerPF,ESI_Emp,EmployerESI,PT,TDS_192,NetPay\n'
                  const body = state.staff.map((p) => [p.id, p.name, p.role, p.pan || '', p.bankAcc || '', p.ifsc || '', p.regime, p.basic, p.hra, p.pf, p.employerPf ?? p.pf, p.esi, p.employerEsi ?? 0, p.pt, p.tds, p.basic + p.hra - p.pf - p.esi - p.pt - p.tds].map(csvCell).join(',')).join('\n')
                  downloadCsvUtf8(hdr + body, `neft-advice-form24q-${state.workingDate}.csv`)
                  onNotify('Downloaded formula-safe Bank NEFT Advice + Form 24Q CSV (UTF-8 BOM)!')
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 px-3 py-1.5 text-xs font-semibold text-white"
              >
                <FileDown className="h-3.5 w-3.5" /> Export Bank + 24Q
              </button>
            </div>
          </div>
          {showAddStaff && (
            <div className="bg-slate-50 border-b border-slate-200 px-4 py-3 space-y-2 text-xs">
              <div className="flex flex-wrap gap-2">
                <input value={stForm.name} onChange={(e) => setStForm({ ...stForm, name: e.target.value })} placeholder="Staff name" className="rounded border border-slate-300 bg-white px-2.5 py-1.5" />
                <input value={stForm.role} onChange={(e) => setStForm({ ...stForm, role: e.target.value })} placeholder="Designation" className="rounded border border-slate-300 bg-white px-2.5 py-1.5" />
                <input type="number" value={stForm.basic} onChange={(e) => setStForm({ ...stForm, basic: e.target.value })} placeholder="Basic" className="w-24 rounded border border-slate-300 bg-white px-2 py-1.5" />
                <input type="number" value={stForm.hra} onChange={(e) => setStForm({ ...stForm, hra: e.target.value })} placeholder="HRA (40% auto)" className="w-28 rounded border border-slate-300 bg-white px-2 py-1.5" />
                <button onClick={() => { if (!stForm.name.trim()) return; onAddStaff({ ...stForm, attachments: staffFiles }); setStForm({ name: '', role: 'TGT English', basic: '32000', hra: '', bankAcc: '', ifsc: '' }); setStaffFiles([]); setShowAddStaff(false) }} className="rounded bg-emerald-600 px-3 py-1.5 font-bold text-white">Save</button>
              </div>
              <AttachmentPicker compact files={staffFiles} onChange={setStaffFiles} label="Attach TET / certificate / offer letter" />
            </div>
          )}
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-200"><tr><th className="px-4 py-2">Staff</th><th className="px-4 py-2">Regime</th><th className="px-4 py-2 text-right">Basic+HRA</th><th className="px-4 py-2 text-right">EPF (E/Er)</th><th className="px-4 py-2 text-right">ESI (E/Er)</th><th className="px-4 py-2 text-right">PT</th><th className="px-4 py-2 text-right">TDS 192</th><th className="px-4 py-2 text-right">Net Pay</th></tr></thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {state.staff.map((p) => (
                <tr key={p.id}><td className="px-4 py-2.5"><strong>{p.name}</strong><div className="text-[11px] text-slate-500">{p.role} · <span className="font-mono text-[10px]">{p.ifsc || 'IFSC pending'}</span></div>{p.attachments && p.attachments.length > 0 && <div className="mt-1"><AttachmentChips files={p.attachments} compact /></div>}</td><td className="px-4 py-2.5"><button onClick={() => onToggleRegime(p.id)} className="rounded bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[10px] font-bold text-indigo-700">{p.regime} Regime</button></td><td className="px-4 py-2.5 text-right">{formatINR(p.basic + p.hra)}</td><td className="px-4 py-2.5 text-right">{formatINR(p.pf)} / {formatINR(p.employerPf ?? p.pf)}</td><td className="px-4 py-2.5 text-right">{formatINR(p.esi)} / {formatINR(p.employerEsi ?? 0)}</td><td className="px-4 py-2.5 text-right">{formatINR(p.pt)}</td><td className="px-4 py-2.5 text-right">{formatINR(p.tds)}</td><td className="px-4 py-2.5 text-right font-bold text-emerald-700">{formatINR(p.basic + p.hra - p.pf - p.esi - p.pt - p.tds)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* GATE PASS */}
      {tab === 'gate' && (
        <div className="space-y-3 max-w-lg mx-auto">
          <div className="flex justify-center gap-2 text-xs">
            <button onClick={() => setGateMode('pickup')} className={`rounded-lg border px-3 py-1.5 font-semibold ${gateMode === 'pickup' ? 'bg-indigo-700 text-white border-indigo-700' : 'bg-white border-slate-200'}`}>Early Pickup OTP</button>
            <button onClick={() => setGateMode('visitor')} className={`rounded-lg border px-3 py-1.5 font-semibold ${gateMode === 'visitor' ? 'bg-indigo-700 text-white border-indigo-700' : 'bg-white border-slate-200'}`}>Visitor Check-In ({state.visitors.length})</button>
          </div>
          {gateMode === 'pickup' ? (
            <div className={`rounded-2xl border-2 p-5 space-y-4 transition ${sunlightMode ? 'border-black bg-white text-black' : 'border-slate-200 bg-white'}`}>
              <div className="flex items-center justify-between"><div><h2 className="text-base font-bold">Early Pickup OTP Gate</h2><p className="text-[11px] text-amber-800">Sandbox demo PIN: <strong>4821</strong> · Prod uses 6-digit CSPRNG OTP (5-min TTL, 3-try lock)</p></div><button onClick={() => setSunlightMode(!sunlightMode)} className={`inline-flex items-center gap-1 rounded-lg border-2 px-3 py-1.5 text-xs font-bold ${sunlightMode ? 'border-black bg-black text-white' : 'border-slate-200'}`}><Sun className="h-3.5 w-3.5" /> {sunlightMode ? '7:1 ON' : 'Sunlight'}</button></div>
              <div className={`rounded-xl border-2 p-3 text-sm ${sunlightMode ? 'border-black' : 'border-slate-200 bg-slate-50'}`}><strong>Diya Sharma (Grade 3B)</strong><p className="text-xs mt-0.5">Pickup by: Mother · Dentist appt</p></div>
              <input value={otp} onChange={(e) => setOtp(e.target.value)} maxLength={4} placeholder="Enter 4-digit OTP" className={`w-full rounded-xl border-2 px-4 py-3 text-center text-xl font-bold tracking-[0.4em] outline-none ${sunlightMode ? 'border-black' : 'border-slate-300 focus:border-indigo-700'}`} />
              <AttachmentPicker compact files={pickupFiles} onChange={setPickupFiles} label="Attach authorization letter / ID (optional)" />
              <button onClick={() => { if (otp === '4821') { setReleased(true); if (onReleaseGatePass) onReleaseGatePass('Diya Sharma (Grade 3B)', '4821', pickupFiles); else onNotify('OTP verified! Exit logged & WA sent to parent.') } else onNotify('Invalid OTP — try 4821.') }} className={`w-full rounded-xl py-3.5 text-sm font-bold ${sunlightMode ? 'bg-black text-white' : 'bg-indigo-700 text-white'}`}>{released ? 'Released & Logged ✓' : 'Verify OTP & Release Student'}</button>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 text-xs">
              <div className="space-y-2">
                <div className="flex gap-2"><input value={visitorName} onChange={(e) => setVisitorName(e.target.value)} placeholder="Visitor Name" className="flex-1 rounded border border-slate-300 px-2.5 py-2" /><input value={visitorPurpose} onChange={(e) => setVisitorPurpose(e.target.value)} placeholder="Purpose / Host" className="flex-1 rounded border border-slate-300 px-2.5 py-2" /><button onClick={() => { if (!visitorName.trim()) return; onAddVisitor({ name: visitorName.trim(), purpose: visitorPurpose.trim() || 'Parent Meeting', attachments: visitorFiles }); setVisitorName(''); setVisitorPurpose(''); setVisitorFiles([]) }} className="rounded bg-indigo-700 px-3 py-2 font-bold text-white">Check In</button></div>
                <AttachmentPicker compact files={visitorFiles} onChange={setVisitorFiles} label="Attach visitor ID photo (optional)" />
              </div>
              {state.visitors.map((v) => (
                <div key={v.id} className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span><strong>{v.name}</strong> · {v.purpose}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`font-semibold ${v.status === 'Inside' ? 'text-emerald-700' : 'text-slate-500'}`}>{v.timeIn}{v.timeOut ? ` → ${v.timeOut}` : ''} ({v.status})</span>
                      {v.status === 'Inside' && onCheckOutVisitor && (
                        <button onClick={() => onCheckOutVisitor(v.id)} className="rounded border border-slate-300 bg-white px-2 py-0.5 text-[10px] font-bold text-slate-700 hover:bg-slate-100">Check Out</button>
                      )}
                    </div>
                  </div>
                  {v.attachments && v.attachments.length > 0 && <AttachmentChips files={v.attachments} compact />}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* UDISE+ */}
      {tab === 'udise' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-sm font-bold flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-emerald-600" /> UDISE+ Live Completeness & Quick Fix</h2><p className="text-xs text-slate-500">Auto-fills missing APAAR/PEN numbers live</p></div><button onClick={() => { const hdr = 'AdmNo,Student,Class,APAAR,PEN,RTE\n'; const body = state.students.filter((s) => s.active !== false).map((s) => [s.id, s.name, `${s.grade}${s.sec}`, s.apaar || 'MISSING', s.pen || 'MISSING', s.rte ? 'Y' : 'N'].map(csvCell).join(',')).join('\n'); downloadCsvUtf8(hdr + body, `udise-plus-${state.workingDate}.csv`); onNotify('Downloaded formula-safe UDISE+ column-mapped CSV (UTF-8 BOM)!') }} className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 px-3.5 py-2 text-xs font-semibold text-white"><FileDown className="h-3.5 w-3.5" /> 1-Click Export</button></div>
          <div className="space-y-3">
            {[['APAAR ID (One Nation One Student)', apaarPct, missingApaar.length], ['PEN (Permanent Education No.)', penPct, missingPen.length]].map(([label, pct, miss]) => (
              <div key={label} className="space-y-1"><div className="flex justify-between text-xs"><span className="font-semibold">{label}</span><span className="tabular-nums font-bold">{miss > 0 ? <span className="text-amber-700 mr-2"><AlertTriangle className="inline h-3 w-3" /> {miss} missing</span> : <span className="text-emerald-700 mr-2">Complete ✓</span>}{pct}%</span></div><div className="h-2.5 rounded-full bg-slate-100 overflow-hidden"><div className={`h-full rounded-full ${pct === 100 ? 'bg-emerald-600' : 'bg-indigo-600'}`} style={{ width: `${pct}%` }} /></div></div>
            ))}
          </div>
          {(missingApaar.length > 0 || missingPen.length > 0) && (
            <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-3 space-y-1.5 text-xs">
              <p className="font-bold text-amber-900">Inline Fix Queue</p>
              {state.students.filter((s) => s.active !== false && (!s.apaar || !s.pen)).map((s) => (
                <div key={s.id} className="flex items-center justify-between bg-white rounded border border-amber-200 px-3 py-1.5">
                  <button onClick={() => onOpenStudent360(s)} className="font-semibold text-indigo-800 hover:underline">{s.name} ({s.id}) — Missing: {!s.apaar ? 'APAAR ' : ''}{!s.pen ? 'PEN' : ''}</button>
                  <button onClick={() => onFixUdise(s.id)} className="rounded bg-indigo-700 px-2.5 py-1 text-[10px] font-bold text-white">Auto-Verify & Fill</button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
