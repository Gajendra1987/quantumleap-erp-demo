import React, { useState, useEffect, useCallback } from 'react'
import {
  LayoutDashboard, IndianRupee, BookOpen, Smartphone, Users, Rocket,
  Search, RotateCcw, Sparkles, SlidersHorizontal, X, CheckCircle2, Calendar
} from 'lucide-react'
import { DEMO_INITIAL_STATE, PERSONAS, formatINR } from './data/mockData'
import CommandPalette from './components/CommandPalette'
import ReceiptModal from './components/ReceiptModal'
import TrusteeView from './components/TrusteeView'
import FinanceView from './components/FinanceView'
import TeacherView from './components/TeacherView'
import ParentView from './components/ParentView'
import CrmView from './components/CrmView'
import OpsView from './components/OpsView'

const STORAGE_KEY = 'quantumleap_demo_state_v2'

const NAV_ITEMS = [
  { id: 'trustee', label: 'Command Center', icon: LayoutDashboard },
  { id: 'finance', label: 'Fees & Tally', icon: IndianRupee },
  { id: 'teacher', label: 'Academics', icon: BookOpen },
  { id: 'parent', label: 'Parent App', icon: Smartphone },
  { id: 'crm', label: 'Admissions CRM', icon: Users },
  { id: 'ops', label: 'Onboarding & Ops', icon: Rocket },
]

const nowLabel = () => new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })

export default function App() {
  const [state, setState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (!saved) return DEMO_INITIAL_STATE
      return { ...DEMO_INITIAL_STATE, ...JSON.parse(saved) }
    } catch {
      return DEMO_INITIAL_STATE
    }
  })

  const [personaId, setPersonaId] = useState('trustee')
  const [activeModule, setActiveModule] = useState('trustee')
  const [subTab, setSubTab] = useState(null)
  const [focusedStudentId, setFocusedStudentId] = useState(null)
  const [density, setDensity] = useState('comfort')
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [showDateModal, setShowDateModal] = useState(false)
  const [receiptModal, setReceiptModal] = useState(null)
  const [showTour, setShowTour] = useState(true)
  const [toast, setToast] = useState(null)

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)) } catch {}
  }, [state])

  const notify = useCallback((msg) => {
    setToast(msg)
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 4200)
  }, [])

  const withAudit = (prev, actor, action) => [
    { id: `AL-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, ts: `${state.workingDate} ${nowLabel()}`, actor, action },
    ...(prev.auditLogs || []),
  ].slice(0, 40)

  // Keyboard shortcuts (Ctrl+K, F2 Working Date, F8 Collect Fee, F9 Daybook, Esc)
  useEffect(() => {
    const onKey = (e) => {
      const inInput = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault(); setPaletteOpen((v) => !v)
      } else if (e.key === 'Escape') {
        setPaletteOpen(false); setReceiptModal(null); setShowDateModal(false)
      } else if (!inInput && e.key === 'F2') {
        e.preventDefault(); setShowDateModal(true)
      } else if (!inInput && e.key === 'F8') {
        e.preventDefault(); setActiveModule('finance'); setSubTab('counter'); notify('F8 — Fee Collection Counter opened')
      } else if (!inInput && e.key === 'F9') {
        e.preventDefault(); setActiveModule('finance'); setSubTab('daybook'); notify('F9 — Daybook opened')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [notify])

  const switchPersona = (p) => {
    setPersonaId(p.id); setActiveModule(p.module); setSubTab(null); setDensity(p.defaultDensity)
    notify(`Switched view to ${p.label} (${p.role})`)
  }

  const navigate = (mod, tab = null) => { setActiveModule(mod); setSubTab(tab) }

  // --- Finance & Student handlers ---
  const handleCollectFee = ({ studentId, studentName, amount, mode, ref, gstClass }) => {
    const receiptNo = `${gstClass === 'taxable' ? 'QL-TX' : 'QL-26'}-${4022 + state.receipts.length}`
    const newReceipt = {
      id: `rcpt-${Date.now()}`, receiptNo, studentId, studentName, amount, mode,
      ref: ref || (mode === 'UPI' ? `UTR${Math.floor(1000000000 + Math.random() * 8999999999)}` : mode === 'Cheque' ? `CHQ #${Math.floor(100000 + Math.random() * 899999)}` : 'COUNTER-CASH'),
      date: state.workingDate, gstClass,
      trust: gstClass === 'taxable' ? 'Campus Uniforms & Books Co. (18% GST)' : 'Vidya Education Trust',
      bounced: false, cancelled: false, isSeed: false,
    }
    setState((prev) => ({
      ...prev,
      receipts: [newReceipt, ...prev.receipts],
      students: prev.students.map((s) => s.id === studentId && gstClass !== 'taxable' ? { ...s, pending: Math.max(0, s.pending - amount), fine: 0, paidTotal: (s.paidTotal || 0) + amount } : s),
      auditLogs: withAudit(prev, 'Accountant', `Collected ${formatINR(amount)} (${mode}) for ${studentName} (#${receiptNo})`),
    }))
    setReceiptModal(newReceipt)
    notify(`Collected ${formatINR(amount)} (${mode}) — Daybook & Trustee dashboard updated live!`)
  }

  const handleAddStudent = (data) => {
    const id = `ADM-${201 + state.students.length}`
    const busFee = state.feeConfig.busZones[data.busZone] ?? 0
    setState((prev) => ({
      ...prev,
      students: [{ id, ...data, campus: 'pune', tuition: data.rte ? 0 : Math.max(0, data.pending - busFee), bus: data.rte ? 0 : busFee, fine: 0, rteDue: data.rte ? 18000 : 0, gstClass: 'exempt_999293', status: 'P', daysOverdue: 0, paidTotal: 0, active: true, apaar: '', pen: '' }, ...prev.students],
      auditLogs: withAudit(prev, 'Admin/Accountant', `Added student ${data.name} (${id}, Grade ${data.grade}${data.sec})`),
    }))
    notify(`Added ${data.name} as ${id} — ready in Fee Counter, Attendance & UDISE+!`)
  }

  const handleUpdateStudent = (id, patch) => {
    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) => (s.id === id ? { ...s, ...patch } : s)),
      auditLogs: withAudit(prev, 'Admin', `Updated profile for ${id} (${Object.keys(patch).join(', ')})`),
    }))
    notify(`Updated student ${id}.`)
  }

  const handleArchiveStudent = (id) => {
    const st = state.students.find((s) => s.id === id)
    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) => (s.id === id ? { ...s, active: false } : s)),
      auditLogs: withAudit(prev, 'Admin', `Issued TC & archived ${st?.name || id} (ledgers preserved)`),
    }))
    notify(`TC issued for ${st?.name || id} — historical receipts preserved.`)
  }

  const handleCancelReceipt = (receiptNo, reason) => {
    const r = state.receipts.find((x) => x.receiptNo === receiptNo)
    if (!r) return
    setState((prev) => ({
      ...prev,
      receipts: prev.receipts.map((x) => (x.receiptNo === receiptNo ? { ...x, cancelled: true } : x)),
      students: prev.students.map((s) => (s.id === r.studentId && r.gstClass !== 'taxable' ? { ...s, pending: s.pending + r.amount } : s)),
      auditLogs: withAudit(prev, 'Accountant', `Reversed #${receiptNo} (${formatINR(r.amount)}): ${reason}`),
    }))
    notify(`Receipt #${receiptNo} reversed — balance restored!`)
  }

  const handleToggleBounce = (receiptNo) => {
    const r = state.receipts.find((x) => x.receiptNo === receiptNo)
    if (!r) return
    setState((prev) => ({
      ...prev,
      receipts: prev.receipts.map((x) => (x.receiptNo === receiptNo ? { ...x, bounced: true } : x)),
      students: prev.students.map((s) => (s.id === r.studentId ? { ...s, pending: s.pending + r.amount + 500, fine: s.fine + 500 } : s)),
      auditLogs: withAudit(prev, 'Accountant', `Marked cheque #${receiptNo} bounced (+₹500 bounce fee)`),
    }))
    notify(`Cheque ${receiptNo} marked bounced — balance restored + ₹500 fee posted!`)
  }

  const handlePaySiblings = (targetId) => {
    const sibs = state.students.filter((s) => s.siblingGroup === 'SHARMA-1' && s.pending > 0 && (targetId === 'all' || s.id === targetId))
    const total = sibs.reduce((sum, s) => sum + s.pending, 0)
    if (total <= 0) return
    const receiptNo = `QL-26-${4022 + state.receipts.length}`
    const newReceipt = {
      id: `rcpt-${Date.now()}`, receiptNo,
      studentId: sibs[0].id,
      studentName: sibs.length > 1 ? 'Aarav & Diya Sharma (Combined)' : sibs[0].name,
      amount: total, mode: 'UPI', ref: `GPAY${Math.floor(100000000 + Math.random() * 899999999)}`,
      date: state.workingDate, gstClass: 'exempt_999293',
      trust: 'Vidya Education Trust (Split: Bus -> Society A/C)', bounced: false, cancelled: false, isSeed: false,
    }
    const ids = new Set(sibs.map((x) => x.id))
    setState((prev) => ({
      ...prev,
      receipts: [newReceipt, ...prev.receipts],
      students: prev.students.map((s) => (ids.has(s.id) ? { ...s, pending: 0, fine: 0 } : s)),
      auditLogs: withAudit(prev, 'Parent (UPI)', `Paid ${formatINR(total)} via 1-Tap UPI (#${receiptNo})`),
    }))
    setReceiptModal(newReceipt)
    notify(`1-Tap UPI succeeded! ${formatINR(total)} split automatically across Trust & Society accounts.`)
  }

  // --- CRM handlers ---
  const handleAddLead = (leadData) => {
    const id = `LD-${301 + state.leads.length}`
    const newLead = {
      id, childName: leadData.childName, grade: leadData.grade, parent: leadData.parent, phone: leadData.phone,
      source: leadData.source, stage: 'New', slaOverdue: false, siblingMatch: leadData.siblingMatch,
      kyc: { birth: 'pending', tc: leadData.grade === 'Nursery' || leadData.grade === 'LKG' ? 'na' : 'pending', marks: 'pending' },
      campus: leadData.campus, updated: 'Just now',
      notes: [{ ts: `Today ${nowLabel()}`, text: leadData.note }],
    }
    setState((prev) => ({
      ...prev,
      leads: [newLead, ...prev.leads],
      auditLogs: withAudit(prev, 'Counsellor', `Added enquiry ${leadData.childName} (${leadData.grade}, ${leadData.source}) -> ${id}`),
    }))
    notify(`Added ${leadData.childName} to New pipeline & sent 30-sec WhatsApp brochure drip!`)
  }

  const handleScheduleTour = (leadId, slot) => {
    setState((prev) => ({
      ...prev,
      leads: prev.leads.map((l) => (l.id === leadId ? { ...l, stage: 'Tour Booked', tourSlot: slot, slaOverdue: false, notes: [{ ts: `Today ${nowLabel()}`, text: `Campus tour scheduled: ${slot}` }, ...(l.notes || [])] } : l)),
      auditLogs: withAudit(prev, 'Counsellor', `Booked campus tour for ${leadId} (${slot})`),
    }))
    notify(`Tour booked for ${slot} — WhatsApp Maps pin queued!`)
  }

  const handleMarkLost = (leadId, reason) => {
    setState((prev) => ({
      ...prev,
      leads: prev.leads.map((l) => (l.id === leadId ? { ...l, stage: 'Lost', lostReason: reason, slaOverdue: false } : l)),
      auditLogs: withAudit(prev, 'Counsellor', `Marked lead ${leadId} Lost (${reason})`),
    }))
    notify(`Lead ${leadId} moved to Lost archive (${reason}).`)
  }

  const handleEnrolLead = (leadId) => {
    const lead = state.leads.find((l) => l.id === leadId)
    if (!lead) return
    const newAdm = `ADM-${201 + state.students.length}`
    setState((prev) => ({
      ...prev,
      leads: prev.leads.map((l) => (l.id === leadId ? { ...l, stage: 'Enrolled', slaOverdue: false } : l)),
      students: [{ id: newAdm, name: lead.childName, grade: lead.grade.replace('Grade ', '') || '1', sec: 'A', campus: 'pune', guardian: lead.parent, phone: lead.phone, pending: 22000, busZone: 'Zone A', rte: false, gstClass: 'exempt_999293', tuition: 18500, bus: 3500, fine: 0, concession: lead.siblingMatch ? 'Sibling 25% Tuition' : 'New Admission', status: 'P', daysOverdue: 0, paidTotal: 0, active: true, apaar: '', pen: '' }, ...prev.students],
      auditLogs: withAudit(prev, 'Counsellor', `Enrolled ${lead.childName} (${leadId} -> ${newAdm}) & created Fee Ledger`),
    }))
    notify(`${lead.childName} enrolled as ${newAdm}! Active Fee Ledger created & Welcome Kit queued.`)
  }

  const visibleNav = state.crmOnlyMode ? NAV_ITEMS.filter((n) => n.id === 'crm') : NAV_ITEMS

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto max-w-[1440px] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <img src="./favicon.svg" alt="QuantumLeap" className="h-8 w-8 rounded-lg shadow-xs" />
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold tracking-tight">QuantumLeap</span>
                <span className="rounded bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">DEMO v2</span>
              </div>
              <p className="text-[10px] text-slate-500 hidden sm:block">Zero-Training Indian K-12 School OS</p>
            </div>
          </div>

          <div className="flex items-center gap-1 overflow-x-auto max-w-full rounded-full border border-slate-200 bg-slate-100 p-0.5 text-xs">
            {PERSONAS.map((p) => (
              <button key={p.id} onClick={() => switchPersona(p)} className={`whitespace-nowrap rounded-full px-3 py-1 font-semibold transition ${personaId === p.id ? 'bg-indigo-700 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'}`} title={p.desc}>{p.label}</button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button onClick={() => setShowDateModal(true)} className="hidden lg:inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50" title="Change Working Date (F2)">
              <Calendar className="h-3.5 w-3.5 text-indigo-600" /> {state.workingDate} <kbd className="rounded border border-slate-300 bg-slate-50 px-1 font-mono text-[9px]">F2</kbd>
            </button>
            <button onClick={() => setPaletteOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-500 hover:bg-slate-100">
              <Search className="h-3.5 w-3.5" /> <span className="hidden md:inline">Search</span> <kbd className="hidden md:inline rounded border border-slate-300 bg-white px-1 font-mono text-[10px]">Ctrl+K</kbd>
            </button>
            <button onClick={() => setDensity(density === 'compact' ? 'comfort' : 'compact')} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50" title="Toggle density">
              <SlidersHorizontal className="h-3.5 w-3.5" />
            </button>
            <button onClick={() => { localStorage.removeItem(STORAGE_KEY); setState(DEMO_INITIAL_STATE); notify('Demo reset to fresh school snapshot.') }} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50" title="Reset demo">
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {showTour && (
        <div className="no-print border-b border-indigo-200 bg-indigo-50/80 px-4 py-2">
          <div className="mx-auto max-w-[1440px] flex items-center justify-between gap-2 text-xs text-indigo-950">
            <span className="flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 text-indigo-700 shrink-0" />
              <span><strong>Full End-to-End Workflows Live:</strong> Add a <strong>+ New Student Enquiry</strong> in CRM, add/TC students in <strong>Student Master</strong>, upload a real <strong>.csv</strong> in Onboarding, press <kbd className="rounded border border-indigo-300 bg-white px-1 font-mono text-[10px]">F2</kbd> Date / <kbd className="rounded border border-indigo-300 bg-white px-1 font-mono text-[10px]">F8</kbd> Fee Counter, or download real <strong>Tally XML</strong>.</span>
            </span>
            <button onClick={() => setShowTour(false)} className="rounded p-0.5 hover:bg-indigo-100"><X className="h-3.5 w-3.5" /></button>
          </div>
        </div>
      )}

      <div className="mx-auto w-full max-w-[1440px] flex-1 flex flex-col md:flex-row">
        <aside className="no-print md:w-56 shrink-0 border-b md:border-b-0 md:border-r border-slate-200 bg-white p-2.5 flex md:flex-col gap-1 overflow-x-auto">
          {visibleNav.map((n) => {
            const Icon = n.icon; const active = activeModule === n.id
            return (
              <button key={n.id} onClick={() => { setActiveModule(n.id); setSubTab(null) }} className={`flex items-center gap-2.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition ${active ? 'bg-indigo-50 text-indigo-800 border border-indigo-100' : 'text-slate-600 hover:bg-slate-50'}`}>
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-indigo-700' : 'text-slate-400'}`} /> {n.label}
              </button>
            )
          })}
          <div className="hidden md:block mt-auto pt-4 border-t border-slate-100 px-2 text-[10px] text-slate-400 space-y-1">
            <p className="font-semibold text-slate-500">Sprint 0 · Full Workflows</p>
            <p>Zero backend · EN + i18n-ready</p>
            <p>DPDP Act 2023 Compliant</p>
          </div>
        </aside>

        <main className="flex-1 p-4 md:p-6 min-w-0">
          {activeModule === 'trustee' && (
            <TrusteeView
              state={state} density={density}
              onApproveWaiver={(id) => { setState((p) => ({ ...p, waivers: p.waivers.map((w) => w.id === id ? { ...w, status: 'approved' } : w), auditLogs: withAudit(p, 'Trustee', `Approved waiver ${id}`) })); notify(`Waiver ${id} approved!`) }}
              onRejectWaiver={(id, note) => { setState((p) => ({ ...p, waivers: p.waivers.map((w) => w.id === id ? { ...w, status: 'rejected', decisionNote: note } : w), auditLogs: withAudit(p, 'Trustee', `Rejected waiver ${id}: ${note}`) })); notify(`Waiver ${id} rejected.`) }}
              onNudgeBucket={(bucket, count) => { setState((p) => ({ ...p, nudgedBuckets: [...p.nudgedBuckets, bucket], auditLogs: withAudit(p, 'Trustee', `Sent WA nudge batch to ${count} families (${bucket}d bucket)`) })); notify(`Queued WhatsApp UPI reminders for ${count} families!`) }}
              onJumpToStudent={(sid) => { setFocusedStudentId(sid); navigate('finance', 'counter') }}
              onNotify={notify}
            />
          )}

          {activeModule === 'finance' && (
            <FinanceView
              state={state} initialTab={subTab} focusedStudentId={focusedStudentId} density={density}
              onCollectFee={handleCollectFee}
              onAddStudent={handleAddStudent}
              onUpdateStudent={handleUpdateStudent}
              onArchiveStudent={handleArchiveStudent}
              onRequestWaiver={(w) => { setState((p) => ({ ...p, waivers: [{ id: `WV-${Date.now().toString().slice(-4)}`, ...w, requestedBy: 'R. Verma (Clerk)', status: 'pending', createdAt: 'Just now' }, ...p.waivers], auditLogs: withAudit(p, 'Clerk', `Requested waiver ${formatINR(w.amount)} for ${w.studentName}`) })); notify('Waiver routed live to Trustee Radar!') }}
              onToggleBounce={handleToggleBounce}
              onCancelReceipt={handleCancelReceipt}
              onUpdateFeeConfig={(feeConfig) => { setState((p) => ({ ...p, feeConfig, auditLogs: withAudit(p, 'Accountant', 'Updated fee policy & fine rules') })); notify('Fee policy rules saved!') }}
              onOpenReceipt={setReceiptModal}
              onTallySync={() => { setState((p) => ({ ...p, tallySyncedAt: nowLabel(), auditLogs: withAudit(p, 'Accountant', 'Exported Tally Prime XML batch (₹0.00 variance)') })); notify('Downloaded Tally Prime XML batch!') }}
              onNotify={notify}
            />
          )}

          {activeModule === 'teacher' && (
            <TeacherView
              state={state} initialTab={subTab}
              onToggleAttendance={(id, status) => setState((p) => ({ ...p, students: p.students.map((s) => (s.id === id ? { ...s, status } : s)) }))}
              onMarkAllPresent={(cls) => { setState((p) => ({ ...p, students: p.students.map((s) => (cls === 'All' || `${s.grade}${s.sec}` === cls ? { ...s, status: 'P' } : s)) })); notify(`Marked ${cls} all Present!`) }}
              onSubmitAttendance={(absentCount, cls) => { setState((p) => ({ ...p, auditLogs: withAudit(p, 'Teacher', `Submitted ${cls} attendance (${absentCount} absent)`) })); notify(absentCount > 0 ? `Saved ${cls}! ${absentCount} absent parent WA alerts queued (<60s).` : `Saved ${cls}! 100% present.`) }}
              onAddDiary={({ subject, title, consentRequired }) => { setState((p) => ({ ...p, diary: [{ id: `DR-${Date.now()}`, subject, title, consentRequired, meta: `Grade 7A · Just now · Compressed <150 KB`, ack: 1, total: 42 }, ...p.diary] })); notify('Diary circular posted & pushed!') }}
              onApproveLeave={(id) => { const lv = state.leaves.find((l) => l.id === id); setState((p) => ({ ...p, leaves: p.leaves.map((l) => (l.id === id ? { ...l, status: 'approved' } : l)), students: lv ? p.students.map((s) => (s.id === lv.studentId ? { ...s, status: 'L', leaveNote: lv.reason } : s)) : p.students })); notify('Leave approved & synced as L!') }}
              onDeclineLeave={(id) => { setState((p) => ({ ...p, leaves: p.leaves.map((l) => (l.id === id ? { ...l, status: 'declined' } : l)) })); notify('Leave declined.') }}
              onUpdateMark={(sid, val) => setState((p) => ({ ...p, marks: { ...p.marks, [sid]: val } }))}
              onAddAbsenceSub={(data) => { setState((p) => ({ ...p, substitutions: [{ id: `SUB-${Date.now()}`, ...data, assignedTo: null }, ...p.substitutions] })); notify(`Logged absence for ${data.absentTeacher} — free teachers ranked!`) }}
              onAssignSub={(subId, name) => { setState((p) => ({ ...p, substitutions: p.substitutions.map((x) => (x.id === subId ? { ...x, assignedTo: name } : x)), auditLogs: withAudit(p, 'Principal', `Assigned substitute ${name}`) })); notify(`Assigned ${name} & pushed alert!`) }}
              onNotify={notify}
            />
          )}

          {activeModule === 'parent' && (
            <ParentView
              state={state}
              onPaySiblings={handlePaySiblings}
              onAckCircular={(id) => { setState((p) => ({ ...p, circularsAck: { ...p.circularsAck, [id]: true } })); notify('Circular acknowledged!') }}
              onSubmitLeave={(student, reason, dates) => { setState((p) => ({ ...p, leaves: [{ id: `LV-${Date.now()}`, studentId: student.id, studentName: `${student.name} (${student.grade}${student.sec})`, dates, reason, status: 'pending' }, ...p.leaves] })); notify('Leave sent to Class Teacher!') }}
              onBookPtm={(b) => { setState((p) => ({ ...p, ptmBookings: [...p.ptmBookings, b] })); notify(`PTM booked for ${b.student} — ${b.slot}!`) }}
              onUpdateConsent={(k) => { setState((p) => ({ ...p, dpdpConsents: { ...p.dpdpConsents, [k]: !p.dpdpConsents[k] }, auditLogs: withAudit(p, 'Parent', `Updated DPDP consent preference (${k})`) })); notify('DPDP consent updated.') }}
              onOpenReceipt={setReceiptModal}
            />
          )}

          {activeModule === 'crm' && (
            <CrmView
              state={state}
              onAddLead={handleAddLead}
              onAdvanceLead={(id) => { const st = ['New', 'Contacted', 'Tour Booked', 'Offered', 'Enrolled']; setState((p) => ({ ...p, leads: p.leads.map((l) => l.id === id ? { ...l, stage: st[Math.min(4, st.indexOf(l.stage) + 1)], slaOverdue: false } : l) })) }}
              onScheduleTour={handleScheduleTour}
              onMarkLost={handleMarkLost}
              onRestoreLead={(id) => { setState((p) => ({ ...p, leads: p.leads.map((l) => l.id === id ? { ...l, stage: 'New', lostReason: null } : l) })); notify(`Restored ${id} to New pipeline.`) }}
              onDeleteLead={(id) => { setState((p) => ({ ...p, leads: p.leads.filter((l) => l.id !== id) })); notify(`Deleted test lead ${id}.`) }}
              onAddLeadNote={(id, text) => { setState((p) => ({ ...p, leads: p.leads.map((l) => l.id === id ? { ...l, slaOverdue: false, notes: [{ ts: `Today ${nowLabel()}`, text }, ...(l.notes || [])] } : l) })); notify('Follow-up note logged!') }}
              onEnrolLead={handleEnrolLead}
              onUpdateKyc={(id, k, status) => { setState((p) => ({ ...p, leads: p.leads.map((l) => l.id === id ? { ...l, kyc: { ...l.kyc, [k]: status } } : l) })); notify(status === 'verified' ? 'KYC document verified!' : 'Re-upload requested on WhatsApp!') }}
              onToggleCrmOnly={() => setState((p) => ({ ...p, crmOnlyMode: !p.crmOnlyMode }))}
            />
          )}

          {activeModule === 'ops' && (
            <OpsView
              state={state} initialTab={subTab}
              onImportStudents={(rows) => {
                const start = state.students.length
                const mapped = rows.map((r, i) => ({
                  id: `IMP-${300 + start + i}`, name: r.name, grade: r.grade, sec: r.sec, campus: 'pune', guardian: r.guardian, phone: r.phone,
                  pending: r.rte ? 0 : r.pending, rteDue: r.rte ? 18000 : 0, busZone: r.busZone || 'None', rte: r.rte,
                  gstClass: 'exempt_999293', tuition: r.rte ? 0 : r.pending, bus: 0, fine: 0, concession: r.rte ? 'RTE Sec. 12(1)(c)' : 'Migrated',
                  status: 'P', daysOverdue: r.pending > 0 ? 18 : 0, paidTotal: 0, active: true, apaar: '', pen: '',
                }))
                setState((p) => ({ ...p, students: [...mapped, ...p.students], auditLogs: withAudit(p, 'Onboarding', `Imported ${mapped.length} students via AI CSV Mapper`) }))
                notify(`Imported ${mapped.length} students into live Student Master & Fee Ledger!`)
              }}
              onAddStaff={(st) => {
                const b = Number(st.basic) || 30000; const h = Math.round(b * 0.4)
                setState((p) => ({ ...p, staff: [{ id: `ST-${Date.now()}`, name: st.name, role: st.role, regime: 'New', basic: b, hra: h, pf: Math.min(1800, Math.round(b * 0.12)), esi: b <= 21000 ? Math.round(b * 0.0075) : 0, pt: 200, tds: b > 40000 ? 2500 : 0 }, ...p.staff] }))
                notify(`Added ${st.name} to Payroll!`)
              }}
              onToggleRegime={(id) => setState((p) => ({ ...p, staff: p.staff.map((s) => s.id === id ? { ...s, regime: s.regime === 'New' ? 'Old' : 'New', tds: s.regime === 'New' ? Math.round(s.tds * 1.15) : Math.round(s.tds * 0.87) } : s) }))}
              onAddVisitor={(v) => { setState((p) => ({ ...p, visitors: [{ id: `VS-${Date.now()}`, name: v.name, purpose: v.purpose, phone: '+91 98xxx xxxxx', host: 'Office', timeIn: nowLabel(), status: 'Inside' }, ...p.visitors], auditLogs: withAudit(p, 'Gate Guard', `Checked in visitor ${v.name} (${v.purpose})`) })); notify(`Visitor ${v.name} checked in!`) }}
              onFixUdise={(sid) => { setState((p) => ({ ...p, students: p.students.map((s) => s.id === sid ? { ...s, apaar: s.apaar || `AP-${Math.floor(1000 + Math.random() * 9000)}`, pen: s.pen || `PEN-${Math.floor(10000 + Math.random() * 90000)}` } : s) })); notify(`UDISE+ APAAR/PEN verified & filled for ${sid}!`) }}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      {/* F2 Working Date Modal */}
      {showDateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" onClick={() => setShowDateModal(false)}>
          <div className="w-full max-w-xs rounded-xl bg-white border border-slate-200 p-5 space-y-3 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-sm font-bold">Working Date (Tally `F2`)</h3>
            <input type="date" value={state.workingDate} onChange={(e) => setState((p) => ({ ...p, workingDate: e.target.value }))} className="w-full rounded border border-slate-300 px-3 py-2 text-sm" />
            <button onClick={() => { setShowDateModal(false); notify(`Working date set to ${state.workingDate}`) }} className="w-full rounded bg-indigo-700 py-2 text-xs font-bold text-white">Apply Date</button>
          </div>
        </div>
      )}

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} students={state.students} onNavigate={navigate} onSelectStudent={(sid) => { setFocusedStudentId(sid); navigate('finance', 'counter') }} />
      <ReceiptModal receipt={receiptModal} onClose={() => setReceiptModal(null)} onNotify={notify} />

      {toast && (
        <div className="no-print fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-xs font-medium text-white shadow-xl max-w-sm">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  )
}
