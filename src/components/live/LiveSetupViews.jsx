import React, { useState, useEffect, useCallback } from 'react'
import { Building2, Layers, Tags, Bus, Users, ShoppingBag, Award, UserCog, Lock, Unlock, Plus } from 'lucide-react'
import { setupApi } from '../../api/setupApi'
import { academicsApi } from '../../api/academicsApi'
import { fmtINR } from '../../utils/formatters'

export default function LiveSetupViews({ activeTab = 'campuses', campusId, can, notify, fail }) {
  const [campuses, setCampuses] = useState([])
  const [subjects, setSubjects] = useState([])
  const [feeHeads, setFeeHeads] = useState([])
  const [busZones, setBusZones] = useState([])
  const [routes, setRoutes] = useState([])
  const [staff, setStaff] = useState([])
  const [storeSkus, setStoreSkus] = useState([])
  const [terms, setTerms] = useState([])
  const [users, setUsers] = useState([])
  const [subjForm, setSubjForm] = useState({ board: 'CBSE', code: '', name: '', category: 'CORE', maxMarks: 100 })
  const [feeForm, setFeeForm] = useState({ code: '', name: '', payoutEntity: 'TRUST', sacHsn: '999293', frequency: 'QUARTERLY', amountRupees: 5000, gstPct: 0 })
  const [skuForm, setSkuForm] = useState({ skuCode: '', name: '', hsnCode: '4901', gstPct: 0, unitPriceRupees: 500, stockQty: 20, reorderThreshold: 10 })
  const [staffForm, setStaffForm] = useState({ employeeCode: '', fullName: '', designation: 'Teacher', department: 'Academics', taxRegime: 'NEW', basicRupees: 45000, hraRupees: 15000 })
  const [routeForm, setRouteForm] = useState({ routeCode: '', vehiclePlate: '', driverName: '', driverPhone: '+919822000000', fcExpiry: '2027-06-30', seatCap: 40 })
  const [campusForm, setCampusForm] = useState({ code: '', name: '', board: 'CBSE', seatCap: 600, trustBankName: '', trustIfsc: '' })

  const loadTab = useCallback(async (tab) => {
    try {
      if (tab === 'campuses' && (can('SETUP_CAMPUSES_WRITE') || can('FINANCE_READ') || can('SETUP_ADMIN') || can('TRUST_COMMAND'))) setCampuses(await setupApi.listCampuses())
      if (tab === 'classes' && (can('SETUP_CLASSES_WRITE') || can('MARKS_READ') || can('SETUP_ADMIN'))) setSubjects(await setupApi.listSubjects())
      if (tab === 'fees' && (can('SETUP_FEES_WRITE') || can('FINANCE_READ') || can('SETUP_ADMIN'))) {
        const [f, z] = await Promise.all([setupApi.listFeeHeads(), setupApi.listBusZones()])
        setFeeHeads(f || []); setBusZones(z || [])
      }
      if (tab === 'transport' && (can('SETUP_TRANSPORT_WRITE') || can('OPS_TRANSPORT') || can('SETUP_ADMIN'))) setRoutes(await setupApi.listRoutes())
      if (tab === 'staff' && can('SETUP_READ')) setStaff(await setupApi.listStaff())
      if (tab === 'store' && (can('SETUP_STORE_WRITE') || can('FINANCE_READ') || can('SETUP_ADMIN'))) setStoreSkus(await setupApi.listStoreSkus())
      if (tab === 'exams' && (can('SETUP_EXAMS_WRITE') || can('MARKS_READ') || can('SETUP_ADMIN'))) {
        const t = await setupApi.listExamTerms()
        setTerms(Array.isArray(t) ? t : (t?.terms || []))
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
    exams: ['Exam Terms & Scales', Award, 'Term weightages & server-enforced Marks Grid locks'],
    rbac: ['Users & Permissions', UserCog, 'Role-based access directory & instant account activation/deactivation'],
  }
  const [title, Icon, desc] = meta[activeTab] || meta.campuses

  return (
    <div className="space-y-4 text-xs">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2"><Icon className="h-5 w-5 text-indigo-700" /> {title}</h1>
        <p className="text-xs text-slate-500">{desc} · Role-based access &amp; approval controls</p>
      </div>

      {activeTab === 'campuses' && (
        <div className="space-y-3">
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

      {activeTab === 'classes' && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
          {can('SETUP_CLASSES_WRITE') && (
            <div className="flex flex-wrap gap-2">
              <input value={subjForm.code} onChange={(e) => setSubjForm({ ...subjForm, code: e.target.value.toUpperCase() })} placeholder="Code (PHY)" className="w-24 rounded-lg border px-2.5 py-1.5" />
              <input value={subjForm.name} onChange={(e) => setSubjForm({ ...subjForm, name: e.target.value })} placeholder="Subject name" className="flex-1 rounded-lg border px-3 py-1.5 min-w-[140px]" />
              <input type="number" value={subjForm.maxMarks} onChange={(e) => setSubjForm({ ...subjForm, maxMarks: Number(e.target.value) })} className="w-20 rounded-lg border px-2 py-1.5" />
              <button onClick={async () => { try { await setupApi.createSubject(subjForm); notify('Subject added!'); setSubjForm({ ...subjForm, code: '', name: '' }); loadTab('classes') } catch (e) { fail(e) } }} className="rounded-lg bg-indigo-700 text-white px-3 py-1.5 font-bold inline-flex items-center gap-1"><Plus className="h-3.5 w-3.5" /> Add</button>
            </div>
          )}
          <div className="divide-y">{subjects.map((s) => <div key={s.id} className="py-2 flex justify-between"><span><strong>{s.name}</strong> ({s.code} · {s.board})</span><span>Max {s.maxMarks} · {s.category}</span></div>)}</div>
        </div>
      )}

      {activeTab === 'fees' && (
        <div className="space-y-4">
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
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-1.5">
            <h3 className="font-bold">Bus Zones ({busZones.length})</h3>
            {busZones.map((z) => <div key={z.id} className="border-b py-1.5 flex justify-between"><span>{z.name} ({z.code})</span><strong>{fmtINR(z.quarterlyFeePaise)}/qtr</strong></div>)}
          </div>
        </div>
      )}

      {activeTab === 'transport' && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
          {can('SETUP_TRANSPORT_WRITE') && (
            <div className="flex flex-wrap gap-2">
              <input value={routeForm.routeCode} onChange={(e) => setRouteForm({ ...routeForm, routeCode: e.target.value.toUpperCase() })} placeholder="R-05" className="w-20 rounded-lg border px-2 py-1.5" />
              <input value={routeForm.vehiclePlate} onChange={(e) => setRouteForm({ ...routeForm, vehiclePlate: e.target.value.toUpperCase() })} placeholder="Plate" className="w-28 rounded-lg border px-2 py-1.5" />
              <input value={routeForm.driverName} onChange={(e) => setRouteForm({ ...routeForm, driverName: e.target.value })} placeholder="Driver" className="flex-1 rounded-lg border px-2.5 py-1.5 min-w-[120px]" />
              <button onClick={async () => { try { await setupApi.createRoute({ ...routeForm, campusId }); notify('Route created!'); setRouteForm({ ...routeForm, routeCode: '', vehiclePlate: '', driverName: '' }); loadTab('transport') } catch (e) { fail(e) } }} className="rounded-lg bg-indigo-700 text-white px-3 py-1.5 font-bold">Add Route</button>
            </div>
          )}
          <div className="divide-y">{routes.map((r) => <div key={r.id} className="py-2 flex justify-between"><span><strong>{r.routeCode}</strong> · {r.vehiclePlate} · {r.driverName}</span><span>FC {r.fcExpiry} · {r.seatCap} seats</span></div>)}</div>
        </div>
      )}

      {activeTab === 'staff' && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
          {(can('SETUP_STAFF_WRITE') || can('SETUP_ADMIN')) && (
            <div className="flex flex-wrap gap-2">
              <input value={staffForm.employeeCode} onChange={(e) => setStaffForm({ ...staffForm, employeeCode: e.target.value.toUpperCase() })} placeholder="EMP-101" className="w-24 rounded-lg border px-2 py-1.5" />
              <input value={staffForm.fullName} onChange={(e) => setStaffForm({ ...staffForm, fullName: e.target.value })} placeholder="Full name" className="flex-1 rounded-lg border px-2.5 py-1.5 min-w-[140px]" />
              <input value={staffForm.designation} onChange={(e) => setStaffForm({ ...staffForm, designation: e.target.value })} placeholder="Designation" className="w-28 rounded-lg border px-2 py-1.5" />
              <label className="inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 bg-white">
                <span className="text-slate-500">Basic ₹</span>
                <input type="number" min="0" value={staffForm.basicRupees} onChange={(e) => setStaffForm({ ...staffForm, basicRupees: Number(e.target.value) })} className="w-20 outline-none tabular-nums" />
              </label>
              <button onClick={async () => { try { await setupApi.createStaff({ campusId, employeeCode: staffForm.employeeCode, fullName: staffForm.fullName, designation: staffForm.designation, department: staffForm.department, panNo: 'ABCDE1234F', bankAcEnc: 'ENC-DEMO', ifscCode: 'HDFC0001234', taxRegime: staffForm.taxRegime, basicPaise: Math.round(Number(staffForm.basicRupees || 0) * 100), hraPaise: Math.round(Number(staffForm.hraRupees || 0) * 100) }); notify('Staff profile created!'); setStaffForm({ ...staffForm, employeeCode: '', fullName: '' }); loadTab('staff') } catch (e) { fail(e) } }} className="rounded-lg bg-indigo-700 text-white px-3 py-1.5 font-bold">Add Staff</button>
            </div>
          )}
          {staff.length === 0 ? <p className="text-slate-400">No staff profiles created yet.</p> : (
            <div className="divide-y">{staff.map((s) => <div key={s.id} className="py-2 flex justify-between"><span><strong>{s.fullName}</strong> ({s.employeeCode} · {s.designation})</span><span>{s.department} · {s.taxRegime}</span></div>)}</div>
          )}
        </div>
      )}

      {activeTab === 'store' && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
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
                {skuForm.gstPct > 0 ? ` (CGST ${(skuForm.gstPct / 2)}% + SGST ${(skuForm.gstPct / 2)}%)` : ' (Exempt)'}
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

      {activeTab === 'exams' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 divide-y">
            {terms.map((t) => (
              <div key={t.id} className="py-2.5 flex items-center justify-between gap-2">
                <span><strong>{t.name}</strong> ({t.board} · {t.weightagePct}%) · <span className={t.locked ? 'text-rose-700 font-bold' : 'text-emerald-700 font-semibold'}>{t.locked ? 'LOCKED' : 'OPEN'}</span></span>
                {can('MARKS_LOCK') && (
                  <button onClick={async () => { try { t.locked ? await academicsApi.unlockTerm(t.id, 'Setup audit unlock') : await academicsApi.lockTerm(t.id); notify(`Updated lock for ${t.name}`); loadTab('exams') } catch (e) { fail(e) } }} className="rounded border px-2.5 py-1 font-semibold inline-flex items-center gap-1 hover:bg-slate-50">
                    {t.locked ? <><Unlock className="h-3 w-3" /> Unlock</> : <><Lock className="h-3 w-3" /> Lock</>}
                  </button>
                )}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {[['CBSE', 'A1 (91–100) · A2 (81–90) · B1 (71–80) · B2 (61–70) · C1–E'], ['ICSE', 'G1 (90–100) · G2 (80–89) · G3 (70–79) · G4–G7'], ['IB', 'L7 (88–100) · L6 (76–87) · L5 (64–75) · L4–L1']].map(([brd, bands]) => (
              <div key={brd} className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-1">
                <p className="font-bold text-indigo-800">{brd} Grading Scale</p>
                <p className="text-[11px] text-slate-600">{bands}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'rbac' && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 divide-y">
          {users.map((u) => (
            <div key={u.id} className="py-2 flex items-center justify-between gap-2">
              <div><strong>{u.fullName}</strong> <span className="text-slate-500">· {u.email || u.phone || ''} ({u.role || u.roleCode || '—'})</span></div>
              {can('SETUP_USERS_WRITE') && (
                <button onClick={async () => { try { await setupApi.setUserActive(u.id, !u.active); notify(`Updated ${u.fullName}`); loadTab('rbac') } catch (e) { fail(e) } }} className={`rounded border px-2.5 py-1 font-bold ${u.active ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-rose-200 bg-rose-50 text-rose-700'}`}>{u.active ? 'Active' : 'Disabled'}</button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
