import React, { useState, useEffect } from 'react'
import { IndianRupee, Search, CheckCircle2, FileSpreadsheet, AlertCircle, RotateCcw, Send, Keyboard } from 'lucide-react'
import { TALLY_MAPPING, formatINR } from '../data/mockData'

export default function FinanceView({ state, initialTab, focusedStudentId, density, onCollectFee, onRequestWaiver, onToggleBounce, onOpenReceipt, onTallySync }) {
  const [tab, setTab] = useState(initialTab || 'counter')
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState(focusedStudentId || state.students[0]?.id)
  const [mode, setMode] = useState('UPI')
  const [gstClass, setGstClass] = useState('exempt_999293')
  const [amountInput, setAmountInput] = useState('')
  const [waiverReason, setWaiverReason] = useState('')
  const [waiverAmt, setWaiverAmt] = useState('500')
  const [showWaiverBox, setShowWaiverBox] = useState(false)

  useEffect(() => { if (initialTab) setTab(initialTab) }, [initialTab])
  useEffect(() => { if (focusedStudentId) { setSelectedId(focusedStudentId); setTab('counter') } }, [focusedStudentId])

  const selected = state.students.find((s) => s.id === selectedId) || state.students[0]
  useEffect(() => {
    if (selected) setAmountInput(gstClass === 'taxable' ? '2950' : String(selected.pending || 0))
  }, [selected?.id, gstClass])

  const filtered = state.students.filter((s) => {
    const q = search.trim().toLowerCase()
    return !q || s.name.toLowerCase().includes(q) || s.id.toLowerCase().includes(q) || s.phone.includes(q)
  })

  const pad = density === 'compact' ? 'py-1.5 px-2.5 text-xs' : 'py-2.5 px-3.5 text-sm'
  const daybookTotal = state.receipts.reduce((sum, r) => sum + (r.bounced ? 0 : r.amount), 0)
  const upiTotal = state.receipts.filter((r) => r.mode === 'UPI' && !r.bounced).reduce((s, r) => s + r.amount, 0)
  const cashTotal = state.receipts.filter((r) => r.mode === 'Cash' && !r.bounced).reduce((s, r) => s + r.amount, 0)
  const chequeTotal = state.receipts.filter((r) => r.mode === 'Cheque' && !r.bounced).reduce((s, r) => s + r.amount, 0)

  const handleCollect = () => {
    const amt = Number(amountInput)
    if (!amt || amt <= 0) return
    onCollectFee({ studentId: selected.id, studentName: selected.name, amount: amt, mode, gstClass })
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Finance, Fee Counter & Tally Sync</h1>
          <p className="text-xs text-slate-500">Exempt SAC 999293 vs. Taxable GST split · Dual RTE ledger · Keyboard-first (`F8`/`F9`)</p>
        </div>
        <div className="flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
          {[
            ['counter', 'Fee Counter (F8)'],
            ['dues', 'Pending & RTE'],
            ['daybook', 'Daybook (F9)'],
            ['tally', 'Tally XML Sync'],
          ].map(([k, label]) => (
            <button key={k} onClick={() => setTab(k)} className={`rounded-md px-3 py-1.5 font-medium transition ${tab === k ? 'bg-indigo-700 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'counter' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Student Search List */}
          <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="flex items-center gap-2 border-b border-slate-200 px-3 py-2.5">
              <Search className="h-4 w-4 text-slate-400" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Type name, Adm No or +91 phone..." className="w-full text-xs outline-none" />
              <Keyboard className="h-3.5 w-3.5 text-slate-300" />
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

          {/* Collection Panel */}
          <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">{selected.name} <span className="text-xs font-normal text-slate-500">({selected.id} · Grade {selected.grade}{selected.sec})</span></h2>
                <p className="text-xs text-slate-500">Guardian: {selected.guardian} · {selected.phone} · Concession: <strong>{selected.concession}</strong></p>
              </div>
              {selected.rte && <span className="rounded-full bg-sky-50 border border-sky-200 px-2.5 py-1 text-[11px] font-semibold text-sky-800">State RTE Govt: {formatINR(selected.rteDue)}</span>}
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-xs">
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
                <p className="text-slate-500">Tuition</p>
                <p className="font-bold tabular-nums text-slate-900 mt-0.5">{formatINR(selected.tuition)}</p>
              </div>
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
                <p className="text-slate-500">Transport ({selected.busZone})</p>
                <p className="font-bold tabular-nums text-slate-900 mt-0.5">{formatINR(selected.bus)}</p>
              </div>
              <div className="rounded-lg bg-rose-50/60 border border-rose-200 p-2.5">
                <p className="text-rose-700">Late Fine</p>
                <p className="font-bold tabular-nums text-rose-800 mt-0.5">{formatINR(selected.fine)}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">Invoice Series (GST Compliance)</label>
                <div className="grid grid-cols-2 gap-1.5 text-xs">
                  <button onClick={() => setGstClass('exempt_999293')} className={`rounded-lg border px-2 py-2 font-semibold ${gstClass === 'exempt_999293' ? 'border-emerald-600 bg-emerald-50 text-emerald-800' : 'border-slate-200 text-slate-600'}`}>Exempt (SAC 999293)</button>
                  <button onClick={() => setGstClass('taxable')} className={`rounded-lg border px-2 py-2 font-semibold ${gstClass === 'taxable' ? 'border-amber-600 bg-amber-50 text-amber-800' : 'border-slate-200 text-slate-600'}`}>Taxable (18% GST)</button>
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

            <div className="flex flex-col sm:flex-row sm:items-end gap-3 pt-1">
              <div className="flex-1">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">Amount to Collect (₹)</label>
                <input
                  type="number"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base font-bold tabular-nums focus:border-indigo-600 focus:ring-2 focus:ring-indigo-200 outline-none"
                />
              </div>
              <button
                onClick={handleCollect}
                disabled={Number(amountInput) <= 0}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-700 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-800 disabled:opacity-40 transition"
              >
                <IndianRupee className="h-4 w-4" /> Collect & Issue Receipt
              </button>
            </div>

            {/* Maker-Checker Waiver */}
            <div className="border-t border-slate-100 pt-3">
              {!showWaiverBox ? (
                <button onClick={() => setShowWaiverBox(true)} className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 hover:text-amber-800">
                  <AlertCircle className="h-3.5 w-3.5" /> Need a fine waiver? Submit Maker-Checker approval request →
                </button>
              ) : (
                <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-3 space-y-2">
                  <p className="text-[11px] font-semibold text-amber-900">Maker-Checker Waiver Request (routes live to Trustee Radar)</p>
                  <div className="flex gap-2">
                    <input type="number" value={waiverAmt} onChange={(e) => setWaiverAmt(e.target.value)} className="w-24 rounded border border-amber-300 bg-white px-2 py-1.5 text-xs tabular-nums" placeholder="₹ Amt" />
                    <input value={waiverReason} onChange={(e) => setWaiverReason(e.target.value)} className="flex-1 rounded border border-amber-300 bg-white px-2.5 py-1.5 text-xs" placeholder="Mandatory reason (e.g. medical proof attached)" />
                    <button
                      onClick={() => {
                        if (!waiverReason.trim()) return
                        onRequestWaiver({ studentId: selected.id, studentName: `${selected.name} (${selected.grade}${selected.sec})`, campus: 'Pune Main', amount: Number(waiverAmt) || 500, reason: waiverReason })
                        setWaiverReason(''); setShowWaiverBox(false)
                      }}
                      className="inline-flex items-center gap-1 rounded bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                    >
                      <Send className="h-3 w-3" /> Send
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'dues' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className={pad}>Student</th>
                <th className={pad}>Ledger Bucket</th>
                <th className={pad}>Concession</th>
                <th className={`${pad} text-right`}>Overdue Days</th>
                <th className={`${pad} text-right`}>Pending Balance</th>
                <th className={pad}>Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.students.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className={`${pad} font-medium text-slate-900`}>{s.name} <span className="text-slate-400">({s.id})</span></td>
                  <td className={pad}>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold border ${s.rte ? 'bg-sky-50 text-sky-800 border-sky-200' : 'bg-slate-100 text-slate-700 border-slate-200'}`}>
                      {s.rte ? 'RTE Govt. Claim' : 'Parent Receivable'}
                    </span>
                  </td>
                  <td className={`${pad} text-slate-600`}>{s.concession}</td>
                  <td className={`${pad} text-right tabular-nums`}>{s.daysOverdue}d</td>
                  <td className={`${pad} text-right tabular-nums font-bold ${s.rte ? 'text-sky-700' : s.pending > 0 ? 'text-rose-700' : 'text-emerald-700'}`}>
                    {formatINR(s.rte ? s.rteDue : s.pending)}
                  </td>
                  <td className={pad}>
                    {!s.rte && s.pending > 0 && (
                      <button onClick={() => { setSelectedId(s.id); setTab('counter') }} className="text-xs font-semibold text-indigo-700 hover:underline">Collect (F8)</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'daybook' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border border-slate-200 bg-white p-3.5"><p className="text-[11px] text-slate-500">Total Valid Daybook</p><p className="text-lg font-bold tabular-nums text-slate-900">{formatINR(daybookTotal)}</p></div>
            <div className="rounded-xl border border-slate-200 bg-white p-3.5"><p className="text-[11px] text-slate-500">UPI / Online</p><p className="text-lg font-bold tabular-nums text-emerald-700">{formatINR(upiTotal)}</p></div>
            <div className="rounded-xl border border-slate-200 bg-white p-3.5"><p className="text-[11px] text-slate-500">Cash in Drawer</p><p className="text-lg font-bold tabular-nums text-indigo-700">{formatINR(cashTotal)}</p></div>
            <div className="rounded-xl border border-slate-200 bg-white p-3.5"><p className="text-[11px] text-slate-500">Cheque / PDC</p><p className="text-lg font-bold tabular-nums text-slate-700">{formatINR(chequeTotal)}</p></div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <tr>
                  <th className={pad}>Receipt #</th>
                  <th className={pad}>Student</th>
                  <th className={pad}>Mode & Ref</th>
                  <th className={pad}>GST Class</th>
                  <th className={`${pad} text-right`}>Amount</th>
                  <th className={pad}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.receipts.map((r) => (
                  <tr key={r.receiptNo} className={r.bounced ? 'bg-rose-50/40 line-through opacity-75' : 'hover:bg-slate-50'}>
                    <td className={`${pad} font-mono font-semibold`}>{r.receiptNo}</td>
                    <td className={pad}>{r.studentName}</td>
                    <td className={`${pad} text-slate-600`}>{r.mode} · {r.ref}</td>
                    <td className={pad}>{r.gstClass === 'taxable' ? 'Taxable 18%' : 'Exempt 999293'}</td>
                    <td className={`${pad} text-right tabular-nums font-bold`}>{formatINR(r.amount)}</td>
                    <td className={`${pad} space-x-2 no-underline`}>
                      <button onClick={() => onOpenReceipt(r)} className="text-xs font-semibold text-indigo-700 hover:underline">View PDF</button>
                      {r.mode === 'Cheque' && !r.bounced && (
                        <button onClick={() => onToggleBounce(r.receiptNo)} className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 hover:underline">
                          <RotateCcw className="h-3 w-3" /> Bounce
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'tally' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2"><FileSpreadsheet className="h-4 w-4 text-emerald-600" /> 1-Click Tally Prime XML & Zoho Books Sync</h2>
              <p className="text-xs text-slate-500">Zero double-entry — Fee Heads map straight to Trust Ledgers & Cost Centres</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-800">Checksum Variance: ₹0.00 ✓</span>
              <button onClick={onTallySync} className="rounded-lg bg-indigo-700 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-800">
                {state.tallySyncedAt ? `Re-Sync XML (${state.tallySyncedAt})` : 'Push to Tally Prime XML'}
              </button>
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <tr>
                  <th className={pad}>Fee Head</th>
                  <th className={pad}>Mapped Tally Ledger</th>
                  <th className={pad}>Cost Centre / Wing</th>
                  <th className={pad}>GST Class</th>
                  <th className={`${pad} text-right`}>Batch Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {TALLY_MAPPING.map((m) => (
                  <tr key={m.head}>
                    <td className={`${pad} font-semibold text-slate-900`}>{m.head}</td>
                    <td className={`${pad} font-mono text-indigo-700`}>{m.ledger}</td>
                    <td className={`${pad} text-slate-600`}>{m.wing}</td>
                    <td className={pad}>{m.gst}</td>
                    <td className={`${pad} text-right tabular-nums font-bold`}>{formatINR(m.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
