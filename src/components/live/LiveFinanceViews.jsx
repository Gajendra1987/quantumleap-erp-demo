import React, { useState, useEffect, useCallback } from 'react'
import {
  IndianRupee, Users, Landmark, Receipt, FileSpreadsheet, Settings2,
  Download, RotateCcw, AlertTriangle, Calculator, Plus, CheckCircle2, Ban, Printer
} from 'lucide-react'
import { apiDownloadFile } from '../../api/client'
import { feesApi } from '../../api/feesApi'
import { setupApi } from '../../api/setupApi'
import { enterpriseAiApi } from '../../api/enterpriseAiApi'
import { opsApi } from '../../api/opsApi'
import { wellbeingFinanceApi } from '../../api/wellbeingFinanceApi'
import { useMutationAction, newIdempotencyKey } from '../../hooks/useMutationAction'
import { fmtINR, getCurrentIndianFY } from '../../utils/formatters'

export default function LiveFinanceViews({ activeTab = 'counter', can, notify, fail }) {
  const [ov, setOv] = useState({ students: [], receipts: [], waivers: [] })
  const [tb, setTb] = useState(null)
  const [feeHeads, setFeeHeads] = useState([])
  const [storeSkus, setStoreSkus] = useState([])
  const [busZones, setBusZones] = useState([])
  const [rteClaims, setRteClaims] = useState([])
  const [expenses, setExpenses] = useState([])
  const [refunds, setRefunds] = useState([])
  const [expForm, setExpForm] = useState({ category: 'UTILITIES', vendorName: '', description: '', amountRupees: '', paymentMode: 'NEFT' })
  const [rfdForm, setRfdForm] = useState({ studentId: '', amountRupees: '', paymentMode: 'NEFT', reason: '' })
  const [daybookModeFilter, setDaybookModeFilter] = useState('ALL')
  const [daybookSearch, setDaybookSearch] = useState('')
  const [daybookFrom, setDaybookFrom] = useState('')
  const [daybookTo, setDaybookTo] = useState('')
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState('')
  const [ledger, setLedger] = useState(null)
  const [payAmt, setPayAmt] = useState('5000')
  const [payMode, setPayMode] = useState('UPI')
  const [payRef, setPayRef] = useState('')
  const [waiverAmt, setWaiverAmt] = useState('200')
  const [waiverReason, setWaiverReason] = useState('')
  const [revModal, setRevModal] = useState(null)
  const [revReason, setRevReason] = useState('')
  const [storeSkuId, setStoreSkuId] = useState('')
  const [storeQty, setStoreQty] = useState(1)
  const [emiQuote, setEmiQuote] = useState(null)
  const [emiTenure, setEmiTenure] = useState(6)
  const [emiPrincipal, setEmiPrincipal] = useState(25000)
  const [emiRate, setEmiRate] = useState(12)
  const [brsCsv, setBrsCsv] = useState('')
  const [brsResult, setBrsResult] = useState(null)
  const { run: runMut, isBusy } = useMutationAction()
  const activeFy = getCurrentIndianFY()

  useEffect(() => {
    if (!revModal) return undefined
    const onKey = (e) => { if (e.key === 'Escape') setRevModal(null) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [revModal])

  const load = useCallback(async () => {
    try {
      const [fOv, trial] = await Promise.all([
        feesApi.getOverview(),
        can('FINANCE_READ') ? feesApi.getTrialBalance().catch(() => null) : Promise.resolve(null),
      ])
      setOv(fOv || { students: [], receipts: [], waivers: [] })
      setTb(trial)
      if (!selectedId && fOv?.students?.[0]?.id) setSelectedId(fOv.students[0].id)
      if (can('FINANCE_READ')) {
        const [fh, sk, bz] = await Promise.all([
          setupApi.listFeeHeads().catch(() => []),
          setupApi.listStoreSkus().catch(() => []),
          setupApi.listBusZones().catch(() => []),
        ])
        setFeeHeads(fh || [])
        setStoreSkus(sk || [])
        setBusZones(bz || [])
        if (!storeSkuId && sk?.[0]?.id) setStoreSkuId(sk[0].id)
      }
      if (can('OPS_COMPLIANCE')) {
        const ops = await opsApi.getOverview().catch(() => null)
        setRteClaims(ops?.rteClaims || [])
      }
      if (can('EXPENSE_READ')) {
        const [ex, rf] = await Promise.all([
          wellbeingFinanceApi.listExpenses().catch(() => []),
          wellbeingFinanceApi.listRefunds().catch(() => []),
        ])
        setExpenses(ex || [])
        setRefunds(rf || [])
      }
    } catch (err) { fail(err) }
  }, [can, fail, selectedId, storeSkuId])

  useEffect(() => { load() }, [activeTab])

  useEffect(() => {
    if (!selectedId || !can('FINANCE_READ')) return undefined
    let cancelled = false
    const immediateRow = (ov.students || []).find((s) => s.id === selectedId)
    if (immediateRow) {
      const immDue = Number(immediateRow.feePendingPaise || 0)
      setPayAmt(!immediateRow.rteQuota && immDue > 0 ? String(Math.round(immDue / 100)) : '')
      setWaiverAmt(!immediateRow.rteQuota && immDue > 0 ? String(Math.min(200, Math.round(immDue / 100))) : '')
    } else {
      setPayAmt('')
      setWaiverAmt('')
    }
    feesApi.getStudentLedger(selectedId)
      .then((res) => {
        if (!cancelled) {
          setLedger(res)
          const duePaise = Number(res?.totalDuePaise ?? 0)
          setPayAmt(duePaise > 0 && !immediateRow?.rteQuota ? String(Math.round(duePaise / 100)) : '')
          setWaiverAmt(duePaise > 0 && !immediateRow?.rteQuota ? String(Math.min(200, Math.round(duePaise / 100))) : '')
        }
      })
      .catch(() => { if (!cancelled) setLedger(null) })
    return () => { cancelled = true }
  }, [selectedId, can])

  const students = ov.students || []
  const filtered = students.filter((s) =>
    `${s.fullName} ${s.admissionNo} ${s.classLabel} ${s.rteQuota ? 'rte quota' : ''}`.toLowerCase().includes(search.toLowerCase()))
  const selected = students.find((s) => s.id === selectedId) || filtered[0] || null
  const studentReceipts = (ov.receipts || []).filter((r) => r.studentId === selected?.id)
  const pendingWaivers = (ov.waivers || []).filter((w) => w.status === 'PENDING')
  const filteredDue = filtered.reduce((a, s) => a + Number(s.feePendingPaise || 0), 0)
  const filteredAdv = filtered.reduce((a, s) => a + Number(s.advanceBalancePaise || 0), 0)
  const postedReceipts = (ov.receipts || []).filter((r) => r.status === 'POSTED')
  const modeTotals = ['UPI', 'CASH', 'NEFT', 'CHEQUE', 'CARD'].reduce((acc, m) => {
    acc[m] = postedReceipts.filter((r) => r.paymentMode === m).reduce((s, r) => s + Number(r.amountPaise || 0), 0)
    return acc
  }, {})
  const filteredDaybook = (ov.receipts || []).filter((r) => {
    if (daybookModeFilter !== 'ALL' && r.paymentMode !== daybookModeFilter) return false
    if (daybookFrom && r.receiptDate && String(r.receiptDate) < daybookFrom) return false
    if (daybookTo && r.receiptDate && String(r.receiptDate) > daybookTo) return false
    if (daybookSearch.trim()) {
      const q = daybookSearch.toLowerCase()
      const revTag = r.status === 'CANCELLED' ? 'rev-' : r.status === 'BOUNCED' ? 'bnc-' : ''
      return `${r.receiptNo || ''} ${r.studentName || ''} ${r.refNo || ''} ${r.status || ''} ${r.reversalJournalNo || ''} ${revTag}`.toLowerCase().includes(q)
    }
    return true
  })
  const activeSkuObj = storeSkus.find((k) => k.id === storeSkuId)
  const storePreviewPaise = activeSkuObj
    ? Math.round(Number(activeSkuObj.unitPricePaise || 0) * Number(storeQty || 1) * (1 + Number(activeSkuObj.gstPct || 0) / 100))
    : 0

  const headerMap = {
    counter: ['Fee Counter (F8)', IndianRupee, 'Collect exempt school fees, taxable store SKUs, print A4/thermal receipts & request waivers'],
    students: ['Student Master', Users, 'Unified student fee balances, RTE flags, dues & advance liability'],
    dues: ['Dues & RTE Claims', Landmark, 'Overdue balance tracker, Maker-Checker waivers & RTE Sec. 12(1)(c) claim batches'],
    daybook: ['Daybook (F9)', Receipt, 'Immutable posted receipts, GST splits, receipt cancel (REV-) & cheque bounce (BNC-) reversals'],
    tally: ['Tally XML', FileSpreadsheet, 'Balanced double-entry trial balance (Dr == Cr), Tally Prime XML & safe CSV exports'],
    config: ['Fee Rules', Settings2, 'Fee heads, SAC/HSN tax slabs, bus zones & Fee-EMI calculator'],
  }
  const [title, Icon, desc] = headerMap[activeTab] || headerMap.counter

  const handleCollect = async (e) => {
    e.preventDefault()
    if (!selected) return
    const paise = Math.round(Number(payAmt || 0) * 100)
    if (paise <= 0) return fail(new Error('Enter an amount greater than ₹0'))
    await runMut('collect', async () => {
      try {
        const res = await feesApi.collectExemptFee({
          studentId: selected.id, amountPaise: paise,
          paymentMode: payMode, refNo: payRef || undefined,
          receiptDate: new Date().toISOString().slice(0, 10),
        }, newIdempotencyKey())
        notify(`Posted receipt ${res.receiptNo || ''} (${fmtINR(paise)} via ${payMode})!`)
        setPayRef('')
        load()
        feesApi.getStudentLedger(selected.id).then(setLedger).catch(() => {})
      } catch (err) { fail(err) }
    })
  }

  const handleStoreSale = async () => {
    if (!selected || !storeSkuId) return
    await runMut('store-sale', async () => {
      try {
        const res = await feesApi.collectStoreCart({
          studentId: selected.id, paymentMode: payMode,
          receiptDate: new Date().toISOString().slice(0, 10),
          items: [{ skuId: storeSkuId, qty: Number(storeQty || 1) }],
        }, newIdempotencyKey())
        notify(`Store GST Invoice posted (${res.receiptNo || ''})!`)
        load()
      } catch (err) { fail(err) }
    })
  }

  const handleRequestWaiver = async () => {
    if (!selected || !waiverReason.trim()) return fail(new Error('Provide a waiver justification'))
    await runMut('waiver-req', async () => {
      try {
        await feesApi.requestWaiver(selected.id, Math.round(Number(waiverAmt || 0) * 100), waiverReason.trim())
        notify('Waiver request submitted for Maker-Checker approval!')
        setWaiverReason('')
        load()
      } catch (err) { fail(err) }
    })
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2"><Icon className="h-5 w-5 text-indigo-700" /> {title}</h1>
          <p className="text-xs text-slate-500">{desc}</p>
        </div>
        {tb && (
          <div className={`rounded-lg border px-3 py-1.5 text-[11px] font-bold ${tb.variancePaise === 0 ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-rose-300 bg-rose-50 text-rose-800'}`}>
            Trial Balance Variance: {fmtINR(tb.variancePaise)}
          </div>
        )}
      </div>

      {/* COUNTER (F8) */}
      {activeTab === 'counter' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 text-xs">
          <div className="xl:col-span-4 rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="p-3 border-b bg-slate-50">
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search student name / ADM no..." className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs" />
            </div>
            <div className="divide-y max-h-[520px] overflow-y-auto">
              {filtered.map((s) => (
                <button key={s.id} onClick={() => setSelectedId(s.id)} className={`w-full text-left px-3 py-2.5 flex items-center justify-between gap-2 transition ${selected?.id === s.id ? 'bg-indigo-50 border-l-4 border-l-indigo-700' : 'hover:bg-slate-50'}`}>
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 truncate">{s.fullName}</p>
                    <p className="text-[10px] text-slate-500">{s.admissionNo} · {s.classLabel}{s.rteQuota ? ' · RTE' : ''}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className={`font-bold tabular-nums ${s.feePendingPaise > 0 ? 'text-rose-700' : 'text-emerald-700'}`}>{fmtINR(s.feePendingPaise)}</p>
                    {s.advanceBalancePaise > 0 && <p className="text-[10px] text-indigo-700">Adv {fmtINR(s.advanceBalancePaise)}</p>}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="xl:col-span-8 space-y-4">
            {selected ? (
              <>
                <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">{selected.fullName} <span className="text-xs font-normal text-slate-500">({selected.admissionNo} · {selected.classLabel})</span></h2>
                      <p className="text-[11px] text-slate-500">Bus Zone: {selected.busZone} · Paid Total: {fmtINR(selected.paidTotalPaise)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] uppercase font-bold text-slate-400">Net Pending</p>
                      <p className="text-2xl font-extrabold tabular-nums text-indigo-800">{fmtINR(selected.feePendingPaise)}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
                    <div className="rounded-lg bg-slate-50 border p-2.5"><p className="text-[10px] text-slate-500">Tuition</p><p className="font-bold tabular-nums">{fmtINR(selected.tuitionDuePaise)}</p></div>
                    <div className="rounded-lg bg-slate-50 border p-2.5"><p className="text-[10px] text-slate-500">Transport</p><p className="font-bold tabular-nums">{fmtINR(selected.busDuePaise)}</p></div>
                    <div className="rounded-lg bg-slate-50 border p-2.5"><p className="text-[10px] text-slate-500">Fine / Bounce</p><p className="font-bold tabular-nums">{fmtINR(Number(selected.fineDuePaise || 0) + Number(selected.bounceFeeDuePaise || 0))}</p></div>
                    <div className="rounded-lg bg-indigo-50 border border-indigo-200 p-2.5"><p className="text-[10px] text-indigo-700">Advance Liab.</p><p className="font-bold tabular-nums text-indigo-800">{fmtINR(selected.advanceBalancePaise)}</p></div>
                  </div>

                  {can('FINANCE_WRITE') && selected.rteQuota && (
                    <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-900">
                      RTE Sec. 12(1)(c) Quota Student — Exempt tuition/bus fee collection is blocked; claim via State RTE Reimbursement batch.
                    </div>
                  )}
                  {can('FINANCE_WRITE') && !selected.rteQuota && Number(selected.feePendingPaise || 0) === 0 && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-800">
                      Zero Pending Balance — Collect Exempt Fee is locked to prevent accidental advance postings.
                    </div>
                  )}
                  {can('FINANCE_WRITE') && (
                    <form onSubmit={handleCollect} className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2">
                      <input type="number" min="1" step="0.01" disabled={!!selected.rteQuota || Number(selected.feePendingPaise || 0) === 0} value={payAmt} onChange={(e) => setPayAmt(e.target.value)} placeholder={Number(selected.feePendingPaise || 0) === 0 ? '₹0 due' : 'Amount (₹)'} className="rounded-lg border border-slate-300 px-3 py-2 font-bold tabular-nums disabled:bg-slate-100" />
                      <select disabled={!!selected.rteQuota || Number(selected.feePendingPaise || 0) === 0} value={payMode} onChange={(e) => setPayMode(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-semibold disabled:bg-slate-100">
                        <option>UPI</option><option>CASH</option><option>NEFT</option><option>CHEQUE</option><option>CARD</option>
                      </select>
                      <input disabled={!!selected.rteQuota || Number(selected.feePendingPaise || 0) === 0} value={payRef} onChange={(e) => setPayRef(e.target.value)} placeholder="UTR / Cheque No" className="rounded-lg border border-slate-300 px-3 py-2 disabled:bg-slate-100" />
                      <button type="submit" disabled={!!selected.rteQuota || Number(selected.feePendingPaise || 0) === 0 || !Number(payAmt) || isBusy('collect')} className="rounded-lg bg-indigo-700 text-white font-bold px-4 py-2 hover:bg-indigo-800 disabled:bg-slate-300 disabled:cursor-not-allowed">{isBusy('collect') ? 'Posting…' : 'Collect Exempt Fee'}</button>
                    </form>
                  )}
                </div>

                {can('FINANCE_WRITE') && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
                      <h3 className="font-bold text-slate-900">Store HSN GST Invoice (0% / 5% / 12%)</h3>
                      <select value={storeSkuId} onChange={(e) => setStoreSkuId(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5">
                        {storeSkus.map((k) => <option key={k.id} value={k.id}>{k.name} · {fmtINR(k.unitPricePaise)} ({k.gstPct}% GST · {k.stockQty} left)</option>)}
                      </select>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <input type="number" min="1" value={storeQty} onChange={(e) => setStoreQty(e.target.value)} className="w-16 rounded-lg border border-slate-300 px-2 py-1.5" />
                          <span className="text-[11px] font-semibold text-slate-600">Incl. GST: <strong className="text-slate-900 tabular-nums">{fmtINR(storePreviewPaise)}</strong></span>
                        </div>
                        <button type="button" disabled={isBusy('store-sale') || !activeSkuObj} onClick={handleStoreSale} className="rounded-lg bg-slate-900 text-white px-3 py-1.5 font-bold hover:bg-slate-800 disabled:opacity-50">{isBusy('store-sale') ? 'Posting…' : 'Sell'}</button>
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
                      <h3 className="font-bold text-slate-900">Request Waiver (Maker-Checker)</h3>
                      <div className="flex flex-wrap gap-2">
                        <input type="number" min="1" disabled={!!selected.rteQuota || Number(selected.feePendingPaise || 0) === 0} value={waiverAmt} onChange={(e) => setWaiverAmt(e.target.value)} placeholder="₹" className="w-24 rounded-lg border border-slate-300 px-2 py-1.5 disabled:bg-slate-100" />
                        <input disabled={!!selected.rteQuota || Number(selected.feePendingPaise || 0) === 0} value={waiverReason} onChange={(e) => setWaiverReason(e.target.value)} placeholder={Number(selected.feePendingPaise || 0) === 0 ? 'No pending balance for waiver' : 'Justification...'} className="flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 min-w-[120px] disabled:bg-slate-100" />
                        <button type="button" disabled={!!selected.rteQuota || Number(selected.feePendingPaise || 0) === 0 || isBusy('waiver-req')} onClick={handleRequestWaiver} className="rounded-lg border border-amber-300 bg-amber-50 text-amber-900 px-3 py-1.5 font-bold hover:bg-amber-100 disabled:opacity-50 disabled:cursor-not-allowed">{isBusy('waiver-req') ? 'Sending…' : 'Submit'}</button>
                      </div>
                    </div>
                  </div>
                )}

                {ledger && (
                  <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
                    <h3 className="font-bold text-slate-900">Student Receipt History ({studentReceipts.length})</h3>
                    {studentReceipts.length === 0 ? <p className="text-slate-400">No receipts posted yet for {selected.fullName}.</p> : (
                    <div className="divide-y">{studentReceipts.map((r) => (
                        <div key={r.receiptNo || r.id} className="py-1.5 flex items-center justify-between gap-2">
                          <span><strong>{r.receiptNo}</strong> · {r.receiptDate} · {r.paymentMode} · <span className={r.status === 'POSTED' ? 'text-emerald-700 font-semibold' : 'text-rose-700 font-semibold'}>{r.status}</span></span>
                          <div className="flex items-center gap-2">
                            <span className="font-bold tabular-nums">{fmtINR(r.amountPaise)}</span>
                            <button type="button" onClick={() => apiDownloadFile(feesApi.getPrintableReceiptPath(r.receiptNo, 'a4'), `${r.receiptNo}.html`).then(() => notify(`Downloaded printable receipt ${r.receiptNo}`)).catch(fail)} className="rounded border px-2 py-0.5 hover:bg-slate-100 inline-flex items-center gap-1"><Printer className="h-3 w-3" /> Print</button>
                          </div>
                        </div>
                      ))}</div>
                    )}
                  </div>
                )}
              </>
            ) : <div className="rounded-xl border bg-white p-8 text-center text-slate-400">Select a student to collect fees.</div>}
          </div>
        </div>
      )}

      {/* STUDENT MASTER */}
      {activeTab === 'students' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden text-xs">
          <div className="p-3 border-b bg-slate-50 flex flex-wrap justify-between gap-2">
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter students..." className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 w-64" />
            <span className="text-slate-500 self-center">Showing <strong>{filtered.length}</strong> students · Filtered Due <strong>{fmtINR(filteredDue)}</strong> · Advance <strong>{fmtINR(filteredAdv)}</strong></span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 border-b text-[10.5px] uppercase text-slate-500">
                <tr><th className="p-2.5">Adm No</th><th className="p-2.5">Student</th><th className="p-2.5">Class</th><th className="p-2.5">Bus Zone</th><th className="p-2.5">RTE</th><th className="p-2.5 text-right">Due</th><th className="p-2.5 text-right">Advance</th><th className="p-2.5 text-right">Paid</th></tr>
              </thead>
              <tbody className="divide-y">
                {filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="p-2.5 font-mono">{s.admissionNo}</td>
                    <td className="p-2.5 font-semibold">{s.fullName}</td>
                    <td className="p-2.5">{s.classLabel}</td>
                    <td className="p-2.5">{s.busZone}</td>
                    <td className="p-2.5">{s.rteQuota ? <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700">RTE</span> : '—'}</td>
                    <td className="p-2.5 text-right font-bold tabular-nums text-rose-700">{fmtINR(s.feePendingPaise)}</td>
                    <td className="p-2.5 text-right tabular-nums text-indigo-700">{fmtINR(s.advanceBalancePaise)}</td>
                    <td className="p-2.5 text-right tabular-nums text-emerald-700">{fmtINR(s.paidTotalPaise)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* DUES, RTE, EXPENSES & REFUNDS */}
      {activeTab === 'dues' && (
        <div className="space-y-4 text-xs">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
            <h2 className="text-sm font-bold text-slate-900">Pending Waivers ({pendingWaivers.length})</h2>
            {(ov.waivers || []).length === 0 && <p className="text-slate-400">No waiver requests recorded yet.</p>}
            {(ov.waivers || []).map((w) => (
              <div key={w.id} className="border-b py-2 flex flex-wrap items-center justify-between gap-2">
                <div><strong>{w.waiverNo} · {w.studentName}</strong> ({fmtINR(w.amountPaise)})<p className="text-[11px] text-slate-500">{w.reason} · <strong>{w.status}</strong></p></div>
                {can('WAIVER_DECIDE') && w.status === 'PENDING' && (
                  <div className="flex gap-1.5">
                    <button disabled={isBusy(`waiver-${w.id}`)} onClick={() => runMut(`waiver-${w.id}`, async () => { try { await feesApi.decideWaiver(w.id, true, 'Approved live'); notify(`Approved ${w.waiverNo}`); load() } catch (e) { fail(e) } })} className="rounded bg-emerald-700 text-white px-2.5 py-1 font-bold disabled:opacity-50">Approve</button>
                    <button disabled={isBusy(`waiver-${w.id}`)} onClick={() => runMut(`waiver-${w.id}`, async () => { try { await feesApi.decideWaiver(w.id, false, 'Rejected live'); notify(`Rejected ${w.waiverNo}`); load() } catch (e) { fail(e) } })} className="rounded border border-slate-300 px-2.5 py-1 font-semibold disabled:opacity-50">Reject</button>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5 max-h-96 overflow-y-auto">
            <h2 className="text-sm font-bold text-slate-900">Overdue Balances ({students.filter((s) => s.feePendingPaise > 0).length}) &amp; RTE Claims ({rteClaims.length})</h2>
            {students.filter((s) => s.feePendingPaise > 0).map((s) => (
              <div key={s.id} className="border-b py-1.5 flex justify-between"><span><strong>{s.fullName}</strong> <span className="text-slate-400">({s.admissionNo} · {s.classLabel})</span></span><strong className="text-rose-700 tabular-nums">{fmtINR(s.feePendingPaise)}</strong></div>
            ))}
            {rteClaims.map((c) => (
              <div key={c.id} className="border-b py-1.5 flex justify-between"><span><strong>{c.claimCode}</strong> ({c.fyCode} {c.quarter})</span><span className="font-bold text-emerald-700">{fmtINR(c.amountPaise)} · {c.status}</span></div>
            ))}
          </div>
        </div>

        {/* Operating Expenses & Advance Refunds (QLV2-145) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
            <h2 className="text-sm font-bold text-slate-900">Operating Expense Vouchers ({expenses.length})</h2>
            {can('EXPENSE_WRITE') && (
              <div className="grid grid-cols-2 gap-2">
                <select value={expForm.category} onChange={(e) => setExpForm({ ...expForm, category: e.target.value })} className="rounded border bg-white px-2 py-1">
                  {['UTILITIES', 'MAINTENANCE', 'TRANSPORT_FUEL', 'ACADEMIC_SUPPLIES', 'SALARY_ADVANCE', 'EVENTS', 'MISC'].map((c) => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
                </select>
                <input value={expForm.vendorName} onChange={(e) => setExpForm({ ...expForm, vendorName: e.target.value })} placeholder="Vendor / Payee" className="rounded border px-2 py-1" />
                <input value={expForm.description} onChange={(e) => setExpForm({ ...expForm, description: e.target.value })} placeholder="Expense description" className="rounded border px-2 py-1 col-span-2" />
                <input type="number" min="1" value={expForm.amountRupees} onChange={(e) => setExpForm({ ...expForm, amountRupees: e.target.value })} placeholder="Amount (₹)" className="rounded border px-2 py-1" />
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const amt = Math.round(Number(expForm.amountRupees || 0) * 100)
                      await wellbeingFinanceApi.createExpense({ ...expForm, amountPaise: amt })
                      notify('Expense voucher recorded (awaiting approval).')
                      setExpForm({ ...expForm, vendorName: '', description: '', amountRupees: '' })
                      load()
                    } catch (e) { fail(e) }
                  }}
                  className="rounded bg-indigo-700 text-white px-3 py-1 font-bold"
                >
                  Record Voucher
                </button>
              </div>
            )}
            <div className="divide-y max-h-48 overflow-y-auto">
              {expenses.length === 0 ? <p className="text-slate-400">No expense vouchers logged yet.</p> : expenses.map((ex) => (
                <div key={ex.id} className="py-1.5 flex items-center justify-between gap-2">
                  <div><strong>{ex.expenseNo}</strong> · {ex.vendorName} ({ex.category})<p className="text-[10px] text-slate-500">{ex.description} · {ex.status}</p></div>
                  <div className="flex items-center gap-1.5">
                    <strong className="tabular-nums">{fmtINR(ex.amountPaise)}</strong>
                    {can('CAPEX_APPROVE') && ex.status === 'DRAFT' && (
                      <button type="button" onClick={async () => { try { await wellbeingFinanceApi.approveExpense(ex.id); notify(`Approved ${ex.expenseNo}`); load() } catch (e) { fail(e) } }} className="rounded bg-emerald-700 text-white px-2 py-0.5 text-[10px] font-bold">Approve</button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
            <h2 className="text-sm font-bold text-slate-900">Advance Liability Refunds ({refunds.length})</h2>
            {can('FINANCE_WRITE') && (
              <div className="grid grid-cols-2 gap-2">
                <select value={rfdForm.studentId} onChange={(e) => setRfdForm({ ...rfdForm, studentId: e.target.value })} className="rounded border bg-white px-2 py-1 col-span-2">
                  <option value="">Select student with advance balance…</option>
                  {students.filter((s) => Number(s.advanceBalancePaise || 0) > 0).map((s) => <option key={s.id} value={s.id}>{s.fullName} ({s.admissionNo} · Adv {fmtINR(s.advanceBalancePaise)})</option>)}
                </select>
                <input type="number" min="1" value={rfdForm.amountRupees} onChange={(e) => setRfdForm({ ...rfdForm, amountRupees: e.target.value })} placeholder="Refund (₹)" className="rounded border px-2 py-1" />
                <select value={rfdForm.paymentMode} onChange={(e) => setRfdForm({ ...rfdForm, paymentMode: e.target.value })} className="rounded border bg-white px-2 py-1">
                  <option>NEFT</option><option>CHEQUE</option><option>UPI</option><option>CASH</option>
                </select>
                <input value={rfdForm.reason} onChange={(e) => setRfdForm({ ...rfdForm, reason: e.target.value })} placeholder="Reason (e.g. TC withdrawal / excess fee)" className="rounded border px-2 py-1 col-span-2" />
                <button
                  type="button"
                  disabled={!rfdForm.studentId}
                  onClick={async () => {
                    try {
                      await wellbeingFinanceApi.createRefund({ ...rfdForm, amountPaise: Math.round(Number(rfdForm.amountRupees || 0) * 100) })
                      notify('Refund processed against Advance Liability.')
                      setRfdForm({ studentId: '', amountRupees: '', paymentMode: 'NEFT', reason: '' })
                      load()
                    } catch (e) { fail(e) }
                  }}
                  className="col-span-2 rounded bg-slate-900 text-white px-3 py-1 font-bold disabled:opacity-50"
                >
                  Process Advance Refund
                </button>
              </div>
            )}
            <div className="divide-y max-h-48 overflow-y-auto">
              {refunds.length === 0 ? <p className="text-slate-400">No advance refunds recorded yet.</p> : refunds.map((rf) => (
                <div key={rf.id} className="py-1.5 flex justify-between"><span><strong>{rf.refundNo}</strong> · {rf.studentName} ({rf.paymentMode})</span><strong className="tabular-nums text-rose-700">{fmtINR(rf.amountPaise)}</strong></div>
              ))}
            </div>
          </div>
        </div>
        </div>
      )}

      {/* DAYBOOK (F9) */}
      {activeTab === 'daybook' && (
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {[['ALL', postedReceipts.reduce((s, r) => s + Number(r.amountPaise || 0), 0)], ...Object.entries(modeTotals)].map(([m, tot]) => (
              <button key={m} type="button" onClick={() => setDaybookModeFilter(m)} className={`rounded-xl border p-3 text-left transition ${daybookModeFilter === m ? 'border-indigo-600 bg-indigo-50' : 'bg-white border-slate-200 hover:bg-slate-50'}`}>
                <p className="text-[10px] font-bold uppercase text-slate-500">{m === 'ALL' ? 'Net Posted' : m}</p>
                <p className="text-sm font-extrabold tabular-nums text-slate-900">{fmtINR(tot)}</p>
              </button>
            ))}
          </div>
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="p-3 border-b bg-slate-50 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-slate-900">Posted Receipts &amp; Reversals ({filteredDaybook.length})</h2>
            <div className="flex flex-wrap items-center gap-2">
              <input value={daybookSearch} onChange={(e) => setDaybookSearch(e.target.value)} placeholder="Search receipt / student / status..." className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 w-48" />
              <input type="date" aria-label="From date" value={daybookFrom} onChange={(e) => setDaybookFrom(e.target.value)} className="rounded border border-slate-300 bg-white px-2 py-1" />
              <input type="date" aria-label="To date" value={daybookTo} onChange={(e) => setDaybookTo(e.target.value)} className="rounded border border-slate-300 bg-white px-2 py-1" />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 border-b text-[10.5px] uppercase text-slate-500">
                <tr><th className="p-2.5">Receipt</th><th className="p-2.5">Date</th><th className="p-2.5">Student</th><th className="p-2.5">Mode</th><th className="p-2.5">Type</th><th className="p-2.5 text-right">Amount</th><th className="p-2.5">Status</th><th className="p-2.5 text-right">Actions</th></tr>
              </thead>
              <tbody className="divide-y">
                {filteredDaybook.map((r) => (
                  <tr key={r.id}>
                    <td className="p-2.5 font-mono font-semibold">{r.receiptNo}</td>
                    <td className="p-2.5">{r.receiptDate}</td>
                    <td className="p-2.5">{r.studentName || 'Walk-in'}</td>
                    <td className="p-2.5">{r.paymentMode}</td>
                    <td className="p-2.5">{r.gstClass === 'TAXABLE_STORE' ? `GST ${fmtINR(Number(r.cgstPaise || 0) + Number(r.sgstPaise || 0))}` : 'Exempt 999293'}</td>
                    <td className="p-2.5 text-right font-bold tabular-nums">{fmtINR(r.amountPaise)}</td>
                    <td className="p-2.5">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${r.status === 'POSTED' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>
                        {r.status}{r.reversalJournalNo ? ` (${r.reversalJournalNo})` : r.status === 'CANCELLED' ? ' (REV-)' : r.status === 'BOUNCED' ? ' (BNC-)' : ''}
                      </span>
                    </td>
                    <td className="p-2.5 text-right space-x-1 whitespace-nowrap">
                      <button onClick={() => apiDownloadFile(feesApi.getPrintableReceiptPath(r.receiptNo, 'a4'), `${r.receiptNo}.html`).then(() => notify(`Downloaded printable receipt ${r.receiptNo}`)).catch(fail)} className="rounded border px-2 py-0.5 hover:bg-slate-100"><Printer className="inline h-3 w-3 mr-0.5" />Print</button>
                      {can('FINANCE_WRITE') && r.status === 'POSTED' && (
                        <>
                          <button onClick={() => { setRevModal({ type: 'cancel', receiptNo: r.receiptNo }); setRevReason('') }} className="rounded border px-2 py-0.5 hover:bg-slate-100"><Ban className="inline h-3 w-3 mr-0.5" />Cancel</button>
                          {r.paymentMode === 'CHEQUE' && (
                            <button onClick={() => { setRevModal({ type: 'bounce', receiptNo: r.receiptNo }); setRevReason('') }} className="rounded border border-rose-200 text-rose-700 px-2 py-0.5 hover:bg-rose-50"><RotateCcw className="inline h-3 w-3 mr-0.5" />Bounce</button>
                          )}
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        </div>
      )}

      {/* TALLY XML */}
      {activeTab === 'tally' && (
        <div className="space-y-4 text-xs">
          {tb && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-xl border bg-white p-4"><p className="text-slate-500">Total Debits</p><p className="text-2xl font-bold tabular-nums">{fmtINR(tb.totalDebitPaise)}</p></div>
              <div className="rounded-xl border bg-white p-4"><p className="text-slate-500">Total Credits</p><p className="text-2xl font-bold tabular-nums">{fmtINR(tb.totalCreditPaise)}</p></div>
              <div className={`rounded-xl border p-4 ${tb.variancePaise === 0 ? 'bg-emerald-50 border-emerald-200' : 'bg-rose-50 border-rose-200'}`}><p className="text-slate-600">Double-Entry Variance</p><p className="text-2xl font-bold tabular-nums">{fmtINR(tb.variancePaise)}</p></div>
            </div>
          )}
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900">Export Balanced Accounting Batches</h2>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => apiDownloadFile(feesApi.getTallyXmlPath(activeFy.fromDate, activeFy.toDate), 'tally-prime.xml').then(() => notify('Downloaded balanced Tally Prime XML!')).catch(fail)} className="rounded-lg bg-indigo-700 text-white px-4 py-2 font-bold inline-flex items-center gap-1.5"><Download className="h-3.5 w-3.5" /> Tally Prime XML</button>
              <button onClick={() => apiDownloadFile(feesApi.getReceiptsCsvPath(activeFy.fromDate, activeFy.toDate), 'receipts.csv').then(() => notify('Downloaded Receipts CSV!')).catch(fail)} className="rounded-lg border border-slate-300 bg-white px-4 py-2 font-semibold inline-flex items-center gap-1.5 hover:bg-slate-50"><Download className="h-3.5 w-3.5" /> Receipts CSV</button>
            </div>
          </div>

          {tb?.accounts?.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              <div className="p-3 border-b bg-slate-50"><h2 className="text-sm font-bold text-slate-900">Ledger-Wise Trial Balance Schedule ({tb.accounts.length} Accounts)</h2></div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 border-b text-[10.5px] uppercase text-slate-500">
                    <tr><th className="p-2.5">Code</th><th className="p-2.5">Ledger Account</th><th className="p-2.5">Type</th><th className="p-2.5">Entity</th><th className="p-2.5 text-right">Debit</th><th className="p-2.5 text-right">Credit</th></tr>
                  </thead>
                  <tbody className="divide-y">
                    {tb.accounts.map((a) => (
                      <tr key={a.code}>
                        <td className="p-2.5 font-mono font-semibold">{a.code}</td>
                        <td className="p-2.5">{a.name}</td>
                        <td className="p-2.5 text-[10px] font-semibold text-slate-500">{a.type}</td>
                        <td className="p-2.5 text-[10px]">{a.entity}</td>
                        <td className="p-2.5 text-right tabular-nums">{fmtINR(a.debitPaise)}</td>
                        <td className="p-2.5 text-right tabular-nums">{fmtINR(a.creditPaise)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Bank Reconciliation (BRS) CSV Auto-Match (QLV2-154) */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
            <h2 className="text-sm font-bold text-slate-900">Bank Reconciliation (BRS) — CSV Statement Matcher</h2>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] text-slate-500">Upload or paste bank statement rows (<code>UTR/Ref,AmountINR</code>) to auto-match against posted fee receipts.</p>
              <label className="rounded-lg border border-indigo-300 bg-indigo-50 text-indigo-800 px-3 py-1 text-[10.5px] font-bold cursor-pointer hover:bg-indigo-100">
                Upload CSV
                <input type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (!file) return
                  const reader = new FileReader()
                  reader.onload = () => { setBrsCsv(String(reader.result || '')); notify(`Loaded ${file.name} for BRS matching.`) }
                  reader.readAsText(file, 'utf-8')
                }} />
              </label>
            </div>
            <textarea
              rows={3}
              value={brsCsv}
              onChange={(e) => setBrsCsv(e.target.value)}
              placeholder={'UTR123456,19500\nUTR789012,15000'}
              className="w-full rounded-lg border border-slate-300 font-mono text-[11px] p-2"
            />
            <button
              type="button"
              onClick={() => {
                const lines = brsCsv.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
                const bookPosted = postedReceipts.map((r) => ({ ...r, used: false }))
                let matched = 0, bankUnmatched = 0, matchedAmt = 0
                lines.forEach((line) => {
                  const [refRaw, amtRaw] = line.split(',')
                  const ref = (refRaw || '').trim().toLowerCase()
                  const paise = Math.round(Number(String(amtRaw || '0').replace(/[^\d.]/g, '')) * 100)
                  const hit = bookPosted.find((r) => !r.used && ((ref && String(r.refNo || '').toLowerCase() === ref) || (paise > 0 && Number(r.amountPaise) === paise)))
                  if (hit) { hit.used = true; matched++; matchedAmt += Number(hit.amountPaise) }
                  else bankUnmatched++
                })
                const bookUnmatched = bookPosted.filter((r) => !r.used).length
                setBrsResult({ totalLines: lines.length, matched, matchedAmt, bankUnmatched, bookUnmatched })
                notify(`BRS complete: ${matched}/${lines.length} statement rows matched!`)
              }}
              className="rounded-lg bg-slate-900 text-white px-4 py-1.5 font-bold"
            >
              Run BRS Auto-Match
            </button>
            {brsResult && (
              <div className="rounded-lg border border-indigo-200 bg-indigo-50 p-3 flex flex-wrap gap-4 text-[11px]">
                <span><strong>Matched:</strong> {brsResult.matched}/{brsResult.totalLines} ({fmtINR(brsResult.matchedAmt)})</span>
                <span className="text-amber-800"><strong>Unmatched Bank Lines:</strong> {brsResult.bankUnmatched}</span>
                <span className="text-slate-700"><strong>Unmatched Book Receipts:</strong> {brsResult.bookUnmatched}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* FEE RULES + NBFC EMI (MOCK-010) */}
      {activeTab === 'config' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
            <h2 className="text-sm font-bold">Configured Fee Heads ({feeHeads.length})</h2>
            {feeHeads.map((f) => (
              <div key={f.id} className="border-b py-1.5 flex justify-between"><span><strong>{f.name}</strong> ({f.payoutEntity} · SAC {f.sacHsn})</span><strong className="tabular-nums">{fmtINR(f.amountPaise)}</strong></div>
            ))}
            <h3 className="font-bold pt-2">Bus Zones ({busZones.length})</h3>
            {busZones.map((z) => (
              <div key={z.id} className="border-b py-1 flex justify-between"><span>{z.name}</span><strong className="tabular-nums">{fmtINR(z.quarterlyFeePaise)}/qtr</strong></div>
            ))}
          </div>

          <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 space-y-3">
            <h2 className="text-sm font-bold flex items-center gap-1.5"><Calculator className="h-4 w-4 text-indigo-700" /> Embedded Fee-EMI Quote</h2>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1 rounded-lg border bg-white px-2.5 py-1.5">
                <span className="text-slate-500">₹</span>
                <input type="number" min="1000" value={emiPrincipal} onChange={(e) => setEmiPrincipal(Number(e.target.value))} className="w-24 outline-none tabular-nums font-semibold" aria-label="EMI principal amount" />
              </label>
              <label className="inline-flex items-center gap-1 rounded-lg border bg-white px-2.5 py-1.5">
                <input type="number" min="0" max="36" step="0.5" value={emiRate} onChange={(e) => setEmiRate(Number(e.target.value))} className="w-14 outline-none tabular-nums font-semibold" aria-label="Annual interest rate" />
                <span className="text-slate-500">% p.a.</span>
              </label>
              <select value={emiTenure} onChange={(e) => setEmiTenure(Number(e.target.value))} className="rounded-lg border bg-white px-3 py-1.5 font-semibold">
                {[3, 6, 9, 12].map((m) => <option key={m} value={m}>{m} months</option>)}
              </select>
              <button onClick={async () => { try { const q = await enterpriseAiApi.quoteEmi(Math.round(Number(emiPrincipal || 0) * 100), emiTenure, Math.round(Number(emiRate || 0) * 100)); setEmiQuote(q); notify('EMI quote calculated.') } catch (e) { fail(e) } }} className="rounded-lg bg-indigo-700 text-white px-4 py-1.5 font-bold">Calculate EMI</button>
            </div>
            {emiQuote && (
              <div className="rounded-lg border bg-white p-3 space-y-1">
                <p>Monthly EMI: <strong className="text-lg text-indigo-800 tabular-nums">{fmtINR(emiQuote.monthlyEmiPaise)}</strong></p>
                <p className="text-slate-600">Total Payable: {fmtINR(emiQuote.totalPayablePaise)} · Interest: {fmtINR(emiQuote.totalInterestPaise)}</p>
                <p className="text-[10px] text-amber-700 font-semibold">Indicative partner quote · Parental consent verified before submission</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Reversal Modal */}
      {revModal && (
        <div role="dialog" aria-modal="true" aria-label={revModal.type === 'cancel' ? `Cancel Receipt ${revModal.receiptNo}` : `Mark Cheque Bounced ${revModal.receiptNo}`} className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" onClick={() => setRevModal(null)}>
          <div className="w-full max-w-sm rounded-xl bg-white border p-5 space-y-3 text-xs shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-sm font-bold flex items-center gap-1.5"><AlertTriangle className="h-4 w-4 text-rose-600" /> {revModal.type === 'cancel' ? 'Cancel Receipt' : 'Mark Cheque Bounced'}: {revModal.receiptNo}</h3>
            <input value={revReason} onChange={(e) => setRevReason(e.target.value)} placeholder="Audit reason (mandatory)" className="w-full rounded-lg border px-3 py-2" />
            <div className="flex justify-end gap-2">
              <button onClick={() => setRevModal(null)} className="rounded border px-3 py-1.5">Close</button>
              <button disabled={!revReason.trim() || isBusy('reversal')} onClick={() => runMut('reversal', async () => {
                try {
                  if (revModal.type === 'cancel') await feesApi.cancelReceipt(revModal.receiptNo, revReason.trim(), newIdempotencyKey())
                  else await feesApi.bounceCheque(revModal.receiptNo, revReason.trim(), 50000, newIdempotencyKey())
                  notify(`${revModal.type === 'cancel' ? 'Cancelled' : 'Bounced'} ${revModal.receiptNo} — reversal entry posted!`)
                  setRevModal(null); load()
                } catch (e) { fail(e) }
              })} className="rounded bg-rose-700 text-white px-3 py-1.5 font-bold disabled:opacity-50 disabled:cursor-not-allowed">{isBusy('reversal') ? 'Processing…' : 'Confirm'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
