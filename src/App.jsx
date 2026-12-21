import React, { useState, useEffect, useCallback } from 'react'
import {
  LayoutDashboard, IndianRupee, BookOpen, Smartphone, Users, Rocket,
  Search, RotateCcw, Sparkles, SlidersHorizontal, X, CheckCircle2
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

const STORAGE_KEY = 'quantumleap_demo_state_v1'

const NAV_ITEMS = [
  { id: 'trustee', label: 'Command Center', icon: LayoutDashboard },
  { id: 'finance', label: 'Fees & Tally', icon: IndianRupee },
  { id: 'teacher', label: 'Academics', icon: BookOpen },
  { id: 'parent', label: 'Parent App', icon: Smartphone },
  { id: 'crm', label: 'Admissions CRM', icon: Users },
  { id: 'ops', label: 'Onboarding & Ops', icon: Rocket },
]

export default function App() {
  const [state, setState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      return saved ? JSON.parse(saved) : DEMO_INITIAL_STATE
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

  // Keyboard-first shortcuts (Ctrl+K, F8, F9, Esc)
  useEffect(() => {
    const onKey = (e) => {
      const inInput = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((v) => !v)
      } else if (e.key === 'Escape') {
        setPaletteOpen(false)
        setReceiptModal(null)
      } else if (!inInput && e.key === 'F8') {
        e.preventDefault()
        setActiveModule('finance')
        setSubTab('counter')
        notify('F8 — Fee Collection Counter opened')
      } else if (!inInput && e.key === 'F9') {
        e.preventDefault()
        setActiveModule('finance')
        setSubTab('daybook')
        notify('F9 — Daybook opened')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [notify])

  const switchPersona = (p) => {
    setPersonaId(p.id)
    setActiveModule(p.module)
    setSubTab(null)
    setDensity(p.defaultDensity)
    notify(`Switched view to ${p.label} (${p.role})`)
  }

  const navigate = (mod, tab = null) => {
    setActiveModule(mod)
    setSubTab(tab)
  }

  const handleCollectFee = ({ studentId, studentName, amount, mode, gstClass }) => {
    const receiptNo = `${gstClass === 'taxable' ? 'QL-TX' : 'QL-26'}-${4022 + state.receipts.length}`
    const newReceipt = {
      receiptNo,
      studentId,
      studentName,
      amount,
      mode,
      ref: mode === 'UPI' ? `UTR${Math.floor(1000000000 + Math.random() * 8999999999)}` : mode === 'Cheque' ? `ICICI #${Math.floor(100000 + Math.random() * 899999)}` : 'COUNTER-CASH',
      date: '2026-12-21',
      gstClass,
      trust: gstClass === 'taxable' ? 'Campus Uniforms & Books Co. (18% GST)' : 'Vidya Education Trust',
      bounced: false,
    }
    setState((prev) => ({
      ...prev,
      receipts: [newReceipt, ...prev.receipts],
      students: prev.students.map((s) =>
        s.id === studentId && gstClass !== 'taxable'
          ? { ...s, pending: Math.max(0, s.pending - amount), fine: 0, paidTotal: s.paidTotal + amount }
          : s
      ),
    }))
    setReceiptModal(newReceipt)
    notify(`Collected ${formatINR(amount)} (${mode}) for ${studentName} — Trustee dashboard updated live!`)
  }

  const handlePaySiblings = () => {
    const sibs = state.students.filter((s) => s.siblingGroup === 'SHARMA-1' && s.pending > 0)
    const total = sibs.reduce((sum, s) => sum + s.pending, 0)
    if (total <= 0) return
    const receiptNo = `QL-26-${4022 + state.receipts.length}`
    const newReceipt = {
      receiptNo,
      studentId: 'ADM-101',
      studentName: 'Aarav & Diya Sharma (Combined)',
      amount: total,
      mode: 'UPI',
      ref: `GPAY${Math.floor(100000000 + Math.random() * 899999999)}`,
      date: '2026-12-21',
      gstClass: 'exempt_999293',
      trust: 'Vidya Education Trust (Split: Bus -> Society A/C)',
      bounced: false,
    }
    setState((prev) => ({
      ...prev,
      receipts: [newReceipt, ...prev.receipts],
      students: prev.students.map((s) => (s.siblingGroup === 'SHARMA-1' ? { ...s, pending: 0, fine: 0 } : s)),
    }))
    setReceiptModal(newReceipt)
    notify(`1-Tap UPI succeeded! ${formatINR(total)} split automatically across Trust & Society accounts.`)
  }

  const handleRequestWaiver = (w) => {
    setState((prev) => ({
      ...prev,
      waivers: [{ id: `WV-${Date.now()}`, ...w, requestedBy: 'R. Verma (Clerk)', status: 'pending', createdAt: 'Just now' }, ...prev.waivers],
    }))
    notify('Waiver request routed live to Trustee Exception Radar!')
  }

  const handleWaiverDecision = (id, status) => {
    setState((prev) => ({
      ...prev,
      waivers: prev.waivers.map((w) => (w.id === id ? { ...w, status } : w)),
    }))
    notify(`Waiver ${id} ${status} & recorded in immutable audit log.`)
  }

  const handleToggleBounce = (receiptNo) => {
    const r = state.receipts.find((x) => x.receiptNo === receiptNo)
    if (!r) return
    setState((prev) => ({
      ...prev,
      receipts: prev.receipts.map((x) => (x.receiptNo === receiptNo ? { ...x, bounced: true } : x)),
      students: prev.students.map((s) => (s.id === r.studentId ? { ...s, pending: s.pending + r.amount + 500, fine: s.fine + 500 } : s)),
    }))
    notify(`Cheque ${receiptNo} marked bounced — balance restored + ₹500 bounce fee posted!`)
  }

  const handleEnrolLead = (leadId) => {
    const lead = state.leads.find((l) => l.id === leadId)
    if (!lead) return
    const newAdm = `ADM-${200 + state.students.length}`
    setState((prev) => ({
      ...prev,
      leads: prev.leads.map((l) => (l.id === leadId ? { ...l, stage: 'Enrolled', slaOverdue: false } : l)),
      students: [
        ...prev.students,
        {
          id: newAdm, name: lead.childName, grade: lead.grade.replace('Grade ', '') || '1', sec: 'A', campus: 'pune',
          guardian: lead.parent, phone: lead.phone, pending: 22000, busZone: 'Zone A', rte: false,
          gstClass: 'exempt_999293', tuition: 18500, bus: 3500, fine: 0, concession: 'New Admission', status: 'P', daysOverdue: 0, paidTotal: 0,
        },
      ],
    }))
    notify(`${lead.childName} enrolled as ${newAdm}! Active Fee Ledger created & Welcome Kit queued.`)
  }

  const handleAdvanceLead = (leadId) => {
    const stages = ['New', 'Contacted', 'Tour Booked', 'Offered', 'Enrolled']
    setState((prev) => ({
      ...prev,
      leads: prev.leads.map((l) => {
        if (l.id !== leadId) return l
        const nextIdx = Math.min(stages.length - 1, stages.indexOf(l.stage) + 1)
        return { ...l, stage: stages[nextIdx], slaOverdue: false }
      }),
    }))
  }

  const handleVerifyKyc = (leadId, docKey) => {
    setState((prev) => ({
      ...prev,
      leads: prev.leads.map((l) => (l.id === leadId ? { ...l, kyc: { ...l.kyc, [docKey]: 'verified' } } : l)),
    }))
    notify('KYC document marked Verified!')
  }

  const handleReset = () => {
    localStorage.removeItem(STORAGE_KEY)
    setState(DEMO_INITIAL_STATE)
    notify('Demo data reset to fresh school snapshot.')
  }

  const visibleNav = state.crmOnlyMode ? NAV_ITEMS.filter((n) => n.id === 'crm') : NAV_ITEMS

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto max-w-[1440px] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <img src="./favicon.svg" alt="QuantumLeap" className="h-8 w-8 rounded-lg shadow-xs" />
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold tracking-tight text-slate-900">QuantumLeap</span>
                <span className="rounded bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">DEMO</span>
              </div>
              <p className="text-[10px] text-slate-500 hidden sm:block">Zero-Training Indian K-12 School OS</p>
            </div>
          </div>

          {/* Persona Switcher */}
          <div className="flex items-center gap-1 overflow-x-auto max-w-full rounded-full border border-slate-200 bg-slate-100 p-0.5 text-xs">
            {PERSONAS.map((p) => (
              <button
                key={p.id}
                onClick={() => switchPersona(p)}
                className={`whitespace-nowrap rounded-full px-3 py-1 font-semibold transition ${personaId === p.id ? 'bg-indigo-700 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
                title={p.desc}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button onClick={() => setPaletteOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-500 hover:bg-slate-100">
              <Search className="h-3.5 w-3.5" /> <span className="hidden md:inline">Search</span> <kbd className="hidden md:inline rounded border border-slate-300 bg-white px-1 font-mono text-[10px]">Ctrl+K</kbd>
            </button>
            <button onClick={() => setDensity(density === 'compact' ? 'comfort' : 'compact')} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50" title="Toggle table density">
              <SlidersHorizontal className="h-3.5 w-3.5" /> <span className="hidden lg:inline capitalize">{density}</span>
            </button>
            <button onClick={handleReset} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50" title="Reset demo state">
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Guided Tour Banner */}
      {showTour && (
        <div className="no-print border-b border-indigo-200 bg-indigo-50/80 px-4 py-2">
          <div className="mx-auto max-w-[1440px] flex items-center justify-between gap-2 text-xs text-indigo-950">
            <span className="flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 text-indigo-700 shrink-0" />
              <span><strong>Interactive Walkthrough:</strong> Switch personas above — try pressing <kbd className="rounded border border-indigo-300 bg-white px-1 font-mono text-[10px]">F8</kbd> to collect a fee, toggle <strong>Offline Sim</strong> in Attendance, or pay combined sibling dues in <strong>Parent App</strong>. Everything updates live!</span>
            </span>
            <button onClick={() => setShowTour(false)} className="rounded p-0.5 hover:bg-indigo-100"><X className="h-3.5 w-3.5" /></button>
          </div>
        </div>
      )}

      {/* Body Layout */}
      <div className="mx-auto w-full max-w-[1440px] flex-1 flex flex-col md:flex-row">
        {/* Sidebar Navigation */}
        <aside className="no-print md:w-56 shrink-0 border-b md:border-b-0 md:border-r border-slate-200 bg-white p-2.5 flex md:flex-col gap-1 overflow-x-auto">
          {visibleNav.map((n) => {
            const Icon = n.icon
            const active = activeModule === n.id
            return (
              <button
                key={n.id}
                onClick={() => { setActiveModule(n.id); setSubTab(null) }}
                className={`flex items-center gap-2.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition ${active ? 'bg-indigo-50 text-indigo-800 border border-indigo-100' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-indigo-700' : 'text-slate-400'}`} />
                {n.label}
              </button>
            )
          })}
          <div className="hidden md:block mt-auto pt-4 border-t border-slate-100 px-2 text-[10px] text-slate-400 space-y-1">
            <p className="font-semibold text-slate-500">Sprint 0 Static Package</p>
            <p>Zero backend · EN + i18n-ready</p>
            <p>DPDP Act 2023 Compliant</p>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-4 md:p-6 min-w-0">
          {activeModule === 'trustee' && (
            <TrusteeView
              state={state}
              density={density}
              onApproveWaiver={(id) => handleWaiverDecision(id, 'approved')}
              onRejectWaiver={(id) => handleWaiverDecision(id, 'rejected')}
              onNudgeBucket={(bucket, count) => {
                setState((prev) => ({ ...prev, nudgedBuckets: [...prev.nudgedBuckets, bucket] }))
                notify(`Queued WhatsApp UPI reminders for ${count} families in ${bucket} day bucket!`)
              }}
              onNotify={notify}
            />
          )}

          {activeModule === 'finance' && (
            <FinanceView
              state={state}
              initialTab={subTab}
              focusedStudentId={focusedStudentId}
              density={density}
              onCollectFee={handleCollectFee}
              onRequestWaiver={handleRequestWaiver}
              onToggleBounce={handleToggleBounce}
              onOpenReceipt={setReceiptModal}
              onTallySync={() => {
                const t = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
                setState((prev) => ({ ...prev, tallySyncedAt: t }))
                notify('Tally Prime XML batch generated & checksum verified (₹0.00 variance)!')
              }}
            />
          )}

          {activeModule === 'teacher' && (
            <TeacherView
              state={state}
              initialTab={subTab}
              onToggleAttendance={(id, status) => setState((prev) => ({ ...prev, students: prev.students.map((s) => (s.id === id ? { ...s, status } : s)) }))}
              onSubmitAttendance={(absentCount) => notify(absentCount > 0 ? `Attendance saved! ${absentCount} absent parent alerts queued (Push -> WA fallback in <60s).` : 'Attendance saved! 100% present today.')}
              onAddDiary={(title) => {
                setState((prev) => ({ ...prev, diary: [{ id: `DR-${Date.now()}`, subject: 'General', title, meta: 'Grade 7A · Just now · Compressed <150 KB', ack: 1, total: 42 }, ...prev.diary] }))
                notify('Homework posted & pushed to 42 parents!')
              }}
              onApproveLeave={(id) => {
                const lv = state.leaves.find((l) => l.id === id)
                setState((prev) => ({
                  ...prev,
                  leaves: prev.leaves.map((l) => (l.id === id ? { ...l, status: 'approved' } : l)),
                  students: lv ? prev.students.map((s) => (s.id === lv.studentId ? { ...s, status: 'L', leaveNote: lv.reason } : s)) : prev.students,
                }))
                notify('Leave approved & synced to morning attendance as L!')
              }}
              onNotify={notify}
            />
          )}

          {activeModule === 'parent' && (
            <ParentView
              state={state}
              onPaySiblings={handlePaySiblings}
              onAckCircular={(id) => {
                setState((prev) => ({ ...prev, circularsAck: { ...prev.circularsAck, [id]: true } }))
                notify('Circular acknowledged & read receipt updated!')
              }}
              onSubmitLeave={(student, reason) => {
                setState((prev) => ({ ...prev, leaves: [{ id: `LV-${Date.now()}`, studentId: student.id, studentName: `${student.name} (${student.grade}${student.sec})`, dates: 'Tomorrow', reason, status: 'pending' }, ...prev.leaves] }))
                notify('Leave request sent to Class Teacher (switch to Teacher persona to approve!).')
              }}
              onOpenReceipt={setReceiptModal}
              onNotify={notify}
            />
          )}

          {activeModule === 'crm' && (
            <CrmView
              state={state}
              onAdvanceLead={handleAdvanceLead}
              onEnrolLead={handleEnrolLead}
              onVerifyKyc={handleVerifyKyc}
              onToggleCrmOnly={() => {
                setState((prev) => ({ ...prev, crmOnlyMode: !prev.crmOnlyMode }))
                if (activeModule !== 'crm') setActiveModule('crm')
              }}
              onNotify={notify}
            />
          )}

          {activeModule === 'ops' && <OpsView initialTab={subTab} onNotify={notify} />}
        </main>
      </div>

      {/* Modals & Toast */}
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        students={state.students}
        onNavigate={navigate}
        onSelectStudent={(sid) => { setFocusedStudentId(sid); navigate('finance', 'counter') }}
      />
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
