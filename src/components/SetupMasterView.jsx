import React, { useState } from 'react'
import {
  Building2, Layers, Tags, Bus, Users, ShoppingBag, Award, UserCog,
  Plus, Trash2, CheckCircle2, Lock, Unlock, ShieldCheck, IndianRupee
} from 'lucide-react'
import { formatINR, computePayrollRow, isValidPan, safeId } from '../data/mockData'
import { ROLE_MODULES, ROLE_SETUP_WRITABLE } from './SidebarNav'

export default function SetupMasterView({ state, role = 'trustee', showAllModules = false, activeTab = 'campuses', onUpdateMaster, onUpdateBusZones, onNotify }) {
  const canWrite = showAllModules || (ROLE_SETUP_WRITABLE[role] || []).includes(activeTab)
  // Campus form
  const [cName, setCName] = useState('')
  const [cBoard, setCBoard] = useState('CBSE')
  const [cAff, setCAff] = useState('')
  const [cGstin, setCGstin] = useState('')
  const [cCap, setCCap] = useState('900')
  const [cTarget, setCTarget] = useState('4.5')
  const [cTrustBank, setCTrustBank] = useState('')
  const [cStoreBank, setCStoreBank] = useState('')

  // Class-Section & Subject forms
  const [csGrade, setCsGrade] = useState('9')
  const [csSec, setCsSec] = useState('A')
  const [csCampus, setCsCampus] = useState('Pune Main')
  const [csRoom, setCsRoom] = useState('')
  const [csCap, setCsCap] = useState('40')
  const [csTeacher, setCsTeacher] = useState('')
  const [sjName, setSjName] = useState('')
  const [sjCode, setSjCode] = useState('')
  const [sjCat, setSjCat] = useState('Core')

  // Fee Head & Bus Zone forms
  const [fhName, setFhName] = useState('')
  const [fhSac, setFhSac] = useState('999293')
  const [fhGst, setFhGst] = useState('Exempt (0%)')
  const [fhEntity, setFhEntity] = useState('Education Trust A/C')
  const [fhAmt, setFhAmt] = useState('')
  const [fhFreq, setFhFreq] = useState('Quarterly')
  const [zoneName, setZoneName] = useState('')
  const [zoneAmt, setZoneAmt] = useState('')

  // Bus Route form
  const [rtId, setRtId] = useState('')
  const [rtName, setRtName] = useState('')
  const [rtDriver, setRtDriver] = useState('')
  const [rtVehicle, setRtVehicle] = useState('')
  const [rtSeats, setRtSeats] = useState('0/40')
  const [rtFc, setRtFc] = useState('2027-08-31')

  // Unified Staff form
  const [stName, setStName] = useState('')
  const [stRole, setStRole] = useState('TGT Science')
  const [stBasic, setStBasic] = useState('32000')
  const [stHra, setStHra] = useState('')
  const [stPan, setStPan] = useState('')
  const [stBankAcc, setStBankAcc] = useState('')
  const [stIfsc, setStIfsc] = useState('')

  // Store SKU form
  const [skuCode, setSkuCode] = useState('')
  const [skuName, setSkuName] = useState('')
  const [skuHsn, setSkuHsn] = useState('4901')
  const [skuGst, setSkuGst] = useState('0')
  const [skuPrice, setSkuPrice] = useState('')
  const [skuStock, setSkuStock] = useState('50')

  // Exam Term form
  const [exName, setExName] = useState('')
  const [exBoard, setExBoard] = useState('All Boards')
  const [exWt, setExWt] = useState('20')

  // User / RBAC form
  const [uName, setUName] = useState('')
  const [uEmail, setUEmail] = useState('')
  const [uRole, setURole] = useState('Teacher')
  const [uCampus, setUCampus] = useState('Pune Main')

  const campuses = state.campusMaster || []
  const classes = state.classSections || []
  const subjects = state.subjectsMaster || []
  const feeHeads = state.feeHeads || []
  const routes = state.routes || []
  const staff = state.staff || []
  const skus = state.storeSkus || []
  const exams = state.examTermsMaster || []
  const users = state.usersMaster || []
  const busZones = state.feeConfig?.busZones || {}

  const configuredCount = [
    campuses.length > 0, classes.length > 0 && subjects.length > 0, feeHeads.length > 0,
    routes.length > 0, staff.length > 0, skus.length > 0, exams.length > 0, users.length > 0,
  ].filter(Boolean).length

  const headers = {
    campuses: { title: 'Campuses & Bank Entities', sub: 'Branches, board affiliations, GSTIN & segregated Trust vs. Store bank accounts', icon: Building2 },
    classes: { title: 'Classes, Sections & Subjects', sub: 'Grade/section seat capacity + Subject Master (syncs live to Marks Grid!)', icon: Layers },
    fees: { title: 'Fee Heads & Bus Zones', sub: 'SAC/HSN tax classification, Trust vs. Society routing & Zone fee slabs', icon: Tags },
    transport: { title: 'Bus Routes, Vehicles & Drivers', sub: 'Master fleet registry synced live to Fleet Safety & Parent Bus GPS', icon: Bus },
    staff: { title: 'Unified Staff & HR Master', sub: 'Single employee record syncing directly to Statutory Payroll', icon: Users },
    store: { title: 'Store SKUs & HSN Master', sub: 'Books (HSN 4901 = 0% Exempt) vs. Uniforms (5%/12% GST) inventory catalog', icon: ShoppingBag },
    exams: { title: 'Exam Terms & Grading Scales', sub: 'Weightages, lock controls & CBSE / ICSE / IB boundary definitions', icon: Award },
    rbac: { title: 'Users, Roles & Permissions', sub: 'School logins, campus scope & live Role-Based Access Control matrix', icon: UserCog },
  }
  const meta = headers[activeTab] || headers.campuses
  const HeaderIcon = meta.icon

  const activeWeightSum = exams.reduce((s, e) => s + Number(e.weightagePct || 0), 0)

  return (
    <div className="space-y-5">
      {/* Unified Header + Setup Readiness Strip */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <HeaderIcon className="h-5 w-5 text-indigo-700" /> {meta.title}
            {!canWrite && (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 border border-slate-300 px-2 py-0.5 text-[10px] font-bold text-slate-600"><Lock className="h-3 w-3" /> Read-Only ({role})</span>
            )}
          </h1>
          <p className="text-xs text-slate-500">{meta.sub}</p>
        </div>
        <div className="inline-flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2 text-xs font-bold text-emerald-900 shrink-0">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          <span>Day-1 Readiness: {configuredCount} / 8 Masters Ready</span>
        </div>
      </div>

      {!canWrite && (
        <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-4 py-2 text-xs text-amber-900 flex items-center gap-2">
          <Lock className="h-4 w-4 shrink-0 text-amber-700" />
          <span><strong>Segregation of Duties Active:</strong> Your <strong className="capitalize">{role}</strong> role has read-only access to <strong>{meta.title}</strong>. Changes require the designated owner (Trustee / Accountant / Principal).</span>
        </div>
      )}

      {/* 1. CAMPUSES & BANK ENTITIES */}
      {activeTab === 'campuses' && (
        <div className="space-y-4">
          {canWrite && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (!cName.trim()) return
              const id = cName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')
              if (campuses.some((c) => c.id === id)) { onNotify && onNotify(`Campus "${cName.trim()}" already exists.`); return }
              const cap = Math.max(1, Number(cCap) || 800)
              const tgt = Math.max(0.1, Number(cTarget) || 4.0)
              onUpdateMaster('campusMaster', [
                ...campuses,
                {
                  id, name: cName.trim(), short: cName.trim(), board: cBoard,
                  affiliation: cAff.trim() || 'Pending Affiliation', gstin: cGstin.trim() || '—',
                  trustBank: cTrustBank.trim() || 'Trust Bank A/C', storeBank: cStoreBank.trim() || 'Store Bank A/C',
                  seatCapacity: cap, targetFeeCr: tgt,
                  collectedSeed: 0, pendingParentSeed: 0, rteGovtDue: 0, attendancePct: 95, openLeads: 0, conversionPct: 0, surplusPerStudent: 12000, status: 'Healthy', active: true,
                },
              ], `Added campus ${cName.trim()} (${cBoard})`)
              setCName(''); setCAff(''); setCGstin(''); setCTrustBank(''); setCStoreBank('')
            }}
            className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 text-xs"
          >
            <p className="font-bold text-slate-900 flex items-center gap-1.5"><Plus className="h-4 w-4 text-indigo-700" /> Add Campus / Branch</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <input required value={cName} onChange={(e) => setCName(e.target.value)} placeholder="Campus Name (e.g. Nashik East)" className="rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-indigo-600" />
              <select value={cBoard} onChange={(e) => setCBoard(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2.5 py-2"><option>CBSE</option><option>ICSE</option><option>IB</option><option>State Board</option></select>
              <input value={cAff} onChange={(e) => setCAff(e.target.value)} placeholder="Affiliation No." className="rounded-lg border border-slate-300 px-3 py-2" />
              <input value={cGstin} onChange={(e) => setCGstin(e.target.value)} placeholder="Store GSTIN" className="rounded-lg border border-slate-300 px-3 py-2 font-mono" />
              <input value={cTrustBank} onChange={(e) => setCTrustBank(e.target.value)} placeholder="Trust Bank A/C (Exempt)" className="rounded-lg border border-slate-300 px-3 py-2" />
              <input value={cStoreBank} onChange={(e) => setCStoreBank(e.target.value)} placeholder="Store Bank A/C (Taxable)" className="rounded-lg border border-slate-300 px-3 py-2" />
              <div className="grid grid-cols-2 gap-1.5">
                <input type="number" min={1} value={cCap} onChange={(e) => setCCap(e.target.value)} placeholder="Seats" className="rounded-lg border border-slate-300 px-2.5 py-2 tabular-nums" />
                <input type="number" min={0.1} step={0.1} value={cTarget} onChange={(e) => setCTarget(e.target.value)} placeholder="₹ Cr" className="rounded-lg border border-slate-300 px-2.5 py-2 tabular-nums" />
              </div>
              <button type="submit" className="rounded-lg bg-indigo-700 px-4 py-2 font-bold text-white hover:bg-indigo-800">Add Campus</button>
            </div>
          </form>
          )}

          <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-200">
                <tr><th className="px-4 py-2.5">Campus</th><th className="px-4 py-2.5">Board &amp; Affiliation</th><th className="px-4 py-2.5">GSTIN</th><th className="px-4 py-2.5">Trust Bank (Exempt)</th><th className="px-4 py-2.5">Store Bank (Taxable)</th><th className="px-4 py-2.5 text-right">Seats</th><th className="px-4 py-2.5 text-right">Target</th><th className="px-4 py-2.5">Action</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {campuses.map((c) => (
                  <tr key={c.id} className={c.active === false ? 'opacity-55 bg-slate-50' : 'hover:bg-slate-50'}>
                    <td className="px-4 py-3 font-bold text-slate-900">{c.name}</td>
                    <td className="px-4 py-3">{c.board} <span className="text-slate-400 font-mono text-[10px] block">{c.affiliation}</span></td>
                    <td className="px-4 py-3 font-mono text-[11px]">{c.gstin}</td>
                    <td className="px-4 py-3 text-emerald-800">{c.trustBank}</td>
                    <td className="px-4 py-3 text-amber-800">{c.storeBank}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{c.seatCapacity}</td>
                    <td className="px-4 py-3 text-right tabular-nums font-bold">₹{c.targetFeeCr} Cr</td>
                    <td className="px-4 py-3">
                      {canWrite ? (
                        <button
                          onClick={() => onUpdateMaster('campusMaster', campuses.map((x) => x.id === c.id ? { ...x, active: x.active === false } : x), `Toggled campus ${c.name}`)}
                          className="text-[11px] font-semibold text-indigo-700 hover:underline"
                        >
                          {c.active === false ? 'Activate' : 'Deactivate'}
                        </button>
                      ) : <span className="text-[10px] text-slate-400">Read-only</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. CLASSES, SECTIONS & SUBJECTS */}
      {activeTab === 'classes' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className="xl:col-span-7 space-y-4">
            {canWrite && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (!canWrite) return
                const code = `${csGrade}${csSec}`
                const cObj = campuses.find((c) => c.name === csCampus)
                onUpdateMaster('classSections', [
                  ...classes,
                  { id: safeId(`CS-${code}`), grade: csGrade, sec: csSec, campus: csCampus, board: cObj?.board || 'CBSE', room: csRoom || 'TBD', capacity: Math.max(1, Number(csCap) || 40), classTeacher: csTeacher || 'Unassigned' },
                ], `Added class section ${code} (${csCampus}, ${cObj?.board || 'CBSE'})`)
                setCsRoom(''); setCsTeacher('')
              }}
              className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5 text-xs"
            >
              <p className="font-bold text-slate-900">Add Class / Section</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <select value={csGrade} onChange={(e) => setCsGrade(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2.5 py-2">{['Nursery','LKG','UKG','1','2','3','4','5','6','7','8','9','10','11','12'].map((g) => <option key={g}>{g}</option>)}</select>
                <select value={csSec} onChange={(e) => setCsSec(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2.5 py-2">{['A','B','C','D'].map((s) => <option key={s}>{s}</option>)}</select>
                <select value={csCampus} onChange={(e) => setCsCampus(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2.5 py-2">{campuses.map((c) => <option key={c.id}>{c.name}</option>)}</select>
                <input value={csRoom} onChange={(e) => setCsRoom(e.target.value)} placeholder="Room (e.g. B-205)" className="rounded-lg border border-slate-300 px-2.5 py-2" />
                <input type="number" value={csCap} onChange={(e) => setCsCap(e.target.value)} placeholder="Seat Cap" className="rounded-lg border border-slate-300 px-2.5 py-2 tabular-nums" />
                <input value={csTeacher} onChange={(e) => setCsTeacher(e.target.value)} placeholder="Class Teacher" className="rounded-lg border border-slate-300 px-2.5 py-2" />
              </div>
              <button type="submit" className="rounded-lg bg-indigo-700 px-4 py-2 font-bold text-white hover:bg-indigo-800">+ Add Section</button>
            </form>
            )}

            <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-200">
                  <tr><th className="px-4 py-2">Class</th><th className="px-4 py-2">Campus &amp; Room</th><th className="px-4 py-2">Class Teacher</th><th className="px-4 py-2 text-right">Enrolled / Cap</th><th className="px-4 py-2" /></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {classes.map((cs) => {
                    const csCampusId = (campuses.find((c) => c.name === cs.campus) || {}).id
                    const enrolled = state.students.filter((s) => s.active !== false && String(s.grade) === String(cs.grade) && s.sec === cs.sec && (!csCampusId || s.campus === csCampusId)).length
                    return (
                      <tr key={cs.id} className="hover:bg-slate-50">
                        <td className="px-4 py-2.5 font-bold text-slate-900">Grade {cs.grade}{cs.sec} <span className="text-[10px] font-normal text-slate-400">{cs.board}</span></td>
                        <td className="px-4 py-2.5">{cs.campus} · <span className="text-slate-500">{cs.room}</span></td>
                        <td className="px-4 py-2.5">{cs.classTeacher}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums"><strong className="text-indigo-800">{enrolled}</strong> / {cs.capacity}</td>
                        <td className="px-4 py-2.5 text-right">
                          {canWrite && (
                            <button aria-label={`Delete ${cs.grade}${cs.sec}`} onClick={() => { if (enrolled > 0) { onNotify && onNotify(`Cannot delete Grade ${cs.grade}${cs.sec}: ${enrolled} active student(s) enrolled.`); return } if (window.confirm(`Remove section ${cs.grade}${cs.sec} (${cs.campus})?`)) onUpdateMaster('classSections', classes.filter((x) => x.id !== cs.id), `Removed section ${cs.grade}${cs.sec}`) }} className="text-slate-400 hover:text-rose-700"><Trash2 className="h-3.5 w-3.5" /></button>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="xl:col-span-5 space-y-4">
            {canWrite && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (!canWrite || !sjName.trim()) return
                onUpdateMaster('subjectsMaster', [
                  ...subjects,
                  { id: `SUBJ-${Date.now()}`, name: sjName.trim(), code: (sjCode || sjName.slice(0, 4)).toUpperCase(), category: sjCat, maxMarks: 100 },
                ], `Added subject ${sjName.trim()} (live in Marks Grid!)`)
                setSjName(''); setSjCode('')
              }}
              className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5 text-xs"
            >
              <p className="font-bold text-slate-900">Subject Master <span className="text-[10px] font-normal text-emerald-700">(Live in Marks Grid!)</span></p>
              <div className="flex flex-wrap gap-2">
                <input required value={sjName} onChange={(e) => setSjName(e.target.value)} placeholder="e.g. Computer Science" className="flex-1 min-w-[140px] rounded-lg border border-slate-300 px-2.5 py-2" />
                <input value={sjCode} onChange={(e) => setSjCode(e.target.value)} placeholder="Code (CS)" className="w-24 rounded-lg border border-slate-300 px-2.5 py-2 font-mono uppercase" />
                <select value={sjCat} onChange={(e) => setSjCat(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2 py-2"><option>Core</option><option>Elective</option><option>Co-Scholastic</option></select>
                <button type="submit" className="rounded-lg bg-slate-900 px-3 py-2 font-bold text-white">+ Add</button>
              </div>
            </form>
            )}

            <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100 text-xs">
              {subjects.map((sj) => (
                <div key={sj.id} className="flex items-center justify-between px-4 py-2.5">
                  <div>
                    <strong className="text-slate-900">{sj.name}</strong>
                    <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-600">{sj.code}</span>
                    <span className="ml-1.5 text-[10px] text-slate-400">{sj.category} · /{sj.maxMarks}</span>
                  </div>
                  {canWrite && <button aria-label={`Remove ${sj.name}`} onClick={() => { if (window.confirm(`Remove subject "${sj.name}" from Marks Grid & Report Cards?`)) onUpdateMaster('subjectsMaster', subjects.filter((x) => x.id !== sj.id), `Removed subject ${sj.name}`) }} className="text-slate-400 hover:text-rose-700"><Trash2 className="h-3.5 w-3.5" /></button>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 3. FEE HEADS & BUS ZONES */}
      {activeTab === 'fees' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className="xl:col-span-8 space-y-4">
            {canWrite && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (!canWrite || !fhName.trim() || !Number(fhAmt)) return
                onUpdateMaster('feeHeads', [
                  ...feeHeads,
                  { id: `FH-${Date.now()}`, name: fhName.trim(), sacHsn: fhSac, gstClass: fhGst, entity: fhEntity, amount: Number(fhAmt), freq: fhFreq },
                ], `Added fee head ${fhName.trim()} (${formatINR(Number(fhAmt))})`)
                setFhName(''); setFhAmt('')
              }}
              className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5 text-xs"
            >
              <p className="font-bold text-slate-900 flex items-center gap-1.5"><IndianRupee className="h-4 w-4 text-indigo-700" /> Add Fee Head</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <input required value={fhName} onChange={(e) => setFhName(e.target.value)} placeholder="Head Name (e.g. Robotics Lab)" className="rounded-lg border border-slate-300 px-2.5 py-2" />
                <input value={fhSac} onChange={(e) => setFhSac(e.target.value)} placeholder="SAC / HSN" className="rounded-lg border border-slate-300 px-2.5 py-2 font-mono" />
                <select value={fhGst} onChange={(e) => setFhGst(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2 py-2"><option>Exempt (0%)</option><option>5% GST</option><option>12% GST</option><option>18% GST</option><option>Non-Taxable Liability</option></select>
                <select value={fhEntity} onChange={(e) => setFhEntity(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2 py-2"><option>Education Trust A/C</option><option>Infra Society A/C</option><option>Store Co. (GSTIN)</option></select>
                <input required type="number" value={fhAmt} onChange={(e) => setFhAmt(e.target.value)} placeholder="Amount (₹)" className="rounded-lg border border-slate-300 px-2.5 py-2 tabular-nums" />
                <select value={fhFreq} onChange={(e) => setFhFreq(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2 py-2"><option>Quarterly</option><option>Annual</option><option>Monthly</option><option>One-Time</option></select>
              </div>
              <button type="submit" disabled={!canWrite} className="rounded-lg bg-indigo-700 px-4 py-2 font-bold text-white disabled:opacity-40">+ Add Fee Head</button>
            </form>
            )}

            <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-200">
                  <tr><th className="px-4 py-2">Fee Head</th><th className="px-4 py-2">SAC / HSN</th><th className="px-4 py-2">Tax</th><th className="px-4 py-2">Bank Entity</th><th className="px-4 py-2 text-right">Amount</th><th className="px-4 py-2" /></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {feeHeads.map((f) => (
                    <tr key={f.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 font-semibold text-slate-900">{f.name}<span className="block text-[10px] text-slate-400 font-normal">{f.freq}</span></td>
                      <td className="px-4 py-2.5 font-mono text-[11px]">{f.sacHsn}</td>
                      <td className="px-4 py-2.5">{f.gstClass}</td>
                      <td className="px-4 py-2.5">{f.entity}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums font-bold">{formatINR(f.amount)}</td>
                      <td className="px-4 py-2.5 text-right">{canWrite && <button aria-label={`Delete ${f.name}`} onClick={() => { if (window.confirm(`Delete fee head "${f.name}"?`)) onUpdateMaster('feeHeads', feeHeads.filter((x) => x.id !== f.id), `Deleted fee head ${f.name}`) }} className="text-slate-400 hover:text-rose-700"><Trash2 className="h-3.5 w-3.5" /></button>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="xl:col-span-4 space-y-4">
            {canWrite && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (!canWrite || !zoneName.trim()) return
                onUpdateBusZones({ ...busZones, [zoneName.trim()]: Number(zoneAmt) || 0 })
                setZoneName(''); setZoneAmt('')
              }}
              className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5 text-xs"
            >
              <p className="font-bold text-slate-900">Bus Transport Zones <span className="text-[10px] font-normal text-emerald-700">(Live in Student Master)</span></p>
              <div className="flex gap-2">
                <input required value={zoneName} onChange={(e) => setZoneName(e.target.value)} placeholder="Zone D" className="flex-1 rounded-lg border border-slate-300 px-2.5 py-2" />
                <input required type="number" value={zoneAmt} onChange={(e) => setZoneAmt(e.target.value)} placeholder="₹/Qtr" className="w-24 rounded-lg border border-slate-300 px-2.5 py-2 tabular-nums" />
                <button type="submit" className="rounded-lg bg-slate-900 px-3 py-2 font-bold text-white">Save</button>
              </div>
            </form>
            )}

            <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100 text-xs">
              {Object.entries(busZones).map(([z, amt]) => (
                <div key={z} className="flex items-center justify-between px-4 py-2.5 gap-2">
                  <strong className="text-slate-900">{z}</strong>
                  <div className="flex items-center gap-2">
                    <span className="tabular-nums font-bold text-indigo-800">{formatINR(amt)} / Qtr</span>
                    {canWrite && z !== 'None' && (
                      <button
                        aria-label={`Delete ${z}`}
                        onClick={() => {
                          const used = state.students.some((s) => s.active !== false && s.busZone === z)
                          if (used) { onNotify && onNotify(`Cannot delete ${z}: active students are assigned.`); return }
                          if (window.confirm(`Remove bus zone ${z}?`)) {
                            const next = { ...busZones }
                            delete next[z]
                            onUpdateBusZones(next)
                          }
                        }}
                        className="text-slate-400 hover:text-rose-700"
                      ><Trash2 className="h-3.5 w-3.5" /></button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 4. BUS ROUTES & FLEET */}
      {activeTab === 'transport' && (
        <div className="space-y-4">
          {canWrite && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (!canWrite || !rtId.trim() || !rtName.trim()) return
              onUpdateMaster('routes', [
                ...routes,
                { id: rtId.trim().toUpperCase(), name: rtName.trim(), driver: rtDriver || 'TBD', vehicle: rtVehicle || 'MH-12-XX-0000', seats: rtSeats, eta: 'Scheduled', fcExpiry: rtFc, status: 'Healthy', safetyAlert: false },
              ], `Added bus route ${rtId.trim().toUpperCase()} (${rtName.trim()})`)
              setRtId(''); setRtName(''); setRtDriver(''); setRtVehicle('')
            }}
            className="rounded-xl border border-slate-200 bg-white p-4 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-xs"
          >
            <input required value={rtId} onChange={(e) => setRtId(e.target.value)} placeholder="Route ID (R-09)" className="rounded-lg border border-slate-300 px-2.5 py-2 uppercase" />
            <input required value={rtName} onChange={(e) => setRtName(e.target.value)} placeholder="Aundh → Campus" className="rounded-lg border border-slate-300 px-2.5 py-2" />
            <input value={rtDriver} onChange={(e) => setRtDriver(e.target.value)} placeholder="Driver Name" className="rounded-lg border border-slate-300 px-2.5 py-2" />
            <input value={rtVehicle} onChange={(e) => setRtVehicle(e.target.value)} placeholder="Vehicle Plate" className="rounded-lg border border-slate-300 px-2.5 py-2 uppercase font-mono" />
            <input type="date" value={rtFc} onChange={(e) => setRtFc(e.target.value)} className="rounded-lg border border-slate-300 px-2.5 py-2" />
            <button type="submit" className="rounded-lg bg-indigo-700 px-3 py-2 font-bold text-white">+ Add Route</button>
          </form>
          )}

          <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-200">
                <tr><th className="px-4 py-2.5">Route</th><th className="px-4 py-2.5">Vehicle Plate</th><th className="px-4 py-2.5">Driver</th><th className="px-4 py-2.5">Seats</th><th className="px-4 py-2.5">FC Expiry</th><th className="px-4 py-2.5" /></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {routes.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-bold">{r.id} <span className="font-normal text-slate-500">· {r.name}</span></td>
                    <td className="px-4 py-2.5 font-mono">{r.vehicle}</td>
                    <td className="px-4 py-2.5">{r.driver}</td>
                    <td className="px-4 py-2.5 tabular-nums">{r.seats}</td>
                    <td className="px-4 py-2.5">{r.fcExpiry}</td>
                    <td className="px-4 py-2.5 text-right">{canWrite && <button aria-label={`Delete ${r.id}`} onClick={() => { const used = state.students.some((s) => s.active !== false && s.busRoute === r.id); if (used) { onNotify && onNotify(`Cannot delete route ${r.id}: active students assigned.`); return } if (window.confirm(`Delete bus route ${r.id}?`)) onUpdateMaster('routes', routes.filter((x) => x.id !== r.id), `Removed bus route ${r.id}`) }} className="text-slate-400 hover:text-rose-700"><Trash2 className="h-3.5 w-3.5" /></button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. UNIFIED STAFF & HR MASTER */}
      {activeTab === 'staff' && (
        <div className="space-y-4">
          {canWrite && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (!canWrite || !stName.trim()) return
              if (stPan.trim() && !isValidPan(stPan)) { onNotify && onNotify('Invalid PAN format (expected e.g. ABCDE1234F).'); return }
              const calc = computePayrollRow({ basic: stBasic, hra: stHra, regime: 'New' })
              onUpdateMaster('staff', [
                { id: safeId('ST'), name: stName.trim(), role: stRole, regime: 'New', ...calc, pan: stPan.trim().toUpperCase() || '—', bankAcc: stBankAcc.trim() || '—', ifsc: stIfsc.trim().toUpperCase() || '—' },
                ...staff,
              ], `Added staff ${stName.trim()} (synced to Payroll!)`)
              setStName(''); setStPan(''); setStBankAcc(''); setStIfsc(''); setStHra('')
            }}
            className="rounded-xl border border-slate-200 bg-white p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs"
          >
            <input required value={stName} onChange={(e) => setStName(e.target.value)} placeholder="Staff Full Name" className="rounded-lg border border-slate-300 px-2.5 py-2" />
            <input value={stRole} onChange={(e) => setStRole(e.target.value)} placeholder="Designation" className="rounded-lg border border-slate-300 px-2.5 py-2" />
            <input type="number" value={stBasic} onChange={(e) => setStBasic(e.target.value)} placeholder="Basic (₹)" className="rounded-lg border border-slate-300 px-2.5 py-2 tabular-nums" />
            <input type="number" value={stHra} onChange={(e) => setStHra(e.target.value)} placeholder="HRA (blank = 40%)" className="rounded-lg border border-slate-300 px-2.5 py-2 tabular-nums" />
            <input value={stPan} onChange={(e) => setStPan(e.target.value)} placeholder="PAN (ABCDE1234F)" className="rounded-lg border border-slate-300 px-2.5 py-2 font-mono uppercase" />
            <input value={stBankAcc} onChange={(e) => setStBankAcc(e.target.value)} placeholder="Bank A/C No." className="rounded-lg border border-slate-300 px-2.5 py-2 font-mono" />
            <input value={stIfsc} onChange={(e) => setStIfsc(e.target.value)} placeholder="IFSC (HDFC0000123)" className="rounded-lg border border-slate-300 px-2.5 py-2 font-mono uppercase" />
            <button type="submit" className="rounded-lg bg-indigo-700 px-3 py-2 font-bold text-white">+ Add Staff</button>
          </form>
          )}

          <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-200">
                <tr><th className="px-4 py-2.5">Employee</th><th className="px-4 py-2.5">Designation</th><th className="px-4 py-2.5">PAN / Bank IFSC</th><th className="px-4 py-2.5">Regime</th><th className="px-4 py-2.5 text-right">Gross Pay</th><th className="px-4 py-2.5 text-right">EPF / ESI / PT</th><th className="px-4 py-2.5" /></tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {staff.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-bold text-slate-900">{p.name}<span className="block font-mono text-[10px] font-normal text-slate-400">{p.id}</span></td>
                    <td className="px-4 py-2.5">{p.role}</td>
                    <td className="px-4 py-2.5 font-mono text-[10px] text-slate-600">{p.pan || '—'}<span className="block text-slate-400">{p.bankAcc || '—'} · {p.ifsc || '—'}</span></td>
                    <td className="px-4 py-2.5">{p.regime}</td>
                    <td className="px-4 py-2.5 text-right font-semibold">{formatINR(p.basic + p.hra)}</td>
                    <td className="px-4 py-2.5 text-right text-slate-600">{formatINR(p.pf)} / {formatINR(p.esi)} / {formatINR(p.pt)}</td>
                    <td className="px-4 py-2.5 text-right">{canWrite && <button aria-label={`Remove ${p.name}`} onClick={() => { if (window.confirm(`Remove staff member "${p.name}" from master & payroll?`)) onUpdateMaster('staff', staff.filter((x) => x.id !== p.id), `Removed staff ${p.name}`) }} className="text-slate-400 hover:text-rose-700"><Trash2 className="h-3.5 w-3.5" /></button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 6. STORE SKUS & HSN */}
      {activeTab === 'store' && (
        <div className="space-y-4">
          {canWrite && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (!canWrite || !skuName.trim() || !Number(skuPrice)) return
              onUpdateMaster('storeSkus', [
                ...skus,
                { id: `SKU-${Date.now()}`, code: (skuCode || 'NEW-SKU').toUpperCase(), name: skuName.trim(), hsn: skuHsn, gstPct: Number(skuGst), price: Number(skuPrice), stock: Number(skuStock) || 0 },
              ], `Added Store SKU ${skuName.trim()} (HSN ${skuHsn}, ${skuGst}% GST)`)
              setSkuCode(''); setSkuName(''); setSkuPrice('')
            }}
            className="rounded-xl border border-slate-200 bg-white p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2 text-xs"
          >
            <input value={skuCode} onChange={(e) => setSkuCode(e.target.value)} placeholder="SKU Code" className="rounded-lg border border-slate-300 px-2.5 py-2 font-mono uppercase" />
            <input required value={skuName} onChange={(e) => setSkuName(e.target.value)} placeholder="Item Name" className="lg:col-span-2 rounded-lg border border-slate-300 px-2.5 py-2" />
            <input value={skuHsn} onChange={(e) => setSkuHsn(e.target.value)} placeholder="HSN (4901)" className="rounded-lg border border-slate-300 px-2.5 py-2 font-mono" />
            <select value={skuGst} onChange={(e) => setSkuGst(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2 py-2"><option value="0">0% (Books)</option><option value="5">5% GST</option><option value="12">12% GST</option><option value="18">18% GST</option></select>
            <input required type="number" value={skuPrice} onChange={(e) => setSkuPrice(e.target.value)} placeholder="Price ₹" className="rounded-lg border border-slate-300 px-2.5 py-2 tabular-nums" />
            <button type="submit" className="rounded-lg bg-indigo-700 px-3 py-2 font-bold text-white">+ Add SKU</button>
          </form>
          )}

          <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-200">
                <tr><th className="px-4 py-2.5">SKU</th><th className="px-4 py-2.5">Item Name</th><th className="px-4 py-2.5">HSN</th><th className="px-4 py-2.5">GST Rate</th><th className="px-4 py-2.5 text-right">Unit Price</th><th className="px-4 py-2.5 text-right">Stock</th><th className="px-4 py-2.5" /></tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {skus.map((k) => (
                  <tr key={k.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-mono text-[11px] text-slate-600">{k.code}</td>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">{k.name}</td>
                    <td className="px-4 py-2.5 font-mono">{k.hsn}</td>
                    <td className="px-4 py-2.5"><span className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${k.gstPct === 0 ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200'}`}>{k.gstPct === 0 ? '0% Exempt' : `${k.gstPct}% GST`}</span></td>
                    <td className="px-4 py-2.5 text-right font-bold">{formatINR(k.price)}</td>
                    <td className="px-4 py-2.5 text-right">{k.stock}</td>
                    <td className="px-4 py-2.5 text-right">{canWrite && <button aria-label={`Delete ${k.name}`} onClick={() => { if (window.confirm(`Remove SKU ${k.code}?`)) onUpdateMaster('storeSkus', skus.filter((x) => x.id !== k.id), `Removed SKU ${k.code}`) }} className="text-slate-400 hover:text-rose-700"><Trash2 className="h-3.5 w-3.5" /></button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 7. EXAM TERMS & SCALES */}
      {activeTab === 'exams' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className="xl:col-span-7 space-y-4">
            {canWrite && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (!canWrite || !exName.trim()) return
                onUpdateMaster('examTermsMaster', [
                  ...exams,
                  { id: `EX-${Date.now()}`, name: exName.trim(), board: exBoard, weightagePct: Number(exWt) || 0, maxMarks: 100, locked: false },
                ], `Added exam term ${exName.trim()}`)
                setExName('')
              }}
              className="rounded-xl border border-slate-200 bg-white p-4 flex flex-wrap gap-2 text-xs"
            >
              <input required value={exName} onChange={(e) => setExName(e.target.value)} placeholder="Term Name (e.g. Unit Test 2)" className="flex-1 min-w-[160px] rounded-lg border border-slate-300 px-2.5 py-2" />
              <select value={exBoard} onChange={(e) => setExBoard(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2.5 py-2"><option>All Boards</option><option>CBSE / ICSE</option><option>IB MYP</option></select>
              <input type="number" value={exWt} onChange={(e) => setExWt(e.target.value)} placeholder="Weight %" className="w-24 rounded-lg border border-slate-300 px-2.5 py-2 tabular-nums" />
              <button type="submit" className="rounded-lg bg-indigo-700 px-4 py-2 font-bold text-white">+ Add Term</button>
            </form>
            )}

            <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
              <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-200 bg-slate-50 text-xs">
                <span className="font-bold text-slate-700">Configured Exam Terms</span>
                <span className={`font-bold tabular-nums ${activeWeightSum === 100 ? 'text-emerald-700' : 'text-amber-700'}`}>Total Weightage: {activeWeightSum}% {activeWeightSum === 100 ? '✓' : '(should equal 100%)'}</span>
              </div>
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/60 text-[11px] uppercase text-slate-500 border-b border-slate-200">
                  <tr><th className="px-4 py-2">Term</th><th className="px-4 py-2">Board</th><th className="px-4 py-2 text-right">Weight %</th><th className="px-4 py-2">Status</th><th className="px-4 py-2" /></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {exams.map((ex) => (
                    <tr key={ex.id}>
                      <td className="px-4 py-2.5 font-bold text-slate-900">{ex.name}</td>
                      <td className="px-4 py-2.5">{ex.board}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums font-bold">{ex.weightagePct}%</td>
                      <td className="px-4 py-2.5">
                        <button disabled={!canWrite} onClick={() => { if (!canWrite) return; onUpdateMaster('examTermsMaster', exams.map((x) => x.id === ex.id ? { ...x, locked: !x.locked } : x), `${ex.locked ? 'Unlocked' : 'Locked'} term ${ex.name}`) }} className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold border disabled:opacity-60 ${ex.locked ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-slate-50 text-slate-700 border-slate-200'}`}>
                          {ex.locked ? <><Lock className="h-3 w-3" /> Locked</> : <><Unlock className="h-3 w-3" /> Open</>}
                        </button>
                      </td>
                      <td className="px-4 py-2.5 text-right">{canWrite && !ex.locked && <button aria-label={`Delete ${ex.name}`} onClick={() => { if (window.confirm(`Delete exam term ${ex.name}?`)) onUpdateMaster('examTermsMaster', exams.filter((x) => x.id !== ex.id), `Deleted term ${ex.name}`) }} className="text-slate-400 hover:text-rose-700"><Trash2 className="h-3.5 w-3.5" /></button>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="xl:col-span-5 rounded-xl border border-slate-200 bg-white p-4 space-y-3 text-xs h-fit">
            <h2 className="text-sm font-bold text-slate-900">Board Grading Scales</h2>
            {[
              ['CBSE (9-Point)', 'A1 (91–100) · A2 (81–90) · B1 (71–80) · B2 (61–70) · C1 (51–60) · C2 (≤50)'],
              ['ICSE', 'A+ (90–100) · A (80–89) · B+ (70–79) · B (60–69) · C (<60)'],
              ['IB MYP (1–7)', '7 (90–100) · 6 (82–89) · 5 (74–81) · 4 (64–73) · 3 (<64)'],
            ].map(([lbl, scale]) => (
              <div key={lbl} className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1">
                <p className="font-bold text-indigo-900">{lbl}</p>
                <p className="text-[11px] text-slate-600">{scale}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 8. USERS, ROLES & PERMISSIONS (RBAC) */}
      {activeTab === 'rbac' && (
        <div className="space-y-4">
          {canWrite && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (!canWrite || !uName.trim() || !uEmail.trim()) return
              onUpdateMaster('usersMaster', [
                { id: `USR-${Date.now().toString().slice(-4)}`, name: uName.trim(), email: uEmail.trim(), role: uRole, campus: uCampus, status: 'Invited', lastActive: 'Pending invite' },
                ...users,
              ], `Invited user ${uName.trim()} as ${uRole} (${uCampus})`)
              setUName(''); setUEmail('')
            }}
            className="rounded-xl border border-slate-200 bg-white p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 text-xs"
          >
            <input required value={uName} onChange={(e) => setUName(e.target.value)} placeholder="Full Name" className="rounded-lg border border-slate-300 px-2.5 py-2" />
            <input required value={uEmail} onChange={(e) => setUEmail(e.target.value)} placeholder="Email or +91 Mobile" className="rounded-lg border border-slate-300 px-2.5 py-2" />
            <select value={uRole} onChange={(e) => setURole(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2.5 py-2"><option>Trustee</option><option>Principal</option><option>Accountant</option><option>Counsellor</option><option>Teacher</option><option>Parent</option></select>
            <select value={uCampus} onChange={(e) => setUCampus(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2.5 py-2"><option>All Campuses</option>{campuses.map((c) => <option key={c.id}>{c.name}</option>)}</select>
            <button type="submit" className="rounded-lg bg-indigo-700 px-3 py-2 font-bold text-white">+ Invite User</button>
          </form>
          )}

          <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-200">
                <tr><th className="px-4 py-2.5">User</th><th className="px-4 py-2.5">Login</th><th className="px-4 py-2.5">Role</th><th className="px-4 py-2.5">Campus Scope</th><th className="px-4 py-2.5">Status</th><th className="px-4 py-2.5">Last Active</th><th className="px-4 py-2.5" /></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-bold text-slate-900">{u.name}</td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-slate-600">{u.email}</td>
                    <td className="px-4 py-2.5"><span className="rounded bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[10px] font-bold text-indigo-800">{u.role}</span></td>
                    <td className="px-4 py-2.5">{u.campus}</td>
                    <td className="px-4 py-2.5"><span className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${u.status === 'Active' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : u.status === 'Invited' ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>{u.status}</span></td>
                    <td className="px-4 py-2.5 text-slate-500">{u.lastActive}</td>
                    <td className="px-4 py-2.5 text-right">
                      {!canWrite ? (
                        <span className="text-[10px] text-slate-400">Read-only</span>
                      ) : u.id === 'USR-1' && u.role === 'Trustee' ? (
                        <span className="text-[10px] font-semibold text-emerald-700 inline-flex items-center gap-0.5"><ShieldCheck className="h-3 w-3" /> Protected</span>
                      ) : (
                        <button
                          onClick={() => onUpdateMaster('usersMaster', users.map((x) => x.id === u.id ? { ...x, status: x.status === 'Disabled' ? 'Active' : 'Disabled' } : x), `Toggled access for ${u.name}`)}
                          className="text-[11px] font-semibold text-indigo-700 hover:underline"
                        >
                          {u.status === 'Disabled' ? 'Enable' : 'Disable'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5 text-xs">
            <p className="font-bold text-slate-900 flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-emerald-600" /> Active RBAC Module Access Matrix</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {Object.entries(ROLE_MODULES).map(([roleKey, mods]) => (
                <div key={roleKey} className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1.5">
                  <p className="font-bold capitalize text-slate-900">{roleKey}</p>
                  <div className="flex flex-wrap gap-1">
                    {mods.map((m) => <span key={m} className="rounded bg-white border border-slate-200 px-1.5 py-0.5 text-[10px] font-medium text-slate-700">{m}</span>)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
