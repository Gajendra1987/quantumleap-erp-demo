import React, { useState, useEffect, useRef } from 'react'
import {
  IndianRupee, Search, CheckCircle2, FileSpreadsheet, AlertCircle, RotateCcw,
  Send, UserPlus, Download, X, Settings2, Archive, Landmark
} from 'lucide-react'
import { formatINR, normalizeIndianPhone, xmlEscape, csvCell, downloadCsvUtf8, stripClassSuffix } from '../data/mockData'
import StudentAvatar from './StudentAvatar'
import AttachmentPicker from './AttachmentPicker'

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
  state, initialTab, onChangeTab, focusedStudentId, density,
  onCollectFee, onAddStudent, onUpdateStudent, onArchiveStudent,
  onRequestWaiver, onToggleBounce, onCancelReceipt, onUpdateFeeConfig,
  onCreateRteClaim, onOpenStudent360, onOpenReceipt, onTallySync, onNotify
}) {
  const [localTab, setLocalTab] = useState(initialTab || 'counter')
  const tab = initialTab || localTab
  const setTab = (t) => { setLocalTab(t); if (onChangeTab) onChangeTab(t) }
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState(focusedStudentId || state.students[0]?.id)
  const [mode, setMode] = useState('UPI')
  const [payRef, setPayRef] = useState('')
  const [payFiles, setPayFiles] = useState([])
  const [gstClass, setGstClass] = useState('exempt_999293')
  const [selectedSkuId, setSelectedSkuId] = useState('')
  const [includeTuition, setIncludeTuition] = useState(true)
  const [includeBus, setIncludeBus] = useState(true)
  const [includeFine, setIncludeFine] = useState(true)
  const [amountInput, setAmountInput] = useState('')
  const [waiverReason, setWaiverReason] = useState('')
  const [waiverAmt, setWaiverAmt] = useState('500')
  const [waiverFiles, setWaiverFiles] = useState([])
  const [showWaiverBox, setShowWaiverBox] = useState(false)
  const [cancelTarget, setCancelTarget] = useState(null)
  const [cancelReason, setCancelReason] = useState('')
  const [showAddStudent, setShowAddStudent] = useState(false)
  const [newSt, setNewSt] = useState({ name: '', grade: '7', sec: 'A', guardian: '', phone: '', busZone: 'Zone A', rte: false, concession: 'None', pending: '15000' })
  const [cfg, setCfg] = useState(state.feeConfig)

  const searchRef = useRef(null)
  const amountRef = useRef(null)
  const refInputRef = useRef(null)

  useEffect(() => { setCfg(state.feeConfig) }, [state.feeConfig])
  useEffect(() => { if (focusedStudentId) { setSelectedId(focusedStudentId); setSearch(''); setTab('counter') } }, [focusedStudentId])
  useEffect(() => { if (tab === 'counter') setTimeout(() => searchRef.current?.focus(), 40) }, [tab])
  useEffect(() => {
    setIncludeTuition(true); setIncludeBus(true); setIncludeFine(true)
  }, [selectedId])

  const activeStudents = state.students.filter((s) => s.active !== false)
  const selected = activeStudents.find((s) => s.id === selectedId) || activeStudents[0]

  const skus = state.storeSkus || []
  const activeSku = skus.find((k) => k.id === selectedSkuId) || skus[0]

  useEffect(() => {
    if (!selected) return
    if (gstClass === 'taxable') {
      if (activeSku) {
        const gross = Math.round((activeSku.price * (1 + Number(activeSku.gstPct || 0) / 100)) * 100) / 100
        setAmountInput(String(gross))
      } else {
        setAmountInput('2950')
      }
      return
    }
    if (selected.pending <= 0) { setAmountInput('0'); return }
    const total = (includeTuition ? Math.min(selected.tuition || 0, selected.pending) : 0) +
      (includeBus ? (selected.bus || 0) : 0) +
      (includeFine ? (selected.fine || 0) : 0) +
      (selected.bounceFeeDue || 0)
    setAmountInput(String(total > 0 ? Math.min(selected.pending, total) : selected.pending))
  }, [selected?.id, gstClass, activeSku?.id, includeTuition, includeBus, includeFine, selected?.pending, selected?.bounceFeeDue])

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

  // Live dynamic Tally summary (reconciles 100% with Daybook including Late Fines!)
  const liveTuitionSum = validReceipts.filter((r) => r.gstClass !== 'taxable').reduce((s, r) => s + (r.tuitionAmt ?? r.amount), 0)
  const liveBusSum = validReceipts.filter((r) => r.gstClass !== 'taxable').reduce((s, r) => s + (r.busAmt || 0), 0)
  const liveFineSum = validReceipts.filter((r) => r.gstClass !== 'taxable').reduce((s, r) => s + (r.fineAmt || 0), 0)
  const liveBounceSum = validReceipts.filter((r) => r.gstClass !== 'taxable').reduce((s, r) => s + (r.bounceAmt || 0), 0)
  const liveAdvanceSum = validReceipts.filter((r) => r.gstClass !== 'taxable').reduce((s, r) => s + (r.advanceAmt || 0), 0)
  const liveTaxableSum = validReceipts.filter((r) => r.gstClass === 'taxable').reduce((s, r) => s + r.amount, 0)
  const approvedWaiverSum = (state.waivers || []).filter((w) => w.status === 'approved').reduce((s, w) => s + Number(w.amount || 0), 0)
  const liveTallyRows = [
    { head: 'Tuition Fee', ledger: 'Tuition Fee Income (Exempt)', wing: `${state.brand?.schoolName || 'Trust'} A/C`, gst: 'Exempt (999293)', amount: liveTuitionSum },
    { head: 'Bus Transport', ledger: 'Transport Fee Society A/C', wing: 'Infra Society A/C', gst: 'Exempt (999294)', amount: liveBusSum },
    { head: 'Late Fine', ledger: 'Late Fine & Recovery Income', wing: `${state.brand?.schoolName || 'Trust'} A/C`, gst: 'Exempt (Ancillary)', amount: liveFineSum },
    ...(liveBounceSum > 0 ? [{ head: 'Bounce Fee Recovery', ledger: 'Student Receivable Clearing', wing: `${state.brand?.schoolName || 'Trust'} A/C`, gst: 'Clears BNC- Accrual', amount: liveBounceSum }] : []),
    ...(liveAdvanceSum > 0 ? [{ head: 'Advance Fee (Excess)', ledger: 'Advance Fee Liability', wing: 'Current Liability', gst: 'Unearned Revenue', amount: liveAdvanceSum }] : []),
    { head: 'Uniform & Books', ledger: 'Ancillary Sales (Itemized HSN)', wing: 'Campus Store Co. (GSTIN)', gst: 'HSN 4901 (0%) / 6205 (5%) / 4820 (12%)', amount: liveTaxableSum },
  ]
  const tallyGrandTotal = liveTuitionSum + liveBusSum + liveFineSum + liveBounceSum + liveAdvanceSum + liveTaxableSum
  const tallyVariance = Math.round((daybookTotal - tallyGrandTotal) * 100) / 100

  const handleCollect = () => {
    if (!selected) return
    // Guard against keyboard Enter bypass on RTE Quota students!
    if (selected.rte && gstClass !== 'taxable') {
      onNotify('Blocked: RTE Sec. 12(1)(c) students cannot be billed exempt tuition fees.')
      return
    }
    const amt = Number(amountInput)
    if (!amt || amt <= 0) return
    // Indian school accounting priority: Bounce Receivable -> Fine -> Tuition (Trust A/C) -> Bus (Society A/C) -> Advance Fee Liability
    let rem = amt
    let bounceAmt = 0
    let fineAmt = 0
    let tuitionAmt = 0
    let busAmt = 0
    let advanceAmt = 0
    let lineItems = null
    if (gstClass === 'taxable' && activeSku) {
      const rate = Number(activeSku.gstPct || 0)
      const baseAmt = Math.round((amt / (1 + rate / 100)) * 100) / 100
      const gstAmt = Math.round((amt - baseAmt) * 100) / 100
      lineItems = [{ code: activeSku.code, name: activeSku.name, hsn: activeSku.hsn, gstPct: rate, baseAmt, gstAmt, totalAmt: amt }]
    } else if (gstClass !== 'taxable') {
      bounceAmt = Math.min(rem, selected.bounceFeeDue || 0); rem -= bounceAmt
      if (includeFine) { fineAmt = Math.min(rem, selected.fine || 0); rem -= fineAmt }
      if (includeTuition) { tuitionAmt = Math.min(rem, selected.tuition || 0); rem -= tuitionAmt }
      if (includeBus) { busAmt = Math.min(rem, selected.bus || 0); rem -= busAmt }
      if (rem > 0) advanceAmt = Math.round(rem * 100) / 100 // Real Current Liability — NEVER prematurely booked as Tuition Income!
    }
    onCollectFee({ studentId: selected.id, studentName: selected.name, amount: amt, bounceAmt, fineAmt, tuitionAmt, busAmt, advanceAmt, lineItems, mode, ref: payRef.trim(), gstClass, attachments: payFiles })
    setPayRef('')
    setPayFiles([])
  }

  // Balanced Double-Entry Tally Prime XML — emits BOTH original Receipt AND sequential Journal reversal on reversedDate, XML-escaped, .toFixed(2), separate Store bank A/C!
  const handleExportTallyXml = () => {
    if (Math.abs(tallyVariance) > 0.009) {
      onNotify(`Blocked XML export: ₹${tallyVariance} reconciliation variance detected!`)
      return
    }
    const fmt = (n) => Number(n || 0).toFixed(2)
    const vouchers = state.receipts.flatMap((r) => {
      const isTax = r.gstClass === 'taxable'
      const cObj = (state.campusMaster || []).find((c) => c.id === r.campus)
      const cTag = cObj?.short || 'Pune'
      const bankLedger = xmlEscape(
        r.mode === 'Cash'
          ? (isTax ? `Cash-in-Hand Store Drawer (${cTag})` : `Cash-in-Hand Trust Counter (${cTag})`)
          : (isTax ? (cObj?.storeBank || 'Store GSTIN Current A/C') : (cObj?.trustBank || 'Trust Current A/C'))
      )
      // Itemized SKU tax lines (0% books HSN 4901, 5% apparel, 12% notebooks — NO flat 18%!)
      const items = isTax
        ? (r.lineItems?.length ? r.lineItems : [{ name: 'Store Sale', hsn: '4901', gstPct: 0, baseAmt: r.amount, gstAmt: 0, totalAmt: r.amount }])
        : []
      const buildTaxLegs = (sign) => {
        const legs = []
        items.forEach((it) => {
          const base = Number(it.baseAmt || 0)
          const half = Math.round((Number(it.gstAmt || 0) / 2) * 100) / 100
          const other = Math.round((Number(it.gstAmt || 0) - half) * 100) / 100
          const label = it.gstPct === 0 ? `Store Books Exempt (HSN ${it.hsn})` : `Store Sales ${it.gstPct}% GST (HSN ${it.hsn})`
          legs.push(`      <ALLLEDGERENTRIES.LIST><LEDGERNAME>${xmlEscape(label)}</LEDGERNAME><ISDEEMEDPOSITIVE>${sign < 0 ? 'Yes' : 'No'}</ISDEEMEDPOSITIVE><AMOUNT>${sign < 0 ? '-' : ''}${fmt(base)}</AMOUNT></ALLLEDGERENTRIES.LIST>`)
          if (half > 0) legs.push(`      <ALLLEDGERENTRIES.LIST><LEDGERNAME>Output CGST (${it.gstPct / 2}%)</LEDGERNAME><ISDEEMEDPOSITIVE>${sign < 0 ? 'Yes' : 'No'}</ISDEEMEDPOSITIVE><AMOUNT>${sign < 0 ? '-' : ''}${fmt(half)}</AMOUNT></ALLLEDGERENTRIES.LIST>`)
          if (other > 0) legs.push(`      <ALLLEDGERENTRIES.LIST><LEDGERNAME>Output SGST (${it.gstPct / 2}%)</LEDGERNAME><ISDEEMEDPOSITIVE>${sign < 0 ? 'Yes' : 'No'}</ISDEEMEDPOSITIVE><AMOUNT>${sign < 0 ? '-' : ''}${fmt(other)}</AMOUNT></ALLLEDGERENTRIES.LIST>`)
        })
        return legs
      }
      // Unified canonical Tally student ledger name across Receipts, Credit Notes & BNC-
      const canonicalName = stripClassSuffix(r.allocations?.[0]?.studentName || r.studentName)
      const party = xmlEscape(canonicalName)
      const narr = xmlEscape(`${r.mode} ${r.ref || ''}`.trim())
      const rcptNo = xmlEscape(r.receiptNo)
      const safeDate = xmlEscape(String(r.date || '').replace(/-/g, ''))

      // 1. Always emit the original Receipt voucher (never drop it on bounce/cancel!)
      const origLegs = [`      <ALLLEDGERENTRIES.LIST><LEDGERNAME>${bankLedger}</LEDGERNAME><ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE><AMOUNT>-${fmt(r.amount)}</AMOUNT></ALLLEDGERENTRIES.LIST>`]
      if (isTax) {
        origLegs.push(...buildTaxLegs(+1))
      } else {
        const t = r.tuitionAmt ?? 0
        const b = r.busAmt || 0
        const f = r.fineAmt || 0
        const bn = r.bounceAmt || 0
        const adv = r.advanceAmt || 0
        if (t > 0) origLegs.push(`      <ALLLEDGERENTRIES.LIST><LEDGERNAME>Tuition Fee Income (Exempt 999293)</LEDGERNAME><ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE><AMOUNT>${fmt(t)}</AMOUNT></ALLLEDGERENTRIES.LIST>`)
        if (b > 0) origLegs.push(`      <ALLLEDGERENTRIES.LIST><LEDGERNAME>Transport Fee Society A/C (Exempt 999294)</LEDGERNAME><ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE><AMOUNT>${fmt(b)}</AMOUNT></ALLLEDGERENTRIES.LIST>`)
        if (f > 0) origLegs.push(`      <ALLLEDGERENTRIES.LIST><LEDGERNAME>Late Fine &amp; Recovery Income</LEDGERNAME><ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE><AMOUNT>${fmt(f)}</AMOUNT></ALLLEDGERENTRIES.LIST>`)
        if (bn > 0) origLegs.push(`      <ALLLEDGERENTRIES.LIST><LEDGERNAME>${party}</LEDGERNAME><ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE><AMOUNT>${fmt(bn)}</AMOUNT></ALLLEDGERENTRIES.LIST>`)
        if (adv > 0) origLegs.push(`      <ALLLEDGERENTRIES.LIST><LEDGERNAME>Advance Fee Liability (Current Liability)</LEDGERNAME><ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE><AMOUNT>${fmt(adv)}</AMOUNT></ALLLEDGERENTRIES.LIST>`)
      }
      const out = [
        `  <TALLYMESSAGE><VOUCHER VCHTYPE="Receipt" ACTION="Create">\n    <DATE>${safeDate}</DATE>\n    <VOUCHERNUMBER>${rcptNo}</VOUCHERNUMBER>\n    <PARTYLEDGERNAME>${party}</PARTYLEDGERNAME>\n    <NARRATION>${narr}</NARRATION>\n${origLegs.join('\n')}\n  </VOUCHER></TALLYMESSAGE>`,
      ]

      // 2. If bounced/cancelled, emit balanced reversal Journal on reversedDate reversing EXACT sub-heads (+ ₹500 bounce fee if bounced)
      if (r.bounced || r.cancelled) {
        const revDate = xmlEscape(String(r.reversedDate || state.workingDate).replace(/-/g, ''))
        const revLegs = []
        if (isTax) {
          revLegs.push(...buildTaxLegs(-1))
        } else {
          const t = r.tuitionAmt ?? 0
          const b = r.busAmt || 0
          const f = r.fineAmt || 0
          const bn = r.bounceAmt || 0
          const adv = r.advanceAmt || 0
          if (t > 0) revLegs.push(`      <ALLLEDGERENTRIES.LIST><LEDGERNAME>Tuition Fee Income (Exempt 999293)</LEDGERNAME><ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE><AMOUNT>-${fmt(t)}</AMOUNT></ALLLEDGERENTRIES.LIST>`)
          if (b > 0) revLegs.push(`      <ALLLEDGERENTRIES.LIST><LEDGERNAME>Transport Fee Society A/C (Exempt 999294)</LEDGERNAME><ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE><AMOUNT>-${fmt(b)}</AMOUNT></ALLLEDGERENTRIES.LIST>`)
          if (f > 0) revLegs.push(`      <ALLLEDGERENTRIES.LIST><LEDGERNAME>Late Fine &amp; Recovery Income</LEDGERNAME><ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE><AMOUNT>-${fmt(f)}</AMOUNT></ALLLEDGERENTRIES.LIST>`)
          if (bn > 0) revLegs.push(`      <ALLLEDGERENTRIES.LIST><LEDGERNAME>${party}</LEDGERNAME><ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE><AMOUNT>-${fmt(bn)}</AMOUNT></ALLLEDGERENTRIES.LIST>`)
          if (adv > 0) revLegs.push(`      <ALLLEDGERENTRIES.LIST><LEDGERNAME>Advance Fee Liability (Current Liability)</LEDGERNAME><ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE><AMOUNT>-${fmt(adv)}</AMOUNT></ALLLEDGERENTRIES.LIST>`)
        }
        revLegs.push(`      <ALLLEDGERENTRIES.LIST><LEDGERNAME>${bankLedger}</LEDGERNAME><ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE><AMOUNT>${fmt(r.amount)}</AMOUNT></ALLLEDGERENTRIES.LIST>`)
        out.push(`  <TALLYMESSAGE><VOUCHER VCHTYPE="Journal" ACTION="Create">\n    <DATE>${revDate}</DATE>\n    <VOUCHERNUMBER>REV-${rcptNo}</VOUCHERNUMBER>\n    <PARTYLEDGERNAME>${party}</PARTYLEDGERNAME>\n    <NARRATION>${xmlEscape(`REVERSAL (${r.bounced ? 'Cheque Bounced' : 'Cancelled'}) of ${r.receiptNo}`)}</NARRATION>\n${revLegs.join('\n')}\n  </VOUCHER></TALLYMESSAGE>`)
        if (r.bounced) {
          out.push(`  <TALLYMESSAGE><VOUCHER VCHTYPE="Journal" ACTION="Create">\n    <DATE>${revDate}</DATE>\n    <VOUCHERNUMBER>BNC-${rcptNo}</VOUCHERNUMBER>\n    <PARTYLEDGERNAME>${party}</PARTYLEDGERNAME>\n    <NARRATION>${xmlEscape(`Accrued cheque bounce charge on ${r.receiptNo}`)}</NARRATION>\n      <ALLLEDGERENTRIES.LIST><LEDGERNAME>${party}</LEDGERNAME><ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE><AMOUNT>-500.00</AMOUNT></ALLLEDGERENTRIES.LIST>\n      <ALLLEDGERENTRIES.LIST><LEDGERNAME>Cheque Bounce Recovery Income (Accrual)</LEDGERNAME><ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE><AMOUNT>500.00</AMOUNT></ALLLEDGERENTRIES.LIST>\n  </VOUCHER></TALLYMESSAGE>`)
        }
      }
      return out
    })
    // 3. Emit Credit Note vouchers for approved waivers (uses approval date & unified canonical student ledger)
    const waiverVouchers = (state.waivers || []).filter((w) => w.status === 'approved').map((w) => {
      const wDate = xmlEscape(String(w.approvedDate || state.workingDate).replace(/-/g, ''))
      const wParty = xmlEscape(stripClassSuffix(w.studentName))
      return `  <TALLYMESSAGE><VOUCHER VCHTYPE="Credit Note" ACTION="Create">\n    <DATE>${wDate}</DATE>\n    <VOUCHERNUMBER>CN-${xmlEscape(w.id)}</VOUCHERNUMBER>\n    <PARTYLEDGERNAME>${wParty}</PARTYLEDGERNAME>\n    <NARRATION>${xmlEscape(`Approved waiver ${w.id}: ${w.reason}`)}</NARRATION>\n      <ALLLEDGERENTRIES.LIST><LEDGERNAME>Fee Concessions &amp; Waivers Allowed</LEDGERNAME><ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE><AMOUNT>-${fmt(w.amount)}</AMOUNT></ALLLEDGERENTRIES.LIST>\n      <ALLLEDGERENTRIES.LIST><LEDGERNAME>${wParty}</LEDGERNAME><ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE><AMOUNT>${fmt(w.amount)}</AMOUNT></ALLLEDGERENTRIES.LIST>\n  </VOUCHER></TALLYMESSAGE>`
    })
    const xml = `<ENVELOPE><HEADER><TALLYREQUEST>Import Data</TALLYREQUEST></HEADER><BODY><IMPORTDATA><REQUESTDESC><REPORTNAME>Vouchers</REPORTNAME></REQUESTDESC><REQUESTDATA>\n${[...vouchers, ...waiverVouchers].join('\n')}\n</REQUESTDATA></IMPORTDATA></BODY></ENVELOPE>`
    downloadBlob(xml, `quantumleap-tally-balanced-${state.workingDate}.xml`, 'application/xml')
    onTallySync()
  }

  const handleExportDaybookCsv = () => {
    const header = 'ReceiptNo,Date,StudentId,StudentName,Mode,Reference,GSTClass,Amount,Status\n'
    const rows = state.receipts.map((r) => [r.receiptNo, r.date, r.studentId, r.studentName, r.mode, r.ref, r.gstClass, r.amount, r.bounced ? 'BOUNCED' : r.cancelled ? 'CANCELLED' : 'VALID'].map(csvCell).join(',')).join('\n')
    downloadCsvUtf8(header + rows, `daybook-${state.workingDate}.csv`)
    onNotify('Daybook CSV downloaded (formula-safe, UTF-8 BOM)!')
  }

  const handleAddStudentSubmit = (e) => {
    e.preventDefault()
    if (!newSt.name.trim() || !newSt.guardian.trim()) return
    onAddStudent({
      name: newSt.name.trim(), grade: newSt.grade, sec: newSt.sec, guardian: newSt.guardian.trim(),
      phone: normalizeIndianPhone(newSt.phone || '9876500001'), busZone: newSt.busZone, rte: newSt.rte,
      concession: newSt.rte ? 'RTE Sec. 12(1)(c)' : newSt.concession, pending: newSt.rte ? 0 : Number(newSt.pending) || 0,
    })
    setNewSt({ name: '', grade: '7', sec: 'A', guardian: '', phone: '', busZone: 'Zone A', rte: false, concession: 'None', pending: '15000' })
    setShowAddStudent(false)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            {{
              counter: 'Fee Counter',
              students: 'Student Master Directory',
              dues: 'Dues & RTE Claims',
              daybook: 'Daybook Ledger',
              tally: 'Balanced Tally Prime XML',
              config: 'Fee Policy & Rules',
            }[tab] || 'Finance, Students & Tally Sync'}
          </h1>
          <p className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
            <span>Working Date: <strong>{state.workingDate}</strong></span>
            <kbd className="rounded border border-slate-300 bg-white px-1 font-mono text-[10px]">F2</kbd>
            <span>· Exempt SAC 999293/94 vs. 18% GST ·</span>
            <kbd className="rounded border border-slate-300 bg-white px-1 font-mono text-[10px]">F8</kbd>
            <span>Fee</span>
            <kbd className="rounded border border-slate-300 bg-white px-1 font-mono text-[10px]">F9</kbd>
            <span>Daybook</span>
          </p>
        </div>
      </div>

      {/* FEE COUNTER (True Keyboard Chaining!) */}
      {tab === 'counter' && selected && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="flex items-center gap-2 border-b border-slate-200 px-3 py-2.5">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                ref={searchRef}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && filtered.length > 0) {
                    setSelectedId(filtered[0].id)
                    amountRef.current?.focus()
                  }
                }}
                placeholder="Type name/phone + Enter to jump to Amount..."
                className="w-full text-xs outline-none"
              />
              <button aria-label="Add existing student" onClick={() => setShowAddStudent(true)} title="Add student mid-year" className="rounded bg-indigo-50 p-1 text-indigo-700 hover:bg-indigo-100"><UserPlus className="h-3.5 w-3.5" /></button>
            </div>
            <div className="divide-y divide-slate-100 max-h-[430px] overflow-y-auto">
              {filtered.map((s) => (
                <button key={s.id} onClick={() => setSelectedId(s.id)} className={`flex w-full items-center justify-between px-3.5 py-2.5 text-left transition ${selected?.id === s.id ? 'bg-indigo-50 border-l-4 border-l-indigo-700' : 'hover:bg-slate-50'}`}>
                  <div>
                    <p className="text-xs font-semibold text-slate-900">{s.name} <span className="font-normal text-slate-400">· {s.grade}{s.sec}</span></p>
                    <p className="text-[11px] text-slate-500">{s.id} · {s.guardian}</p>
                  </div>
                  <div className="text-right">
                    {s.rte ? <span className="rounded-full bg-sky-50 border border-sky-200 px-2 py-0.5 text-[10px] font-semibold text-sky-800">RTE Quota</span> : s.pending > 0 ? <span className="tabular-nums text-xs font-bold text-rose-700">{formatINR(s.pending)}</span> : <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700"><CheckCircle2 className="h-3.5 w-3.5" /> Paid</span>}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <button onClick={() => onOpenStudent360(selected)} className="text-base font-bold text-indigo-800 hover:underline text-left">
                  {selected.name} <span className="text-xs font-normal text-slate-500">({selected.id} · Grade {selected.grade}{selected.sec} — View 360°)</span>
                </button>
                <p className="text-xs text-slate-500">Guardian: {selected.guardian} · {selected.phone} · Concession: <strong>{selected.concession}</strong></p>
              </div>
              {selected.rte && <span className="rounded-full bg-sky-50 border border-sky-200 px-2.5 py-1 text-[11px] font-semibold text-sky-800">State RTE: {formatINR(selected.rteDue)}</span>}
            </div>

            {/* Fee-Head Checkboxes (Installment & Split Routing!) OR Store SKU Picker */}
            {gstClass !== 'taxable' ? (
              <div className="grid grid-cols-3 gap-2.5 text-xs">
                <label className="cursor-pointer rounded-lg bg-slate-50 border border-slate-200 p-2.5 flex items-start gap-2">
                  <input type="checkbox" checked={includeTuition} onChange={() => setIncludeTuition(!includeTuition)} className="mt-0.5 accent-indigo-700" />
                  <div><p className="text-slate-500">Tuition (Trust A/C)</p><p className="font-bold tabular-nums text-slate-900">{formatINR(selected.tuition)}</p></div>
                </label>
                <label className="cursor-pointer rounded-lg bg-slate-50 border border-slate-200 p-2.5 flex items-start gap-2">
                  <input type="checkbox" checked={includeBus} onChange={() => setIncludeBus(!includeBus)} className="mt-0.5 accent-indigo-700" />
                  <div><p className="text-slate-500">Bus (Society A/C)</p><p className="font-bold tabular-nums text-slate-900">{formatINR(selected.bus)}</p></div>
                </label>
                <label className="cursor-pointer rounded-lg bg-rose-50/60 border border-rose-200 p-2.5 flex items-start gap-2">
                  <input type="checkbox" checked={includeFine} onChange={() => setIncludeFine(!includeFine)} className="mt-0.5 accent-rose-700" />
                  <div><p className="text-rose-700">Late Fine{selected.bounceFeeDue > 0 ? ` + BNC` : ''}</p><p className="font-bold tabular-nums text-rose-800">{formatINR((selected.fine || 0) + (selected.bounceFeeDue || 0))}</p></div>
                </label>
              </div>
            ) : (
              <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-3 text-xs space-y-1.5">
                <label className="block font-bold text-amber-900">Select Store SKU (HSN Tax Slab Applied Automatically)</label>
                <select value={activeSku?.id || ''} onChange={(e) => setSelectedSkuId(e.target.value)} className="w-full rounded border border-amber-300 bg-white px-2.5 py-1.5 font-medium">
                  {skus.map((k) => (
                    <option key={k.id} value={k.id}>{k.name} · HSN {k.hsn} · {k.gstPct === 0 ? '0% Exempt' : `${k.gstPct}% GST`} ({formatINR(k.price)} base)</option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">Invoice Series (GST)</label>
                <div className="grid grid-cols-2 gap-1.5 text-xs">
                  <button onClick={() => setGstClass('exempt_999293')} className={`rounded-lg border px-2 py-2 font-semibold ${gstClass === 'exempt_999293' ? 'border-emerald-600 bg-emerald-50 text-emerald-800' : 'border-slate-200 text-slate-600'}`}>Exempt (999293/94)</button>
                  <button onClick={() => setGstClass('taxable')} className={`rounded-lg border px-2 py-2 font-semibold ${gstClass === 'taxable' ? 'border-amber-600 bg-amber-50 text-amber-800' : 'border-slate-200 text-slate-600'}`}>Store (HSN GST)</button>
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
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">Amount (₹) · Enter</label>
                <input ref={amountRef} type="number" min={1} value={amountInput} onChange={(e) => setAmountInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { if (mode !== 'Cash' && !payRef.trim()) refInputRef.current?.focus(); else handleCollect() } }} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-bold tabular-nums outline-none focus:border-indigo-600" />
                {gstClass !== 'taxable' && !selected.rte && Number(amountInput) > selected.pending && (
                  <p className="text-[10px] font-semibold text-amber-700 mt-1">+{formatINR(Number(amountInput) - selected.pending)} excess will credit Advance Fee Liability</p>
                )}
              </div>
              <div className="sm:col-span-4">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">{mode === 'Cheque' ? 'Cheque # / Bank' : mode === 'UPI' ? 'UTR / Ref #' : 'Counter Note'}</label>
                <input ref={refInputRef} value={payRef} onChange={(e) => setPayRef(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') handleCollect() }} placeholder={mode === 'Cheque' ? 'HDFC #551029' : 'Auto if blank'} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-xs outline-none focus:border-indigo-600" />
              </div>
              <div className="sm:col-span-4">
                <button onClick={handleCollect} disabled={Number(amountInput) <= 0 || (selected.rte && gstClass !== 'taxable')} className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-800 disabled:opacity-40"><IndianRupee className="h-4 w-4" /> {selected.rte && gstClass !== 'taxable' ? 'RTE Quota (Govt.)' : 'Collect & Receipt'}</button>
              </div>
            </div>

            <div className="pt-0.5">
              <AttachmentPicker
                compact
                files={payFiles}
                onChange={setPayFiles}
                label={mode === 'Cheque' ? 'Attach cheque scan / slip' : mode === 'UPI' ? 'Attach UPI screenshot (optional)' : 'Attach deposit slip (optional)'}
              />
            </div>

            <div className="border-t border-slate-100 pt-3">
              {!showWaiverBox ? (
                <button onClick={() => setShowWaiverBox(true)} className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 hover:text-amber-800"><AlertCircle className="h-3.5 w-3.5" /> Request fine waiver (&gt;{formatINR(state.feeConfig.waiverApprovalLimit)} routes to Trustee) →</button>
              ) : (
                <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-3 space-y-2">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input type="number" value={waiverAmt} onChange={(e) => setWaiverAmt(e.target.value)} className="sm:w-28 rounded border border-amber-300 bg-white px-2 py-1.5 text-xs tabular-nums" placeholder="Amount ₹" />
                    <textarea rows={2} value={waiverReason} onChange={(e) => setWaiverReason(e.target.value)} className="flex-1 rounded border border-amber-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-amber-500" placeholder="Mandatory justification (e.g. hospitalization proof attached; sibling paid on time)" />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <AttachmentPicker compact files={waiverFiles} onChange={setWaiverFiles} label="Attach proof" sampleLabel="medical-discharge.pdf" />
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={() => { setShowWaiverBox(false); setWaiverFiles([]) }} className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-600">Cancel</button>
                      <button onClick={() => { if (!waiverReason.trim()) return; const wAmt = Math.min(Math.max(1, Number(waiverAmt) || 0), Math.max(1, selected.fine || selected.pending || 500)); onRequestWaiver({ studentId: selected.id, studentName: `${selected.name} (${selected.grade}${selected.sec})`, campus: selected.campus === 'jaipur' ? 'Jaipur North' : selected.campus === 'indore' ? 'Indore City' : 'Pune Main', amount: wAmt, reason: waiverReason.trim(), attachments: waiverFiles }); setWaiverReason(''); setWaiverFiles([]); setShowWaiverBox(false) }} className="inline-flex items-center gap-1 rounded bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white"><Send className="h-3 w-3" /> Send to Trustee</button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* STUDENT MASTER */}
      {tab === 'students' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-200">
            <div><h2 className="text-sm font-bold text-slate-900">Student Master Directory ({activeStudents.length} Active)</h2><p className="text-[11px] text-slate-500">Click any student name for full Student 360° profile</p></div>
            <button onClick={() => setShowAddStudent(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-800"><UserPlus className="h-3.5 w-3.5" /> Add Existing / Transfer Student</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-200"><tr><th className={pad}>Student / Adm No</th><th className={pad}>Class</th><th className={pad}>Guardian & Phone</th><th className={pad}>Bus Zone</th><th className={pad}>Concession</th><th className={pad}>Status / TC</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {state.students.map((s) => (
                  <tr key={s.id} className={s.active === false ? 'bg-slate-50 opacity-60' : 'hover:bg-slate-50'}>
                    <td className={pad}>
                      <div className="flex items-center gap-2.5">
                        <StudentAvatar name={s.name} id={s.id} />
                        <div>
                          <button onClick={() => onOpenStudent360(s)} className="font-semibold text-indigo-800 hover:underline text-left">{s.name}</button>
                          <div className="text-[10px] text-slate-400 font-mono">{s.id}</div>
                        </div>
                      </div>
                    </td>
                    <td className={pad}>{s.grade}{s.sec}</td>
                    <td className={pad}>{s.guardian} · {s.phone}</td>
                    <td className={pad}><select value={s.busZone} disabled={s.active === false} onChange={(e) => onUpdateStudent(s.id, { busZone: e.target.value, bus: state.feeConfig.busZones[e.target.value] ?? 0 })} className="rounded border border-slate-200 bg-white px-1.5 py-1 text-[11px]">{Object.keys(state.feeConfig.busZones).map((z) => <option key={z}>{z}</option>)}</select></td>
                    <td className={pad}>{s.concession}</td>
                    <td className={pad}>{s.active === false ? <span className="rounded bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-600">TC Issued</span> : <button onClick={() => onArchiveStudent(s.id)} className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 hover:underline"><Archive className="h-3 w-3" /> Issue TC</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PENDING & RTE CLAIM BATCH */}
      {tab === 'dues' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-sky-950 flex items-center gap-2"><Landmark className="h-4 w-4 text-sky-700" /> RTE Sec. 12(1)(c) State Govt. Reimbursement Claims</h2>
              <p className="text-xs text-sky-800">Isolated from parent bad-debt aging · Track Sanctioned vs. Payout status</p>
            </div>
            <button onClick={onCreateRteClaim} className="rounded-lg bg-sky-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-sky-800">Generate Q{state.rteClaims.length + 1} Claim Batch</button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            {state.rteClaims.map((c) => (
              <div key={c.id} className="rounded-lg border border-slate-200 bg-white p-3 flex items-center justify-between">
                <div><strong className="text-slate-900">{c.period}</strong><p className="text-[11px] text-slate-500">{c.students} students · {c.id}</p></div>
                <div className="text-right"><p className="font-bold tabular-nums">{formatINR(c.amount)}</p><span className={`text-[10px] font-bold uppercase ${c.status === 'Settled' ? 'text-emerald-700' : 'text-amber-700'}`}>{c.status}</span></div>
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase text-slate-500 border-b border-slate-200"><tr><th className={pad}>Student</th><th className={pad}>Ledger Bucket</th><th className={pad}>Concession</th><th className={`${pad} text-right`}>Overdue</th><th className={`${pad} text-right`}>Balance</th><th className={pad}>Action</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {activeStudents.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className={pad}><button onClick={() => onOpenStudent360(s)} className="font-medium text-indigo-800 hover:underline">{s.name}</button> <span className="text-slate-400">({s.id})</span></td>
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
            <button onClick={handleExportDaybookCsv} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Download className="h-3.5 w-3.5" /> Export CSV</button>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase text-slate-500 border-b border-slate-200"><tr><th className={pad}>Receipt #</th><th className={pad}>Student</th><th className={pad}>Mode & Ref</th><th className={pad}>GST Class</th><th className={`${pad} text-right`}>Amount</th><th className={pad}>Actions</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {state.receipts.map((r) => (
                  <tr key={r.receiptNo} className={r.bounced || r.cancelled ? 'bg-rose-50/40 line-through opacity-70' : 'hover:bg-slate-50'}>
                    <td className={`${pad} font-mono font-semibold`}>{r.receiptNo}</td><td className={pad}>{r.studentName}</td><td className={`${pad} text-slate-600`}>{r.mode} · {r.ref}</td><td className={pad}>{r.gstClass === 'taxable' ? 'Taxable 18%' : 'Exempt 999293/94'}</td><td className={`${pad} text-right tabular-nums font-bold`}>{formatINR(r.amount)}</td>
                    <td className={`${pad} space-x-2 no-underline`}>
                      <button onClick={() => onOpenReceipt(r)} className="text-xs font-semibold text-indigo-700 hover:underline">PDF</button>
                      {r.mode === 'Cheque' && !r.bounced && !r.cancelled && <button onClick={() => onToggleBounce(r.receiptNo)} className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 hover:underline"><RotateCcw className="h-3 w-3" /> Bounce</button>}
                      {!r.bounced && !r.cancelled && <button onClick={() => { setCancelTarget(r); setCancelReason('') }} className="text-xs font-semibold text-slate-500 hover:text-rose-700">Reverse</button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* LIVE BALANCED TALLY XML */}
      {tab === 'tally' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2"><FileSpreadsheet className="h-4 w-4 text-emerald-600" /> Balanced Double-Entry Tally Prime XML</h2>
              <p className="text-xs text-slate-500">Live reconciled against Daybook ({formatINR(daybookTotal)}) · Emits Dr Bank/Cash + Cr Exempt/Taxable legs</p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`rounded-full px-3 py-1 text-xs font-semibold border ${Math.abs(tallyVariance) < 0.01 ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'}`}>Variance: {formatINR(tallyVariance)} {Math.abs(tallyVariance) < 0.01 ? '✓' : '⚠'}</span>
              <button onClick={handleExportTallyXml} className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-800"><Download className="h-3.5 w-3.5" /> {state.tallySyncedAt ? `Download XML (${state.tallySyncedAt})` : 'Download Tally XML'}</button>
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase text-slate-500 border-b border-slate-200"><tr><th className={pad}>Fee Head</th><th className={pad}>Mapped Tally Ledger</th><th className={pad}>Payout Entity</th><th className={pad}>GST Class</th><th className={`${pad} text-right`}>Live Batch Total</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {liveTallyRows.map((m) => (
                  <tr key={m.head}><td className={`${pad} font-semibold`}>{m.head}</td><td className={`${pad} font-mono text-indigo-700`}>{m.ledger}</td><td className={pad}>{m.wing}</td><td className={pad}>{m.gst}</td><td className={`${pad} text-right tabular-nums font-bold`}>{formatINR(m.amount)}</td></tr>
                ))}
                <tr className="bg-slate-50 font-bold"><td className={pad} colSpan={4}>Total Balanced Credits (= Debit Bank/Cash)</td><td className={`${pad} text-right tabular-nums text-emerald-700`}>{formatINR(tallyGrandTotal)}</td></tr>
                {approvedWaiverSum > 0 && (
                  <tr className="bg-indigo-50/50 text-indigo-900"><td className={pad} colSpan={4}>+ Approved Waiver Credit Notes (non-cash Journal/CN vouchers included in XML)</td><td className={`${pad} text-right tabular-nums font-bold`}>{formatINR(approvedWaiverSum)}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* FEE RULES CONFIG */}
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

      {showAddStudent && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" onClick={() => setShowAddStudent(false)}>
          <form onSubmit={handleAddStudentSubmit} className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-3.5 bg-slate-50 border-b border-slate-200"><h2 className="text-sm font-bold text-slate-900">Add Existing / Transfer Student</h2><button aria-label="Close modal" type="button" onClick={() => setShowAddStudent(false)}><X className="h-4 w-4 text-slate-400" /></button></div>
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
              <label className="flex items-center gap-2 font-medium text-slate-700"><input type="checkbox" checked={newSt.rte} onChange={(e) => setNewSt({ ...newSt, rte: e.target.checked })} /> RTE Section 12(1)(c) Quota Student</label>
            </div>
            <div className="flex justify-end gap-2 px-5 py-3 bg-slate-50 border-t border-slate-200"><button type="button" onClick={() => setShowAddStudent(false)} className="rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold">Cancel</button><button type="submit" className="rounded bg-indigo-700 px-4 py-1.5 text-xs font-bold text-white">Create Student & Ledger</button></div>
          </form>
        </div>
      )}

      {cancelTarget && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" onClick={() => setCancelTarget(null)}>
          <div className="w-full max-w-sm rounded-xl bg-white border border-slate-200 p-5 space-y-3 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-sm font-bold text-slate-900">Reverse Receipt #{cancelTarget.receiptNo}</h3>
            <p className="text-xs text-slate-600">Posts immutable reversal restoring {formatINR(cancelTarget.amount)} to {cancelTarget.studentName}.</p>
            <input value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} placeholder="Mandatory reason" className="w-full rounded border border-slate-300 px-3 py-2 text-xs" />
            <div className="flex justify-end gap-2"><button onClick={() => setCancelTarget(null)} className="rounded border border-slate-300 px-3 py-1.5 text-xs">Cancel</button><button disabled={!cancelReason.trim()} onClick={() => { onCancelReceipt(cancelTarget.receiptNo, cancelReason.trim()); setCancelTarget(null) }} className="rounded bg-rose-700 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-40">Confirm Reversal</button></div>
          </div>
        </div>
      )}
    </div>
  )
}
