import React, { useState, useEffect, useCallback } from 'react'
import { Building2, Layers, Tags, Bus, Users, ShoppingBag, Award, UserCog, Lock, Unlock, Plus, ShieldCheck, Edit3, Trash2 } from 'lucide-react'
import { setupApi } from '../../api/setupApi'
import { academicsApi } from '../../api/academicsApi'
import { fmtINR } from '../../utils/formatters'

function ReadOnlyBanner({ ownerLabel }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-[11px] text-slate-600 flex items-center gap-2">
      <ShieldCheck className="h-4 w-4 text-slate-500 shrink-0" />
      <span><strong>Read-only view:</strong> Only <strong>{ownerLabel}</strong> can create, edit, or deactivate records on this master tab.</span>
    </div>
  )
}

const ROLE_OPTIONS = ['TEACHER', 'PRINCIPAL', 'ACCOUNTANT', 'COUNSELLOR', 'WELLBEING_COUNSELLOR', 'TRUSTEE', 'RBAC_ADMIN']

export default function LiveSetupViews({ activeTab = 'campuses', campusId, can, notify, fail }) {
  const [campuses, setCampuses] = useState([])
  const [subjects, setSubjects] = useState([])
  const [feeHeads, setFeeHeads] = useState([])
  const [busZones, setBusZones] = useState([])
  const [routes, setRoutes] = useState([])
  const [staff, setStaff] = useState([])
  const [storeSkus, setStoreSkus] = useState([])
  const [terms, setTerms] = useState([])
  const [scales, setScales] = useState([])
  const [users, setUsers] = useState([])

  const [subjForm, setSubjForm] = useState({ board: 'CBSE', code: '', name: '', category: 'CORE', maxMarks: 100 })
  const [feeForm, setFeeForm] = useState({ code: '', name: '', payoutEntity: 'TRUST', sacHsn: '999293', frequency: 'QUARTERLY', amountRupees: 5000, gstPct: 0 })
  const [zoneForm, setZoneForm] = useState({ code: '', name: '', quarterlyFeeRupees: 3500 })
  const [skuForm, setSkuForm] = useState({ skuCode: '', name: '', hsnCode: '4901', gstPct: 0, unitPriceRupees: 500, stockQty: 20, reorderThreshold: 10 })

  const emptyStaff = { employeeCode: '', fullName: '', designation: 'Teacher', department: 'Academics', panNo: '', bankAcEnc: '', ifscCode: '', taxRegime: 'NEW', basicRupees: 45000, hraRupees: 15000, userId: '' }
  const [staffForm, setStaffForm] = useState(emptyStaff)
  const [editingStaffId, setEditingStaffId] = useState(null)

  const emptyRoute = { routeCode: '', vehiclePlate: '', driverName: '', driverPhone: '', fcExpiry: '', seatCap: 40 }
  const [routeForm, setRouteForm] = useState(emptyRoute)
  const [editingRouteId, setEditingRouteId] = useState(null)

  const [campusForm, setCampusForm] = useState({ code: '', name: '', board: 'CBSE', seatCap: 600, trustBankName: '', trustIfsc: '' })

  const emptyTerm = { board: 'CBSE', code: '', name: '', weightagePct: 25, displayOrder: 1 }
  const [termForm, setTermForm] = useState(emptyTerm)
  const [editingTermId, setEditingTermId] = useState(null)
  const [scaleForm, setScaleForm] = useState({ board: 'CBSE', gradeCode: '', minPct: 0, maxPct: 100, gradePoint: 10, descriptor: '', displayOrder: 1 })

  const [userForm, setUserForm] = useState({ fullName: '', email: '', phone: '', roleCode: 'TEACHER' })
  const [createdCred, setCreatedCred] = useState(null)

  const loadTab = useCallback(async (tab) => {
    try {
      if (tab === 'campuses' && (can('SETUP_CAMPUSES_WRITE') || can('FINANCE_READ') || can('SETUP_ADMIN') || can('TRUST_COMMAND'))) setCampuses(await setupApi.listCampuses())
      if (tab === 'classes' && (can('SETUP_CLASSES_WRITE') || can('MARKS_READ') || can('SETUP_ADMIN'))) setSubjects(await setupApi.listSubjects())
      if (tab === 'fees' && (can('SETUP_FEES_WRITE') || can('FINANCE_READ') || can('SETUP_ADMIN'))) {
        const [f, z] = await Promise.all([setupApi.listFeeHeads(), setupApi.listBusZones()])
        setFeeHeads(f || []); setBusZones(z || [])
      }
      if (tab === 'transport' && (can('SETUP_TRANSPORT_WRITE') || can('OPS_TRANSPORT') || can('SETUP_ADMIN'))) setRoutes(await setupApi.listRoutes())
      if (tab === 'staff' && can('SETUP_READ')) {
        const [st, us] = await Promise.all([
          setupApi.listStaff(),
          (can('SETUP_USERS_WRITE') || can('SETUP_ADMIN')) ? setupApi.listUsers().catch(() => []) : Promise.resolve([]),
        ])
        setStaff(st || [])
        if (us?.length) setUsers(us)
      }
      if (tab === 'store' && (can('SETUP_STORE_WRITE') || can('FINANCE_READ') || can('SETUP_ADMIN'))) setStoreSkus(await setupApi.listStoreSkus())
      if (tab === 'exams' && (can('SETUP_EXAMS_WRITE') || can('MARKS_READ') || can('SETUP_ADMIN'))) {
        const [t, g] = await Promise.all([setupApi.listExamTerms(), setupApi.listGradingScales().catch(() => [])])
        setTerms(Array.isArray(t) ? t : (t?.terms || []))
        setScales(g || [])
      }
      if (tab === 'rbac' && (can('SETUP_USERS_WRITE') || can('SETUP_ADMIN'))) setUsers(await setupApi.listUsers())
    } catch (err) { fail(err) }
  }, [can, fail])

  useEffect(() => { loadTab(activeTab) }, [activeTab])

  const meta = {
    campuses: ['Campuses & Banks', Building2, 'Trust vs Store segregated bank accounts & branch capacity'],
    classes: ['Classes & Subjects', Layers, 'Dynamic CBSE/ICSE/IB subject master synced to Marks Grid & HPC'],
    fees: ['Fee Heads & Zones', Tags, 'SAC/HSN tax slabs, payout entity split & transport zone tariffs'],
    transport: ['Bus Routes & Fleet', Bus, 'Active vehicle plates, drivers, seat caps & FC expiry tracking'],
    staff: ['Staff & HR Master', Users, 'Employee codes, departments, tax regimes & payroll bank linkage'],
    store: ['Store SKUs & HSN', ShoppingBag, '0% Textbooks (HSN 4901), 5%/12% uniforms & stationery inventory'],
    exams: ['Exam Terms & Scales', Award, 'Term weightages, grading bands & server-enforced Marks Grid locks'],
    rbac: ['Users & Permissions', UserCog, 'Role-based access directory, invitations & instant deactivation'],
  }
  const [title, Icon, desc] = meta[activeTab] || meta.campuses

  const scalesByBoard = scales.reduce((acc, g) => {
    acc[g.board] = acc[g.board] || []
    acc[g.board].push(g)
    return acc
  }, {})

  return (
    <div className="space-y-4 text-xs">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2"><Icon className="h-5 w-5 text-indigo-700" /> {title}</h1>
        <p className="text-xs text-slate-500">{desc} · Role-based access &amp; approval controls</p>
      </div>

      {/* 1. CAMPUSES */}
      {activeTab === 'campuses' && (
        <div className="space-y-3">
          {!can('SETUP_CAMPUSES_WRITE') && <ReadOnlyBanner ownerLabel="Trustee or RBAC Admin" />}
          {can('SETUP_CAMPUSES_WRITE') && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-wrap gap-2">
              <input value={campusForm.code} onChange={(e) => setCampusForm({ ...campusForm, code: e.target.value.toUpperCase() })} placeholder="CODE" className="w-20 rounded-lg border px-2 py-1.5" />
              <input value={campusForm.name} onChange={(e) => setCampusForm({ ...campusForm, name: e.target.value })} placeholder="Campus name" className="flex-1 min-w-[140px] rounded-lg border px-2.5 py-1.5" />
              <select value={campusForm.board} onChange={(e) => setCampusForm({ ...campusForm, board: e.target.value })} className="rounded-lg border bg-white px-2 py-1.5"><option>CBSE</option><option>ICSE</option><option>IB</option></select>
              <input type="number" min="1" value={campusForm.seatCap} onChange={(e) => setCampusForm({ ...campusForm, seatCap: Number(e.target.value) })} className="w-20 rounded-lg border px-2 py-1.5" placeholder="Seats" />
              <button onClick={async () => { try { await setupApi.saveCampus(campusForm); notify('Campus saved!'); setCampusForm({ code: '', name: '', board: 'CBSE', seatCap: 600, trustBankName: '', trustIfsc: '' }); loadTab('campuses') } catch (e) { fail(e) } }} className="rounded-lg bg-indigo-700 text-white px-3 py-1.5 font-bold">Save Campus</button>
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {campuses.map((c) => (
              <div key={c.id} className="rounded-xl border border-slate-200 bg-white p-4 space-y-1.5">
                <div className="flex justify-between"><strong>{c.name}</strong><span className="rounded-full bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[10px] font-bold text-indigo-800">{c.board}</span></div>
                <p className="text-slate-500">Code: {c.code} · Seats: {c.enrolled}/{c.seatCap}</p>
                {c.trustBankName && <p className="text-[11px] text-slate-600">Trust Bank: {c.trustBankName} ({c.trustIfsc || '—'})</p>}
                {c.storeBankName && <p className="text-[11px] text-slate-600">Store Bank: {c.storeBankName} ({c.storeIfsc || '—'})</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. CLASSES & SUBJECTS */}
      {activeTab === 'classes' && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
          {!can('SETUP_CLASSES_WRITE') && <ReadOnlyBanner ownerLabel="Principal, Trustee, or RBAC Admin" />}
          {can('SETUP_CLASSES_WRITE') && (
            <div className="flex flex-wrap gap-2">
              <select value={subjForm.board} onChange={(e) => setSubjForm({ ...subjForm, board: e.target.value })} className="rounded-lg border bg-white px-2 py-1.5"><option>CBSE</option><option>ICSE</option><option>IB</option></select>
              <input value={subjForm.code} onChange={(e) => setSubjForm({ ...subjForm, code: e.target.value.toUpperCase() })} placeholder="Code (PHY)" className="w-24 rounded-lg border px-2.5 py-1.5" />
              <input value={subjForm.name} onChange={(e) => setSubjForm({ ...subjForm, name: e.target.value })} placeholder="Subject name" className="flex-1 rounded-lg border px-3 py-1.5 min-w-[140px]" />
              <input type="number" min="1" value={subjForm.maxMarks} onChange={(e) => setSubjForm({ ...subjForm, maxMarks: Number(e.target.value) })} className="w-20 rounded-lg border px-2 py-1.5" />
              <button onClick={async () => { try { await setupApi.createSubject(subjForm); notify('Subject added!'); setSubjForm({ ...subjForm, code: '', name: '' }); loadTab('classes') } catch (e) { fail(e) } }} className="rounded-lg bg-indigo-700 text-white px-3 py-1.5 font-bold inline-flex items-center gap-1"><Plus className="h-3.5 w-3.5" /> Add</button>
            </div>
          )}
          <div className="divide-y">{subjects.map((s) => <div key={s.id} className="py-2 flex justify-between"><span><strong>{s.name}</strong> ({s.code} · {s.board})</span><span>Max {s.maxMarks} · {s.category}</span></div>)}</div>
        </div>
      )}

      {/* 3. FEE HEADS & BUS ZONES (QLV2-179) */}
      {activeTab === 'fees' && (
        <div className="space-y-4">
          {!can('SETUP_FEES_WRITE') && <ReadOnlyBanner ownerLabel="Accountant, Trustee, or RBAC Admin" />}
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            {can('SETUP_FEES_WRITE') && (
              <div className="flex flex-wrap gap-2">
                <input value={feeForm.code} onChange={(e) => setFeeForm({ ...feeForm, code: e.target.value.toUpperCase() })} placeholder="Code" className="w-24 rounded-lg border px-2 py-1.5" />
                <input value={feeForm.name} onChange={(e) => setFeeForm({ ...feeForm, name: e.target.value })} placeholder="Fee head name" className="flex-1 rounded-lg border px-3 py-1.5 min-w-[140px]" />
                <label className="inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 bg-white">
                  <span className="text-slate-500">₹</span>
                  <input type="number" min="0" value={feeForm.amountRupees} onChange={(e) => setFeeForm({ ...feeForm, amountRupees: Number(e.target.value) })} placeholder="Amount (₹)" className="w-24 outline-none tabular-nums" />
                </label>
                <button onClick={async () => { try { await setupApi.createFeeHead({ code: feeForm.code, name: feeForm.name, payoutEntity: feeForm.payoutEntity, sacHsn: feeForm.sacHsn, frequency: feeForm.frequency, amountPaise: Math.round(Number(feeForm.amountRupees || 0) * 100), gstPct: feeForm.gstPct }); notify('Fee head created!'); setFeeForm({ ...feeForm, code: '', name: '' }); loadTab('fees') } catch (e) { fail(e) } }} className="rounded-lg bg-indigo-700 text-white px-3 py-1.5 font-bold">Add Head</button>
              </div>
            )}
            <div className="divide-y">{feeHeads.map((f) => <div key={f.id} className="py-2 flex justify-between"><span><strong>{f.name}</strong> ({f.payoutEntity} · SAC {f.sacHsn})</span><strong className="tabular-nums">{fmtINR(f.amountPaise)}</strong></div>)}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
            <h3 className="font-bold">Bus Zones ({busZones.length})</h3>
            {can('SETUP_FEES_WRITE') && (
              <div className="flex flex-wrap gap-2">
                <input value={zoneForm.code} onChange={(e) => setZoneForm({ ...zoneForm, code: e.target.value.toUpperCase() })} placeholder="Z4" className="w-20 rounded-lg border px-2 py-1.5" />
                <input value={zoneForm.name} onChange={(e) => setZoneForm({ ...zoneForm, name: e.target.value })} placeholder="Zone name (e.g. 10–15 km)" className="flex-1 min-w-[140px] rounded-lg border px-2.5 py-1.5" />
                <label className="inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 bg-white">
                  <span className="text-slate-500">₹/qtr</span>
                  <input type="number" min="0" value={zoneForm.quarterlyFeeRupees} onChange={(e) => setZoneForm({ ...zoneForm, quarterlyFeeRupees: Number(e.target.value) })} className="w-20 outline-none tabular-nums" />
                </label>
                <button
                  onClick={async () => {
                    try {
                      await setupApi.createBusZone({ code: zoneForm.code, name: zoneForm.name, quarterlyFeePaise: Math.round(Number(zoneForm.quarterlyFeeRupees || 0) * 100) })
                      notify('Bus zone added!')
                      setZoneForm({ code: '', name: '', quarterlyFeeRupees: 3500 })
                      loadTab('fees')
                    } catch (e) { fail(e) }
                  }}
                  className="rounded-lg bg-indigo-700 text-white px-3 py-1.5 font-bold"
                >
                  Add Zone
                </button>
              </div>
            )}
            {busZones.map((z) => <div key={z.id} className="border-b py-1.5 flex justify-between"><span>{z.name} ({z.code})</span><strong>{fmtINR(z.quarterlyFeePaise)}/qtr</strong></div>)}
          </div>
        </div>
      )}

      {/* 4. BUS ROUTES & FLEET (QLV2-177) */}
      {activeTab === 'transport' && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
          {!can('SETUP_TRANSPORT_WRITE') && <ReadOnlyBanner ownerLabel="Trustee or RBAC Admin" />}
          {can('SETUP_TRANSPORT_WRITE') && (
            <div className="grid grid-cols-2 md:grid-cols-6 gap-2">
              <input value={routeForm.routeCode} disabled={!!editingRouteId} onChange={(e) => setRouteForm({ ...routeForm, routeCode: e.target.value.toUpperCase() })} placeholder="Route (R-05)" className="rounded-lg border px-2 py-1.5 disabled:bg-slate-50" />
              <input value={routeForm.vehiclePlate} onChange={(e) => setRouteForm({ ...routeForm, vehiclePlate: e.target.value.toUpperCase() })} placeholder="Plate (MH12...)" className="rounded-lg border px-2 py-1.5" />
              <input value={routeForm.driverName} onChange={(e) => setRouteForm({ ...routeForm, driverName: e.target.value })} placeholder="Driver name" className="rounded-lg border px-2 py-1.5" />
              <input value={routeForm.driverPhone} onChange={(e) => setRouteForm({ ...routeForm, driverPhone: e.target.value })} placeholder="Phone (+91...)" className="rounded-lg border px-2 py-1.5" />
              <input type="date" aria-label="FC Expiry Date" value={routeForm.fcExpiry} onChange={(e) => setRouteForm({ ...routeForm, fcExpiry: e.target.value })} title="Fitness Certificate expiry" className="rounded-lg border px-2 py-1.5" />
              <div className="flex gap-1.5">
                <input type="number" min="1" aria-label="Seat capacity" value={routeForm.seatCap} onChange={(e) => setRouteForm({ ...routeForm, seatCap: Number(e.target.value) })} placeholder="Seats" className="w-16 rounded-lg border px-2 py-1.5" />
                <button
                  onClick={async () => {
                    if (!routeForm.routeCode.trim() || !routeForm.vehiclePlate.trim() || !routeForm.driverName.trim() || !routeForm.driverPhone.trim() || !routeForm.fcExpiry) {
                      return fail(new Error('All route fields (including driver phone & FC expiry) are required.'))
                    }
                    try {
                      if (editingRouteId) {
                        await setupApi.updateRoute(editingRouteId, { ...routeForm, campusId })
                        notify(`Route ${routeForm.routeCode} updated!`)
                      } else {
                        await setupApi.createRoute({ ...routeForm, campusId })
                        notify('Route created!')
                      }
                      setRouteForm(emptyRoute); setEditingRouteId(null); loadTab('transport')
                    } catch (e) { fail(e) }
                  }}
                  className="flex-1 rounded-lg bg-indigo-700 text-white px-2.5 py-1.5 font-bold"
                >
                  {editingRouteId ? 'Save' : 'Add'}
                </button>
                {editingRouteId && <button type="button" onClick={() => { setRouteForm(emptyRoute); setEditingRouteId(null) }} className="rounded-lg border px-2 py-1.5">Cancel</button>}
              </div>
            </div>
          )}
          <div className="divide-y">{routes.map((r) => (
            <div key={r.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
              <span><strong>{r.routeCode}</strong> · {r.vehiclePlate} · {r.driverName} ({r.driverPhone})</span>
              <div className="flex items-center gap-2">
                <span className="tabular-nums text-slate-600">FC {r.fcExpiry} · {r.activeStudents ?? 0}/{r.seatCap} seats</span>
                {can('SETUP_TRANSPORT_WRITE') && (
                  <>
                    <button type="button" onClick={() => { setEditingRouteId(r.id); setRouteForm({ routeCode: r.routeCode, vehiclePlate: r.vehiclePlate, driverName: r.driverName, driverPhone: r.driverPhone, fcExpiry: r.fcExpiry, seatCap: r.seatCap }) }} className="rounded border px-2 py-0.5 font-semibold inline-flex items-center gap-1 hover:bg-slate-50"><Edit3 className="h-3 w-3" /> Edit</button>
                    <button type="button" onClick={async () => { if (!window.confirm(`Deactivate route ${r.routeCode}?`)) return; try { await setupApi.deactivateRoute(r.id); notify(`Deactivated ${r.routeCode}`); loadTab('transport') } catch (e) { fail(e) } }} className="rounded border border-rose-200 bg-rose-50 text-rose-700 px-2 py-0.5 font-semibold inline-flex items-center gap-1"><Trash2 className="h-3 w-3" /> Deactivate</button>
                  </>
                )}
              </div>
            </div>
          ))}</div>
        </div>
      )}

      {/* 5. STAFF & HR MASTER — ZERO HARDCODED DUMMY PAN/IFSC/BANK (QLV2-176) */}
      {activeTab === 'staff' && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
          {!can('SETUP_STAFF_WRITE') && <ReadOnlyBanner ownerLabel="Trustee or RBAC Admin" />}
          {can('SETUP_STAFF_WRITE') && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
              <p className="font-bold text-slate-800">{editingStaffId ? 'Edit Staff Profile' : 'Add Staff Profile (real statutory fields — zero dummy defaults)'}</p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                <input value={staffForm.employeeCode} disabled={!!editingStaffId} onChange={(e) => setStaffForm({ ...staffForm, employeeCode: e.target.value.toUpperCase() })} placeholder="EMP-101 *" className="rounded-lg border bg-white px-2 py-1.5 disabled:bg-slate-100" />
                <input value={staffForm.fullName} onChange={(e) => setStaffForm({ ...staffForm, fullName: e.target.value })} placeholder="Full name *" className="rounded-lg border bg-white px-2 py-1.5" />
                <input value={staffForm.designation} onChange={(e) => setStaffForm({ ...staffForm, designation: e.target.value })} placeholder="Designation *" className="rounded-lg border bg-white px-2 py-1.5" />
                <input value={staffForm.department} onChange={(e) => setStaffForm({ ...staffForm, department: e.target.value })} placeholder="Department *" className="rounded-lg border bg-white px-2 py-1.5" />
                <input value={staffForm.panNo} onChange={(e) => setStaffForm({ ...staffForm, panNo: e.target.value.toUpperCase() })} placeholder="PAN (ABCDE1234F)" maxLength={10} className="rounded-lg border bg-white px-2 py-1.5" />
                <input value={staffForm.ifscCode} onChange={(e) => setStaffForm({ ...staffForm, ifscCode: e.target.value.toUpperCase() })} placeholder="IFSC (HDFC0001234)" maxLength={11} className="rounded-lg border bg-white px-2 py-1.5" />
                <input value={staffForm.bankAcEnc} onChange={(e) => setStaffForm({ ...staffForm, bankAcEnc: e.target.value })} placeholder="Bank A/C (encrypted ref)" className="rounded-lg border bg-white px-2 py-1.5" />
                <select value={staffForm.taxRegime} onChange={(e) => setStaffForm({ ...staffForm, taxRegime: e.target.value })} className="rounded-lg border bg-white px-2 py-1.5"><option value="NEW">New Tax Regime</option><option value="OLD">Old Tax Regime</option></select>
                <label className="inline-flex items-center gap-1 rounded-lg border bg-white px-2 py-1.5"><span className="text-slate-500">Basic ₹</span><input type="number" min="0" value={staffForm.basicRupees} onChange={(e) => setStaffForm({ ...staffForm, basicRupees: Number(e.target.value) })} className="w-full outline-none tabular-nums" /></label>
                <label className="inline-flex items-center gap-1 rounded-lg border bg-white px-2 py-1.5"><span className="text-slate-500">HRA ₹</span><input type="number" min="0" value={staffForm.hraRupees} onChange={(e) => setStaffForm({ ...staffForm, hraRupees: Number(e.target.value) })} className="w-full outline-none tabular-nums" /></label>
                <select aria-label="Link login user" value={staffForm.userId} onChange={(e) => setStaffForm({ ...staffForm, userId: e.target.value })} className="rounded-lg border bg-white px-2 py-1.5">
                  <option value="">No login link (optional)</option>
                  {users.map((u) => <option key={u.id} value={u.id}>{u.fullName} ({u.role})</option>)}
                </select>
                <div className="flex gap-1.5">
                  <button
                    onClick={async () => {
                      if (!staffForm.employeeCode.trim() || !staffForm.fullName.trim() || !staffForm.designation.trim() || !staffForm.department.trim()) {
                        return fail(new Error('Employee code, full name, designation, and department are required.'))
                      }
                      const payload = {
                        campusId,
                        employeeCode: staffForm.employeeCode,
                        fullName: staffForm.fullName,
                        designation: staffForm.designation,
                        department: staffForm.department,
                        panNo: staffForm.panNo || null,
                        bankAcEnc: staffForm.bankAcEnc || null,
                        ifscCode: staffForm.ifscCode || null,
                        taxRegime: staffForm.taxRegime,
                        basicPaise: Math.round(Number(staffForm.basicRupees || 0) * 100),
                        hraPaise: Math.round(Number(staffForm.hraRupees || 0) * 100),
                        userId: staffForm.userId || null,
                      }
                      try {
                        if (editingStaffId) {
                          await setupApi.updateStaff(editingStaffId, payload)
                          notify(`Updated ${staffForm.fullName}!`)
                        } else {
                          await setupApi.createStaff(payload)
                          notify('Staff profile created!')
                        }
                        setStaffForm(emptyStaff); setEditingStaffId(null); loadTab('staff')
                      } catch (e) { fail(e) }
                    }}
                    className="flex-1 rounded-lg bg-indigo-700 text-white px-3 py-1.5 font-bold"
                  >
                    {editingStaffId ? 'Save Changes' : 'Add Staff'}
                  </button>
                  {editingStaffId && <button type="button" onClick={() => { setStaffForm(emptyStaff); setEditingStaffId(null) }} className="rounded-lg border bg-white px-2.5 py-1.5">Cancel</button>}
                </div>
              </div>
            </div>
          )}
          {staff.length === 0 ? <p className="text-slate-400">No staff profiles created yet.</p> : (
            <div className="divide-y">{staff.map((s) => (
              <div key={s.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                <span><strong>{s.fullName}</strong> ({s.employeeCode} · {s.designation})</span>
                <div className="flex items-center gap-2">
                  <span className="text-slate-600">{s.department}{s.taxRegime ? ` · ${s.taxRegime}` : ''}{s.panNo ? ` · PAN ${s.panNo}` : ''}</span>
                  {can('SETUP_STAFF_WRITE') && (
                    <>
                      <button type="button" onClick={() => { setEditingStaffId(s.id); setStaffForm({ employeeCode: s.employeeCode, fullName: s.fullName, designation: s.designation, department: s.department, panNo: s.panNo || '', bankAcEnc: '', ifscCode: s.ifscCode || '', taxRegime: s.taxRegime || 'NEW', basicRupees: s.basicPaise != null ? Math.round(s.basicPaise / 100) : 0, hraRupees: s.hraPaise != null ? Math.round(s.hraPaise / 100) : 0, userId: s.userId || '' }) }} className="rounded border px-2 py-0.5 font-semibold inline-flex items-center gap-1 hover:bg-slate-50"><Edit3 className="h-3 w-3" /> Edit</button>
                      <button type="button" onClick={async () => { if (!window.confirm(`Deactivate staff profile ${s.fullName}?`)) return; try { await setupApi.deactivateStaff(s.id); notify(`Deactivated ${s.fullName}`); loadTab('staff') } catch (e) { fail(e) } }} className="rounded border border-rose-200 bg-rose-50 text-rose-700 px-2 py-0.5 font-semibold">Deactivate</button>
                    </>
                  )}
                </div>
              </div>
            ))}</div>
          )}
        </div>
      )}

      {/* 6. STORE SKUs */}
      {activeTab === 'store' && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
          {!can('SETUP_STORE_WRITE') && <ReadOnlyBanner ownerLabel="Accountant, Trustee, or RBAC Admin" />}
          {can('SETUP_STORE_WRITE') && (
            <div className="flex flex-wrap gap-2">
              <input value={skuForm.skuCode} onChange={(e) => setSkuForm({ ...skuForm, skuCode: e.target.value.toUpperCase() })} placeholder="SKU" className="w-24 rounded-lg border px-2 py-1.5" />
              <input value={skuForm.name} onChange={(e) => setSkuForm({ ...skuForm, name: e.target.value })} placeholder="Item name" className="flex-1 rounded-lg border px-3 py-1.5 min-w-[140px]" />
              <input value={skuForm.hsnCode} onChange={(e) => setSkuForm({ ...skuForm, hsnCode: e.target.value })} placeholder="HSN" className="w-20 rounded-lg border px-2 py-1.5" />
              <label className="inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 bg-white">
                <span className="text-slate-500">₹</span>
                <input type="number" min="0" value={skuForm.unitPriceRupees} onChange={(e) => setSkuForm({ ...skuForm, unitPriceRupees: Number(e.target.value) })} className="w-20 outline-none tabular-nums" />
              </label>
              <select value={skuForm.gstPct} onChange={(e) => setSkuForm({ ...skuForm, gstPct: Number(e.target.value) })} className="rounded-lg border bg-white px-2 py-1.5"><option value={0}>0%</option><option value={5}>5%</option><option value={12}>12%</option><option value={18}>18%</option></select>
              <span className="self-center text-[11px] font-semibold text-slate-600 tabular-nums">
                Incl. GST: <strong className="text-indigo-800">{fmtINR(Math.round(Number(skuForm.unitPriceRupees || 0) * 100 * (1 + Number(skuForm.gstPct || 0) / 100)))}</strong>
              </span>
              <button onClick={async () => { try { await setupApi.createStoreSku({ skuCode: skuForm.skuCode, name: skuForm.name, hsnCode: skuForm.hsnCode, gstPct: skuForm.gstPct, unitPricePaise: Math.round(Number(skuForm.unitPriceRupees || 0) * 100), stockQty: skuForm.stockQty, reorderThreshold: skuForm.reorderThreshold }); notify('SKU created!'); setSkuForm({ ...skuForm, skuCode: '', name: '' }); loadTab('store') } catch (e) { fail(e) } }} className="rounded-lg bg-indigo-700 text-white px-3 py-1.5 font-bold">Add SKU</button>
            </div>
          )}
          <div className="divide-y">{storeSkus.map((k) => {
            const low = Number(k.stockQty ?? 0) <= Number(k.reorderThreshold ?? 0)
            return (
              <div key={k.id} className="py-2 flex items-center justify-between gap-2">
                <span className="flex flex-wrap items-center gap-1.5">
                  <strong>{k.name}</strong> (HSN {k.hsnCode} · {k.gstPct}% GST)
                  {low && <span className="rounded-full bg-rose-50 border border-rose-200 px-2 py-0.5 text-[10px] font-bold text-rose-700">Low Stock</span>}
                </span>
                <span className={`tabular-nums ${low ? 'text-rose-700 font-bold' : ''}`}><strong>{fmtINR(k.unitPricePaise)}</strong> · {k.stockQty} in stock</span>
              </div>
            )
          })}</div>
        </div>
      )}

      {/* 7. EXAM TERMS & LIVE DB GRADING SCALES (QLV2-175) */}
      {activeTab === 'exams' && (
        <div className="space-y-4">
          {!can('SETUP_EXAMS_WRITE') && <ReadOnlyBanner ownerLabel="Principal, Trustee, or RBAC Admin" />}
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            {can('SETUP_EXAMS_WRITE') && (
              <div className="flex flex-wrap gap-2">
                <select value={termForm.board} disabled={!!editingTermId} onChange={(e) => setTermForm({ ...termForm, board: e.target.value })} className="rounded-lg border bg-white px-2 py-1.5 disabled:bg-slate-50"><option>CBSE</option><option>ICSE</option><option>IB</option></select>
                <input value={termForm.code} disabled={!!editingTermId} onChange={(e) => setTermForm({ ...termForm, code: e.target.value.toUpperCase() })} placeholder="Code (PT2)" className="w-24 rounded-lg border px-2 py-1.5 disabled:bg-slate-50" />
                <input value={termForm.name} onChange={(e) => setTermForm({ ...termForm, name: e.target.value })} placeholder="Term name" className="flex-1 min-w-[140px] rounded-lg border px-2.5 py-1.5" />
                <label className="inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 bg-white"><span className="text-slate-500">Wt %</span><input type="number" min="1" max="100" value={termForm.weightagePct} onChange={(e) => setTermForm({ ...termForm, weightagePct: Number(e.target.value) })} className="w-14 outline-none tabular-nums" /></label>
                <input type="number" min="1" aria-label="Display order" value={termForm.displayOrder} onChange={(e) => setTermForm({ ...termForm, displayOrder: Number(e.target.value) })} className="w-14 rounded-lg border px-2 py-1.5" title="Display order" />
                <button
                  onClick={async () => {
                    try {
                      if (editingTermId) {
                        await setupApi.updateExamTerm(editingTermId, termForm)
                        notify('Exam term updated!')
                      } else {
                        await setupApi.createExamTerm(termForm)
                        notify('Exam term created!')
                      }
                      setTermForm(emptyTerm); setEditingTermId(null); loadTab('exams')
                    } catch (e) { fail(e) }
                  }}
                  className="rounded-lg bg-indigo-700 text-white px-3 py-1.5 font-bold"
                >
                  {editingTermId ? 'Save Term' : 'Add Term'}
                </button>
                {editingTermId && <button type="button" onClick={() => { setTermForm(emptyTerm); setEditingTermId(null) }} className="rounded-lg border px-2 py-1.5">Cancel</button>}
              </div>
            )}
            <div className="divide-y">
              {terms.map((t) => (
                <div key={t.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                  <span><strong>{t.name}</strong> ({t.board} · {t.code} · {t.weightagePct}%) · <span className={t.locked ? 'text-rose-700 font-bold' : 'text-emerald-700 font-semibold'}>{t.locked ? 'LOCKED' : 'OPEN'}</span></span>
                  <div className="flex items-center gap-1.5">
                    {can('SETUP_EXAMS_WRITE') && !t.locked && (
                      <>
                        <button type="button" onClick={() => { setEditingTermId(t.id); setTermForm({ board: t.board, code: t.code, name: t.name, weightagePct: Number(t.weightagePct), displayOrder: t.displayOrder || 1 }) }} className="rounded border px-2 py-1 font-semibold inline-flex items-center gap-1 hover:bg-slate-50"><Edit3 className="h-3 w-3" /> Edit</button>
                        <button type="button" onClick={async () => { if (!window.confirm(`Deactivate ${t.name}?`)) return; try { await setupApi.deactivateExamTerm(t.id); notify(`Deactivated ${t.name}`); loadTab('exams') } catch (e) { fail(e) } }} className="rounded border border-rose-200 bg-rose-50 text-rose-700 px-2 py-1 font-semibold">Delete</button>
                      </>
                    )}
                    {can('MARKS_LOCK') && (
                      <button onClick={async () => { try { t.locked ? await academicsApi.unlockTerm(t.id, 'Setup audit unlock') : await academicsApi.lockTerm(t.id); notify(`Updated lock for ${t.name}`); loadTab('exams') } catch (e) { fail(e) } }} className="rounded border px-2.5 py-1 font-semibold inline-flex items-center gap-1 hover:bg-slate-50">
                        {t.locked ? <><Unlock className="h-3 w-3" /> Unlock</> : <><Lock className="h-3 w-3" /> Lock</>}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Live DB-backed Grading Scales */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <h3 className="font-bold text-slate-900">Grading Scales (Live Database Master)</h3>
            {can('SETUP_EXAMS_WRITE') && (
              <div className="flex flex-wrap gap-2">
                <select value={scaleForm.board} onChange={(e) => setScaleForm({ ...scaleForm, board: e.target.value })} className="rounded-lg border bg-white px-2 py-1.5"><option>CBSE</option><option>ICSE</option><option>IB</option></select>
                <input value={scaleForm.gradeCode} onChange={(e) => setScaleForm({ ...scaleForm, gradeCode: e.target.value.toUpperCase() })} placeholder="Grade (A1)" className="w-20 rounded-lg border px-2 py-1.5" />
                <input type="number" min="0" max="100" value={scaleForm.minPct} onChange={(e) => setScaleForm({ ...scaleForm, minPct: Number(e.target.value) })} placeholder="Min %" className="w-16 rounded-lg border px-2 py-1.5" />
                <input type="number" min="0" max="100" value={scaleForm.maxPct} onChange={(e) => setScaleForm({ ...scaleForm, maxPct: Number(e.target.value) })} placeholder="Max %" className="w-16 rounded-lg border px-2 py-1.5" />
                <input type="number" step="0.5" value={scaleForm.gradePoint} onChange={(e) => setScaleForm({ ...scaleForm, gradePoint: Number(e.target.value) })} placeholder="Pt" className="w-14 rounded-lg border px-2 py-1.5" />
                <input value={scaleForm.descriptor} onChange={(e) => setScaleForm({ ...scaleForm, descriptor: e.target.value })} placeholder="Descriptor" className="flex-1 min-w-[120px] rounded-lg border px-2.5 py-1.5" />
                <button onClick={async () => { try { await setupApi.upsertGradingScale(scaleForm); notify('Grading band saved!'); setScaleForm({ ...scaleForm, gradeCode: '', descriptor: '' }); loadTab('exams') } catch (e) { fail(e) } }} className="rounded-lg bg-slate-900 text-white px-3 py-1.5 font-bold">Save Band</button>
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {['CBSE', 'ICSE', 'IB'].map((brd) => (
                <div key={brd} className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 space-y-1">
                  <p className="font-bold text-indigo-800">{brd} Grading Scale</p>
                  {(scalesByBoard[brd] || []).length === 0 ? (
                    <p className="text-[11px] text-slate-400">No bands seeded yet for {brd}.</p>
                  ) : (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {scalesByBoard[brd].map((g) => (
                        <span key={g.id} title={g.descriptor} className="rounded bg-white border border-slate-200 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums">
                          {g.gradeCode}: {g.minPct}–{g.maxPct}%
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 8. USERS & PERMISSIONS (QLV2-179) */}
      {activeTab === 'rbac' && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
          {!can('SETUP_USERS_WRITE') && <ReadOnlyBanner ownerLabel="Trustee or RBAC Admin" />}
          {can('SETUP_USERS_WRITE') && (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2">
                <input value={userForm.fullName} onChange={(e) => setUserForm({ ...userForm, fullName: e.target.value })} placeholder="Full name" className="min-w-[140px] flex-1 rounded-lg border px-2.5 py-1.5" />
                <input type="email" value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} placeholder="Email" className="min-w-[160px] flex-1 rounded-lg border px-2.5 py-1.5" />
                <input value={userForm.phone} onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })} placeholder="Phone (optional)" className="w-32 rounded-lg border px-2 py-1.5" />
                <select value={userForm.roleCode} onChange={(e) => setUserForm({ ...userForm, roleCode: e.target.value })} className="rounded-lg border bg-white px-2 py-1.5">
                  {ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
                <button
                  onClick={async () => {
                    try {
                      const res = await setupApi.createUser({ ...userForm, campusIds: campusId ? [campusId] : [] })
                      setCreatedCred(res)
                      setUserForm({ fullName: '', email: '', phone: '', roleCode: 'TEACHER' })
                      notify(`Created account for ${res.fullName}!`)
                      loadTab('rbac')
                    } catch (e) { fail(e) }
                  }}
                  className="rounded-lg bg-indigo-700 text-white px-3 py-1.5 font-bold"
                >
                  Invite User
                </button>
              </div>
              {createdCred && (
                <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-3 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span>Created <strong>{createdCred.email}</strong> ({createdCred.role}) · One-time temp password: <code className="rounded bg-white px-1.5 py-0.5 border border-emerald-200 font-bold">{createdCred.temporaryPassword}</code> — share securely &amp; rotate on first login.</span>
                  <button type="button" onClick={() => setCreatedCred(null)} className="rounded border bg-white px-2 py-0.5 font-semibold">Dismiss</button>
                </div>
              )}
            </div>
          )}
          <div className="divide-y">
            {users.map((u) => (
              <div key={u.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                <div><strong>{u.fullName}</strong> <span className="text-slate-500">· {u.email || u.phone || ''}</span></div>
                <div className="flex items-center gap-2">
                  {can('SETUP_USERS_WRITE') && u.role !== 'PARENT' ? (
                    <select
                      aria-label={`Role for ${u.fullName}`}
                      value={u.role}
                      onChange={async (e) => {
                        try {
                          await setupApi.updateUserRole(u.id, e.target.value)
                          notify(`Updated role for ${u.fullName} → ${e.target.value}`)
                          loadTab('rbac')
                        } catch (err) { fail(err) }
                      }}
                      className="rounded border bg-white px-2 py-1 text-[11px] font-semibold"
                    >
                      {ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                    </select>
                  ) : (
                    <span className="rounded-full bg-slate-100 border px-2 py-0.5 text-[10px] font-bold">{u.role}</span>
                  )}
                  {can('SETUP_USERS_WRITE') && (
                    <button onClick={async () => { try { await setupApi.setUserActive(u.id, !u.active); notify(`Updated ${u.fullName}`); loadTab('rbac') } catch (e) { fail(e) } }} className={`rounded border px-2.5 py-1 font-bold ${u.active ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-rose-200 bg-rose-50 text-rose-700'}`}>{u.active ? 'Active' : 'Disabled'}</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
