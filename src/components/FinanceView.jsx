import React, { useState, useEffect } from 'react'
import {
  IndianRupee, Search, CheckCircle2, FileSpreadsheet, AlertCircle, RotateCcw,
  Send, Keyboard, UserPlus, Download, X, Settings2, Archive
} from 'lucide-react'
import { TALLY_MAPPING, formatINR, normalizeIndianPhone } from '../data/mockData'

function downloadBlob(content, filename, type) {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export default function FinanceView({
  state, initialTab, focusedStudentId, density,
  onCollectFee, onAddStudent, onUpdateStudent, onArchiveStudent,
  onRequestWaiver, onToggleBounce, onCancelReceipt, onUpdateFeeConfig,
  onOpenReceipt, onTallySync, onNotify
}) {
  const [tab, setTab] = useState(initialTab || 'counter')
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState(focusedStudentId || state.students[0]?.id)
  const [mode, setMode] = useState('UPI')
  const [payRef, setPayRef] = useState('')
  const [gstClass, setGstClass] = useState('exempt_999293')
  const [amountInput, setAmountInput] = useState('')
  const [waiverReason, setWaiverReason] = useState('')
  const [waiverAmt, setWaiverAmt] = useState('500')
  const [showWaiverBox, setShowWaiverBox] = useState(false)

  // Cancel receipt modal
  const [cancelTarget, setCancelTarget] = useState(null)
  const [cancelReason, setCancelReason] = useState('')

  // + Add Student / Mid-year transfer modal
  const [showAddStudent, setShowAddStudent] = useState(false)
  const [newSt, setNewSt] = useState({ name: '', grade: '7', sec: 'A', guardian: '', phone: '', busZone: 'Zone A', rte: false, concession: 'None', pending: '15000' })

  // Fee Config local edit
  const [cfg, setCfg] = useState(state.feeConfig)
  useEffect(() => { setCfg(state.feeConfig) }, [state.feeConfig])

  useEffect(() => { if (initialTab) setTab(initialTab) }, [initialTab])
  useEffect(() => { if (focusedStudentId) { setSelectedId(focusedStudentId); setTab('counter') } }, [focusedStudentId])

  const activeStudents = state.students.filter((s) => s.active !== false)
  const selected = activeStudents.find((s) => s.id === selectedId) || activeStudents[0]
  useEffect(() => {
    if (selected) setAmountInput(gstClass === 'taxable' ? '2950' : String(selected.pending || 0))
  }, [selected?.id, gstClass])

  const filtered = activeStudents.filter((s) => {
    const q = search.trim().toLowerCase()
    return !q || s.name.toLowerCase().includes(q) || s.id.toLowerCase().includes(q) || s.phone.includes(q)
  })

  const pad = density === 'compact' ? 'py-1.5 px-2.5 text-xs' : 'py-2.5 px-3.5 text-sm'
  const validReceipts = state.receipts.filter((r) => !r.bounced && !r.cancelled)
  const daybookTotal = validReceipts.reduce((sum, r) => sum + r.amount, 0)
  const upiTotal = validReceipts.filter((r) => r.mode === 'UPI').reduce((s, r) => s + r.amount, 0)
  const cashTotal = validReceipts.filter((r) => r.mode === 'Cash').reduce((s, r) => s + r.amount, 0)
  const chequeTotal = validReceipts.filter((r) => r.mode === 'Cheque').reduce((s, r) => s + r.amount, 0)

  const handleCollect = () => {
    const amt = Number(amountInput)
    if (!amt || amt <= 0) return
    onCollectFee({ studentId: selected.id, studentName: selected.name, amount: amt, mode, ref: payRef.trim(), gstClass })
    setPayRef('')
  }

  const handleExportTallyXml = () => {
    const vouchers = validReceipts.map((r) => `  <TALLYMESSAGE><VOUCHER VCHTYPE="Receipt" ACTION="Create">
    <DATE>${r.date.replace(/-/g, '')}</DATE>
    <VOUCHERNUMBER>${r.receiptNo}</VOUCHERNUMBER>
    <PARTYLEDGERNAME>${r.studentName}</PARTYLEDGERNAME>
    <NARRATION>${r.mode} ${r.ref} | ${r.gstClass}</NARRATION>
    <ALLLEDGERENTRIES.LIST><LEDGERNAME>${r.gstClass === 'taxable' ? 'Ancillary Sales Taxable' : 'Tuition Fee Income (Exempt)'}</LEDGERNAME><AMOUNT>${r.amount}.00</AMOUNT></ALLLEDGERENTRIES.LIST>
  </VOUCHER></TALLYMESSAGE>`).join('\n')
    const xml = `<ENVELOPE><HEADER><TALLYREQUEST>Import Data</TALLYREQUEST></HEADER><BODY><IMPORTDATA><REQUESTDESC><REPORTNAME>Vouchers</REPORTNAME></REQUESTDESC><REQUESTDATA>\n${vouchers}\n</REQUESTDATA></IMPORTDATA></BODY></ENVELOPE>`
    downloadBlob(xml, `quantumleap-tally-${state.workingDate}.xml`, 'application/xml')
    onTallySync()
  }

  const handleExportDaybookCsv = () => {
    const header = 'ReceiptNo,Date,StudentId,StudentName,Mode,Reference,GSTClass,Amount,Status\n'
    const rows = state.receipts.map((r) => `${r.receiptNo},${r.date},${r.studentId},"${r.studentName}",${r.mode},"${r.ref}",${r.gstClass},${r.amount},${r.bounced ? 'BOUNCED' : r.cancelled ? 'CANCELLED' : 'VALID'}`).join('\n')
    downloadBlob(header + rows, `daybook-${state.workingDate}.csv`, 'text/csv')
    onNotify('Daybook CSV downloaded!')
  }

  const handleAddStudentSubmit = (e) => {
    e.preventDefault()
    if (!newSt.name.trim() || !newSt.guardian.trim()) return
    onAddStudent({
      name: newSt.name.trim(),
      grade: newSt.grade,
      sec: newSt.sec,
      guardian: newSt.guardian.trim(),
      phone: normalizeIndianPhone(newSt.phone || '9876500001'),
      busZone: newSt.busZone,
      rte: newSt.rte,
      concession: newSt.rte ? 'RTE Sec. 12(1)(c)' : newSt.concession,
      pending: newSt.rte ? 0 : Number(newSt.pending) || 0,
    })
    setNewSt({ name: '', grade: '7', sec: 'A', guardian: '', phone: '', busZone: 'Zone A', rte: false, concession: 'None', pending: '15000' })
    setShowAddStudent(false)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Finance, Students & Tally Sync</h1>
          <p className="text-xs text-slate-500">Working Date: <strong>{state.workingDate}</strong> (`F2`) · Exempt SAC 999293 vs. 18% GST · Keyboard (`F8`/`F9`)</p>
        </div>
        <div className="flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
          {[
            ['counter', 'Fee Counter (F8)'],
            ['students', 'Student Master'],
            ['dues', 'Pending & RTE'],
            ['daybook', 'Daybook (F9)'],
            ['tally', 'Tally XML'],
            ['config', 'Fee Rules'],
          ].map(([k, label]) => (
            <button key={k} onClick={() => setTab(k)} className={`rounded-md px-2.5 py-1.5 font-medium transition ${tab === k ? 'bg-indigo-700 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* FEE COUNTER */}
      {tab === 'counter' && selected && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="flex items-center gap-2 border-b border-slate-200 px-3 py-2.5">
              <Search className="h-4 w-4 text-slate-400" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, Adm No or +91 phone..." className="w-full text-xs outline-none" />
              <button onClick={() => setShowAddStudent(true)} title="Add student mid-year" className="rounded bg-indigo-50 p-1 text-indigo-700 hover:bg-indigo-100"><UserPlus className="h-3.5 w-3.5" /></button>
            </div>
            <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto">
              {filtered.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setSelectedId(s.id)}
                  className={`flex w-full items-center justify-between px-3.5 py-2.5 text-left transition ${selected?.id === s.id ? 'bg-indigo-50 border-l-4 border-l-indigo-700' : 'hover:bg-slate-50'}`}
                >
                  <div>
                    <p className="text-xs font-semibold text-slate-900">{s.name} <span className="font-normal text-slate-400">· {s.grade}{s.sec}</span></p>
                    <p className="text-[11px] text-slate-500">{s.id} · {s.guardian}</p>
                  </div>
                  <div className="text-right">
                    {s.rte ? (
                      <span className="rounded-full bg-sky-50 border border-sky-200 px-2 py-0.5 text-[10px] font-semibold text-sky-800">RTE Quota</span>
                    ) : s.pending > 0 ? (
                      <span className="tabular-nums text-xs font-bold text-rose-700">{formatINR(s.pending)}</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700"><CheckCircle2 className="h-3.5 w-3.5" /> Paid</span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">{selected.name} <span className="text-xs font-normal text-slate-500">({selected.id} · Grade {selected.grade}{selected.sec})</span></h2>
                <p className="text-xs text-slate-500">Guardian: {selected.guardian} · {selected.phone} · Concession: <strong>{selected.concession}</strong></p>
              </div>
              {selected.rte && <span className="rounded-full bg-sky-50 border border-sky-200 px-2.5 py-1 text-[11px] font-semibold text-sky-800">State RTE Govt: {formatINR(selected.rteDue)}</span>}
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-xs">
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5"><p className="text-slate-500">Tuition</p><p className="font-bold tabular-nums text-slate-900 mt-0.5">{formatINR(selected.tuition)}</p></div>
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5"><p className="text-slate-500">Transport ({selected.busZone})</p><p className="font-bold tabular-nums text-slate-900 mt-0.5">{formatINR(selected.bus)}</p></div>
              <div className="rounded-lg bg-rose-50/60 border border-rose-200 p-2.5"><p className="text-rose-700">Late Fine</p><p className="font-bold tabular-nums text-rose-800 mt-0.5">{formatINR(selected.fine)}</p></div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">Invoice Series (GST)</label>
                <div className="grid grid-cols-2 gap-1.5 text-xs">
                  <button onClick={() => setGstClass('exempt_999293')} className={`rounded-lg border px-2 py-2 font-semibold ${gstClass === 'exempt_999293' ? 'border-emerald-600 bg-emerald-50 text-emerald-800' : 'border-slate-200 text-slate-600'}`}>Exempt (999293)</button>
                  <button onClick={() => setGstClass('taxable')} className={`rounded-lg border px-2 py-2 font-semibold ${gstClass === 'taxable' ? 'border-amber-600 bg-amber-50 text-amber-800' : 'border-slate-200 text-slate-600'}`}>Taxable (18%)</button>
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">Payment Mode</label>
                <div className="grid grid-cols-3 gap-1.5 text-xs">
                  {['UPI', 'Cash', 'Cheque'].map((m) => (
                    <button key={m} onClick={() => setMode(m)} className={`rounded-lg border px-2 py-2 font-semibold ${mode === m ? 'border-indigo-700 bg-indigo-50 text-indigo-800' : 'border-slate-200 text-slate-600'}`}>{m}</button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-1 items-end">
              <div className="sm:col-span-4">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">Amount (₹)</label>
                <input type="number" value={amountInput} onChange={(e) => setAmountInput(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-bold tabular-nums outline-none focus:border-indigo-600" />
              </div>
              <div className="sm:col-span-4">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">{mode === 'Cheque' ? 'Cheque # / Bank' : mode === 'UPI' ? 'UTR / Ref #' : 'Counter Note'}</label>
                <input value={payRef} onChange={(e) => setPayRef(e.target.value)} placeholder={mode === 'Cheque' ? 'HDFC #551029' : mode === 'UPI' ? 'Auto-generated if blank' : 'Drawer #1'} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-xs outline-none focus:border-indigo-600" />
              </div>
              <div className="sm:col-span-4">
                <button onClick={handleCollect} disabled={Number(amountInput) <= 0} className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-800 disabled:opacity-40">
                  <IndianRupee className="h-4 w-4" /> Collect & Receipt
                </button>
              </div>
            </div>

            {selected.pending > 0 && Number(amountInput) > 0 && Number(amountInput) < selected.pending && gstClass !== 'taxable' && (
              <p className="text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5">
                Partial payment — remaining balance after receipt: <strong>{formatINR(selected.pending - Number(amountInput))}</strong>
              </p>
            )}

            <div className="border-t border-slate-100 pt-3">
              {!showWaiverBox ? (
                <button onClick={() => setShowWaiverBox(true)} className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 hover:text-amber-800">
                  <AlertCircle className="h-3.5 w-3.5" /> Request fine waiver (&gt;{formatINR(state.feeConfig.waiverApprovalLimit)} routes to Trustee) →
                </button>
              ) : (
                <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-3 space-y-2">
                  <div className="flex gap-2">
                    <input type="number" value={waiverAmt} onChange={(e) => setWaiverAmt(e.target.value)} className="w-24 rounded border border-amber-300 bg-white px-2 py-1.5 text-xs tabular-nums" />
                    <input value={waiverReason} onChange={(e) => setWaiverReason(e.target.value)} className="flex-1 rounded border border-amber-300 bg-white px-2.5 py-1.5 text-xs" placeholder="Mandatory reason (e.g. medical proof)" />
                    <button onClick={() => { if (!waiverReason.trim()) return; onRequestWaiver({ studentId: selected.id, studentName: `${selected.name} (${selected.grade}${selected.sec})`, campus: 'Pune Main', amount: Number(waiverAmt) || 500, reason: waiverReason }); setWaiverReason(''); setShowWaiverBox(false) }} className="inline-flex items-center gap-1 rounded bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white">
                      <Send className="h-3 w-3" /> Send
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* STUDENT MASTER (+ ADD / EDIT / ISSUE TC) */}
      {tab === 'students' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-200">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Student Master Directory ({activeStudents.length} Active)</h2>
              <p className="text-[11px] text-slate-500">Add mid-year transfers, update bus zones/concessions, or issue TC (soft archive preserving ledgers)</p>
            </div>
            <button onClick={() => setShowAddStudent(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-800">
              <UserPlus className="h-3.5 w-3.5" /> Add Existing / Transfer Student
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className={pad}>Student / Adm No</th>
                  <th className={pad}>Class</th>
                  <th className={pad}>Guardian & Phone</th>
                  <th className={pad}>Bus Zone</th>
                  <th className={pad}>Concession</th>
                  <th className={pad}>Status / TC</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.students.map((s) => (
                  <tr key={s.id} className={s.active === false ? 'bg-slate-50 opacity-60' : 'hover:bg-slate-50'}>
                    <td className={`${pad} font-semibold text-slate-900`}>{s.name} <span className="text-slate-400 font-normal">({s.id})</span></td>
                    <td className={pad}>{s.grade}{s.sec}</td>
                    <td className={pad}>{s.guardian} · {s.phone}</td>
                    <td className={pad}>
                      <select value={s.busZone} disabled={s.active === false} onChange={(e) => onUpdateStudent(s.id, { busZone: e.target.value, bus: state.feeConfig.busZones[e.target.value] ?? 0 })} className="rounded border border-slate-200 bg-white px-1.5 py-1 text-[11px]">
                        {Object.keys(state.feeConfig.busZones).map((z) => <option key={z}>{z}</option>)}
                      </select>
                    </td>
                    <td className={pad}>{s.concession}</td>
                    <td className={pad}>
                      {s.active === false ? (
                        <span className="rounded bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-600">TC Issued</span>
                      ) : (
                        <button onClick={() => onArchiveStudent(s.id)} className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 hover:underline"><Archive className="h-3 w-3" /> Issue TC</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PENDING & RTE */}
      {tab === 'dues' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className={pad}>Student</th><th className={pad}>Ledger Bucket</th><th className={pad}>Concession</th>
                <th className={`${pad} text-right`}>Overdue</th><th className={`${pad} text-right`}>Balance</th><th className={pad}>Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {activeStudents.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className={`${pad} font-medium text-slate-900`}>{s.name} <span className="text-slate-400">({s.id})</span></td>
                  <td className={pad}><span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold border ${s.rte ? 'bg-sky-50 text-sky-800 border-sky-200' : 'bg-slate-100 text-slate-700 border-slate-200'}`}>{s.rte ? 'RTE Govt. Claim' : 'Parent Receivable'}</span></td>
                  <td className={`${pad} text-slate-600`}>{s.concession}</td>
                  <td className={`${pad} text-right tabular-nums`}>{s.daysOverdue}d</td>
                  <td className={`${pad} text-right tabular-nums font-bold ${s.rte ? 'text-sky-700' : s.pending > 0 ? 'text-rose-700' : 'text-emerald-700'}`}>{formatINR(s.rte ? s.rteDue : s.pending)}</td>
                  <td className={pad}>{!s.rte && s.pending > 0 && <button onClick={() => { setSelectedId(s.id); setTab('counter') }} className="text-xs font-semibold text-indigo-700 hover:underline">Collect (F8)</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* DAYBOOK */}
      {tab === 'daybook' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 flex-1">
              <div className="rounded-xl border border-slate-200 bg-white p-3"><p className="text-[11px] text-slate-500">Valid Daybook</p><p className="text-lg font-bold tabular-nums">{formatINR(daybookTotal)}</p></div>
              <div className="rounded-xl border border-slate-200 bg-white p-3"><p className="text-[11px] text-slate-500">UPI / Online</p><p className="text-lg font-bold tabular-nums text-emerald-700">{formatINR(upiTotal)}</p></div>
              <div className="rounded-xl border border-slate-200 bg-white p-3"><p className="text-[11px] text-slate-500">Cash in Drawer</p><p className="text-lg font-bold tabular-nums text-indigo-700">{formatINR(cashTotal)}</p></div>
              <div className="rounded-xl border border-slate-200 bg-white p-3"><p className="text-[11px] text-slate-500">Cheque / PDC</p><p className="text-lg font-bold tabular-nums text-slate-700">{formatINR(chequeTotal)}</p></div>
            </div>
            <button onClick={handleExportDaybookCsv} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
              <Download className="h-3.5 w-3.5" /> Export CSV
            </button>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <tr>
                  <th className={pad}>Receipt #</th><th className={pad}>Student</th><th className={pad}>Mode & Ref</th>
                  <th className={pad}>GST Class</th><th className={`${pad} text-right`}>Amount</th><th className={pad}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.receipts.map((r) => (
                  <tr key={r.receiptNo} className={r.bounced || r.cancelled ? 'bg-rose-50/40 line-through opacity-70' : 'hover:bg-slate-50'}>
                    <td className={`${pad} font-mono font-semibold`}>{r.receiptNo}</td>
                    <td className={pad}>{r.studentName}</td>
                    <td className={`${pad} text-slate-600`}>{r.mode} · {r.ref}</td>
                    <td className={pad}>{r.gstClass === 'taxable' ? 'Taxable 18%' : 'Exempt 999293'}</td>
                    <td className={`${pad} text-right tabular-nums font-bold`}>{formatINR(r.amount)}</td>
                    <td className={`${pad} space-x-2 no-underline`}>
                      <button onClick={() => onOpenReceipt(r)} className="text-xs font-semibold text-indigo-700 hover:underline">PDF</button>
                      {r.mode === 'Cheque' && !r.bounced && !r.cancelled && (
                        <button onClick={() => onToggleBounce(r.receiptNo)} className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 hover:underline"><RotateCcw className="h-3 w-3" /> Bounce</button>
                      )}
                      {!r.bounced && !r.cancelled && (
                        <button onClick={() => { setCancelTarget(r); setCancelReason('') }} className="text-xs font-semibold text-slate-500 hover:text-rose-700">Reverse</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TALLY XML */}
      {tab === 'tally' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2"><FileSpreadsheet className="h-4 w-4 text-emerald-600" /> 1-Click Tally Prime XML Download</h2>
              <p className="text-xs text-slate-500">Generates a real downloadable Tally-importable XML batch of live valid receipts</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-800">Checksum Variance: ₹0.00 ✓</span>
              <button onClick={handleExportTallyXml} className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-800">
                <Download className="h-3.5 w-3.5" /> {state.tallySyncedAt ? `Download XML (Last: ${state.tallySyncedAt})` : 'Download Tally XML'}
              </button>
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <tr><th className={pad}>Fee Head</th><th className={pad}>Mapped Tally Ledger</th><th className={pad}>Cost Centre</th><th className={pad}>GST Class</th><th className={`${pad} text-right`}>Batch Total</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {TALLY_MAPPING.map((m) => (
                  <tr key={m.head}><td className={`${pad} font-semibold`}>{m.head}</td><td className={`${pad} font-mono text-indigo-700`}>{m.ledger}</td><td className={pad}>{m.wing}</td><td className={pad}>{m.gst}</td><td className={`${pad} text-right tabular-nums font-bold`}>{formatINR(m.amount)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* FEE STRUCTURE & RULES CONFIG */}
      {tab === 'config' && (
        <div className="max-w-2xl rounded-xl border border-slate-200 bg-white p-5 space-y-4 text-xs">
          <div className="flex items-center gap-2"><Settings2 className="h-4 w-4 text-indigo-700" /><h2 className="text-sm font-bold text-slate-900">Fee Structure, Late Fines & Waiver Policy</h2></div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div><label className="block font-semibold text-slate-600 mb-1">Base Tuition / Term (₹)</label><input type="number" value={cfg.tuitionBase} onChange={(e) => setCfg({ ...cfg, tuitionBase: Number(e.target.value) })} className="w-full rounded border border-slate-300 px-2.5 py-2 tabular-nums" /></div>
            <div><label className="block font-semibold text-slate-600 mb-1">Sibling Discount (%)</label><input type="number" value={cfg.siblingDiscountPct} onChange={(e) => setCfg({ ...cfg, siblingDiscountPct: Number(e.target.value) })} className="w-full rounded border border-slate-300 px-2.5 py-2 tabular-nums" /></div>
            <div><label className="block font-semibold text-slate-600 mb-1">Grace Period (Days)</label><input type="number" value={cfg.graceDays} onChange={(e) => setCfg({ ...cfg, graceDays: Number(e.target.value) })} className="w-full rounded border border-slate-300 px-2.5 py-2 tabular-nums" /></div>
            <div><label className="block font-semibold text-slate-600 mb-1">Late Fine / Day (₹)</label><input type="number" value={cfg.lateFinePerDay} onChange={(e) => setCfg({ ...cfg, lateFinePerDay: Number(e.target.value) })} className="w-full rounded border border-slate-300 px-2.5 py-2 tabular-nums" /></div>
            <div><label className="block font-semibold text-slate-600 mb-1">Max Fine Cap (₹)</label><input type="number" value={cfg.maxFineCap} onChange={(e) => setCfg({ ...cfg, maxFineCap: Number(e.target.value) })} className="w-full rounded border border-slate-300 px-2.5 py-2 tabular-nums" /></div>
            <div><label className="block font-semibold text-slate-600 mb-1">Trustee Approval Above (₹)</label><input type="number" value={cfg.waiverApprovalLimit} onChange={(e) => setCfg({ ...cfg, waiverApprovalLimit: Number(e.target.value) })} className="w-full rounded border border-slate-300 px-2.5 py-2 tabular-nums" /></div>
          </div>
          <button onClick={() => onUpdateFeeConfig(cfg)} className="rounded-lg bg-indigo-700 px-4 py-2 font-bold text-white hover:bg-indigo-800">Save Policy Rules</button>
        </div>
      )}

      {/* ADD EXISTING STUDENT MODAL */}
      {showAddStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" onClick={() => setShowAddStudent(false)}>
          <form onSubmit={handleAddStudentSubmit} className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-3.5 bg-slate-50 border-b border-slate-200">
              <h2 className="text-sm font-bold text-slate-900">Add Existing / Mid-Year Transfer Student</h2>
              <button type="button" onClick={() => setShowAddStudent(false)}><X className="h-4 w-4 text-slate-400" /></button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div><label className="block font-semibold mb-1">Student Name *</label><input required value={newSt.name} onChange={(e) => setNewSt({ ...newSt, name: e.target.value })} className="w-full rounded border border-slate-300 px-3 py-2" /></div>
              <div className="grid grid-cols-2 gap-2">
                <div><label className="block font-semibold mb-1">Grade</label><select value={newSt.grade} onChange={(e) => setNewSt({ ...newSt, grade: e.target.value })} className="w-full rounded border border-slate-300 px-2 py-2 bg-white">{['1','2','3','4','5','6','7','8','9','10'].map((g) => <option key={g}>{g}</option>)}</select></div>
                <div><label className="block font-semibold mb-1">Section</label><select value={newSt.sec} onChange={(e) => setNewSt({ ...newSt, sec: e.target.value })} className="w-full rounded border border-slate-300 px-2 py-2 bg-white">{['A','B','C'].map((s) => <option key={s}>{s}</option>)}</select></div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div><label className="block font-semibold mb-1">Guardian Name *</label><input required value={newSt.guardian} onChange={(e) => setNewSt({ ...newSt, guardian: e.target.value })} className="w-full rounded border border-slate-300 px-3 py-2" /></div>
                <div><label className="block font-semibold mb-1">Phone (+91)</label><input value={newSt.phone} onChange={(e) => setNewSt({ ...newSt, phone: e.target.value })} placeholder="9876543210" className="w-full rounded border border-slate-300 px-3 py-2 tabular-nums" /></div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div><label className="block font-semibold mb-1">Bus Zone</label><select value={newSt.busZone} onChange={(e) => setNewSt({ ...newSt, busZone: e.target.value })} className="w-full rounded border border-slate-300 px-2 py-2 bg-white">{Object.keys(state.feeConfig.busZones).map((z) => <option key={z}>{z}</option>)}</select></div>
                <div><label className="block font-semibold mb-1">Opening Dues (₹)</label><input disabled={newSt.rte} type="number" value={newSt.rte ? 0 : newSt.pending} onChange={(e) => setNewSt({ ...newSt, pending: e.target.value })} className="w-full rounded border border-slate-300 px-3 py-2 tabular-nums" /></div>
              </div>
              <label className="flex items-center gap-2 font-medium text-slate-700"><input type="checkbox" checked={newSt.rte} onChange={(e) => setNewSt({ ...newSt, rte: e.target.checked })} /> RTE Section 12(1)(c) Quota Student (separate Govt. ledger)</label>
            </div>
            <div className="flex justify-end gap-2 px-5 py-3 bg-slate-50 border-t border-slate-200">
              <button type="button" onClick={() => setShowAddStudent(false)} className="rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold">Cancel</button>
              <button type="submit" className="rounded bg-indigo-700 px-4 py-1.5 text-xs font-bold text-white">Create Student & Ledger</button>
            </div>
          </form>
        </div>
      )}

      {/* CANCEL / REVERSE RECEIPT MODAL */}
      {cancelTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" onClick={() => setCancelTarget(null)}>
          <div className="w-full max-w-sm rounded-xl bg-white border border-slate-200 p-5 space-y-3 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-sm font-bold text-slate-900">Reverse Receipt #{cancelTarget.receiptNo}</h3>
            <p className="text-xs text-slate-600">Posts an immutable reversal journal entry restoring {formatINR(cancelTarget.amount)} to {cancelTarget.studentName}.</p>
            <input value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} placeholder="Mandatory reason (e.g. wrong student selected)" className="w-full rounded border border-slate-300 px-3 py-2 text-xs" />
            <div className="flex justify-end gap-2">
              <button onClick={() => setCancelTarget(null)} className="rounded border border-slate-300 px-3 py-1.5 text-xs font-semibold">Cancel</button>
              <button disabled={!cancelReason.trim()} onClick={() => { onCancelReceipt(cancelTarget.receiptNo, cancelReason.trim()); setCancelTarget(null) }} className="rounded bg-rose-700 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-40">Confirm Reversal</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
