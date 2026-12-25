import React, { useState, useEffect, useCallback } from 'react'
import {
  Search, RotateCcw, Sparkles, SlidersHorizontal, X, CheckCircle2, Calendar,
  MessageCircle, Palette, Menu, ChevronRight
} from 'lucide-react'
import { DEMO_INITIAL_STATE, PERSONAS, formatINR, campusIdFromName } from './data/mockData'
import { DEFAULT_BRAND, applyBrandTheme } from './data/brandTheme'
import SidebarNav, { NAV_TREE, getModuleMeta } from './components/SidebarNav'
import CommandPalette from './components/CommandPalette'
import ReceiptModal from './components/ReceiptModal'
import Student360Drawer from './components/Student360Drawer'
import HpcReportModal from './components/HpcReportModal'
import WaOutboxDrawer from './components/WaOutboxDrawer'
import BrandSettingsDrawer from './components/BrandSettingsDrawer'
import PrincipalView from './components/PrincipalView'
import TrusteeView from './components/TrusteeView'
import FinanceView from './components/FinanceView'
import TeacherView from './components/TeacherView'
import ParentView from './components/ParentView'
import CrmView from './components/CrmView'
import OpsView from './components/OpsView'
import SetupMasterView from './components/SetupMasterView'
import ReportsView from './components/ReportsView'
import KpiView from './components/KpiView'

const STORAGE_KEY = 'quantumleap_demo_state_v7'

const nowLabel = () => new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })

export default function App() {
  const [state, setState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (!saved) return DEMO_INITIAL_STATE
      const parsed = JSON.parse(saved)
      return { ...DEMO_INITIAL_STATE, ...parsed, brand: { ...DEFAULT_BRAND, ...(parsed.brand || {}) } }
    } catch {
      return DEMO_INITIAL_STATE
    }
  })

  const [personaId, setPersonaId] = useState('trustee')
  const [activeModule, setActiveModule] = useState('trustee')
  const [subTab, setSubTab] = useState('overview')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [showAllModules, setShowAllModules] = useState(false)
  const [focusedStudentId, setFocusedStudentId] = useState(null)
  const [student360, setStudent360] = useState(null)
  const [hpcCtx, setHpcCtx] = useState(null) // { student, board, term }
  const [waOpen, setWaOpen] = useState(false)
  const [brandOpen, setBrandOpen] = useState(false)
  const [showRoadmap, setShowRoadmap] = useState(false)
  const [density, setDensity] = useState('comfort')
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [showDateModal, setShowDateModal] = useState(false)
  const [receiptModal, setReceiptModal] = useState(null)
  const [showTour, setShowTour] = useState(false)
  const [toast, setToast] = useState(null)

  const brand = state.brand || DEFAULT_BRAND

  // Live White-Label CSS theme injection!
  useEffect(() => {
    applyBrandTheme(brand)
  }, [brand])

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)) } catch {}
  }, [state])

  const notify = useCallback((msg) => {
    setToast(msg)
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 4200)
  }, [])

  const withAudit = (prev, actor, action) => [
    { id: `AL-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, ts: `${prev.workingDate} ${nowLabel()}`, actor, action },
    ...(prev.auditLogs || []),
  ].slice(0, 250)

  const nextSeqNo = (items, prefix, fallbackStart) => {
    const nums = items
      .map((x) => {
        const s = x.receiptNo || x.id || ''
        if (!s.startsWith(prefix)) return 0
        const m = s.match(/(\d+)$/)
        return m ? Number(m[1]) : 0
      })
      .filter((n) => n > 0)
    return `${prefix}${nums.length ? Math.max(...nums) + 1 : fallbackStart}`
  }

  const applyWaiverApproval = (prev, id, actor) => {
    const w = prev.waivers.find((x) => x.id === id)
    if (!w || w.status !== 'pending') return prev
    return {
      ...prev,
      waivers: prev.waivers.map((x) => (x.id === id ? { ...x, status: 'approved', decisionBy: actor } : x)),
      students: prev.students.map((s) => {
        if (s.id !== w.studentId) return s
        const fineRed = Math.min(s.fine || 0, w.amount)
        const rem = Math.max(0, w.amount - fineRed)
        return { ...s, fine: Math.max(0, (s.fine || 0) - fineRed), tuition: Math.max(0, (s.tuition || 0) - rem), pending: Math.max(0, s.pending - w.amount) }
      }),
      auditLogs: withAudit(prev, actor, `Approved waiver ${id} (${formatINR(w.amount)}) & credited ${w.studentName} ledger`),
    }
  }

  const withWa = (prev, to, template, channel, body) => [
    { id: `WA-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, to, template, channel, body, ts: nowLabel() },
    ...(prev.waOutbox || []),
  ].slice(0, 30)

  useEffect(() => {
    const onKey = (e) => {
      const inInput = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault(); setPaletteOpen((v) => !v)
      } else if (e.key === 'Escape') {
        setPaletteOpen(false); setReceiptModal(null); setShowDateModal(false); setStudent360(null); setHpcCtx(null); setWaOpen(false); setBrandOpen(false); setShowRoadmap(false)
      } else if (e.key === 'F2' && !inInput && (personaId === 'trustee' || personaId === 'accountant')) {
        e.preventDefault(); setShowDateModal(true)
      } else if (e.key === 'F8' && (personaId === 'trustee' || personaId === 'accountant')) {
        e.preventDefault(); setActiveModule('finance'); setSubTab('counter'); notify('F8 — Fee Counter opened (search focused)')
      } else if (e.key === 'F9' && (personaId === 'trustee' || personaId === 'accountant')) {
        e.preventDefault(); setActiveModule('finance'); setSubTab('daybook'); notify('F9 — Daybook opened')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [notify, personaId])

  const switchPersona = (p) => {
    const modMeta = NAV_TREE.find((n) => n.id === p.module)
    setPersonaId(p.id); setActiveModule(p.module); setSubTab(modMeta?.defaultTab || null); setDensity(p.defaultDensity); setShowAllModules(false)
    notify(`Viewing as ${p.label} — ${p.desc}`)
  }

  const navigate = (mod, tab = null) => {
    const modMeta = NAV_TREE.find((n) => n.id === mod)
    setActiveModule(mod); setSubTab(tab || modMeta?.defaultTab || null)
  }
  const openHpc = (student, board = 'CBSE', term = 'Half-Yearly') => setHpcCtx({ student, board, term })

  const handleCollectFee = ({ studentId, studentName, amount, fineAmt, tuitionAmt, busAmt, mode, ref, gstClass, attachments }) => {
    const prefix = gstClass === 'taxable' ? 'STORE-26-' : 'TRUST-26-'
    const receiptNo = nextSeqNo(state.receipts, prefix, gstClass === 'taxable' ? 892 : 4022)
    const st = state.students.find((x) => x.id === studentId)
    const newReceipt = {
      id: `rcpt-${Date.now()}`, receiptNo, studentId, studentName, campus: st?.campus || 'pune', amount,
      fineAmt: fineAmt || 0,
      tuitionAmt: tuitionAmt ?? (gstClass === 'taxable' ? 0 : amount), busAmt: busAmt || 0, mode,
      ref: ref || (mode === 'UPI' ? `UTR${Math.floor(1000000000 + Math.random() * 8999999999)}` : mode === 'Cheque' ? `CHQ #${Math.floor(100000 + Math.random() * 899999)}` : 'COUNTER-CASH'),
      date: state.workingDate, gstClass,
      trust: gstClass === 'taxable' ? 'Campus Uniforms & Books Co. (Store GSTIN)' : brand.schoolName,
      attachments: attachments || [],
      bounced: false, cancelled: false, isSeed: false,
    }
    setState((prev) => ({
      ...prev,
      receipts: [newReceipt, ...prev.receipts],
      students: prev.students.map((s) => {
        if (s.id !== studentId || gstClass === 'taxable') return s
        const nextFine = Math.max(0, (s.fine || 0) - (fineAmt || 0))
        const nextTuition = Math.max(0, (s.tuition || 0) - (tuitionAmt || 0))
        const nextBus = Math.max(0, (s.bus || 0) - (busAmt || 0))
        return { ...s, pending: Math.max(0, s.pending - amount), fine: nextFine, tuition: nextTuition, bus: nextBus, paidTotal: (s.paidTotal || 0) + amount }
      }),
      auditLogs: withAudit(prev, 'Accountant', `Collected ${formatINR(amount)} (${mode}) for ${studentName} (#${receiptNo})`),
      waOutbox: withWa(prev, `${st?.guardian || 'Parent'} (${st?.phone || ''})`, 'fee_receipt_ready', 'Push ₹0.00', `✅ Fee Receipt #${receiptNo} ready for ${studentName}: ${formatINR(amount)} paid via ${mode}.`),
    }))
    setReceiptModal(newReceipt)
    notify(`Collected ${formatINR(amount)} (${mode}) — Receipt, Daybook, Tally XML & WA Outbox updated!`)
  }

  const handlePaySiblings = (targetId) => {
    const sibs = state.students.filter((s) => s.siblingGroup === 'SHARMA-1' && s.pending > 0 && (targetId === 'all' || s.id === targetId))
    const total = sibs.reduce((sum, s) => sum + s.pending, 0)
    const busAmt = sibs.reduce((sum, s) => sum + (s.bus || 0), 0)
    const fineAmt = sibs.reduce((sum, s) => sum + (s.fine || 0), 0)
    const tuitionAmt = total - busAmt - fineAmt
    if (total <= 0) return
    const receiptNo = nextSeqNo(state.receipts, 'TRUST-26-', 4022)
    const allocations = sibs.map((s) => ({
      studentId: s.id, studentName: s.name, amount: s.pending,
      fineAmt: s.fine || 0, tuitionAmt: s.tuition || Math.max(0, s.pending - (s.bus || 0) - (s.fine || 0)), busAmt: s.bus || 0,
    }))
    const newReceipt = {
      id: `rcpt-${Date.now()}`, receiptNo, studentId: sibs[0].id, campus: sibs[0].campus || 'pune',
      studentName: sibs.length > 1 ? 'Aarav & Diya Sharma (Combined)' : sibs[0].name,
      amount: total, fineAmt, tuitionAmt, busAmt, allocations, mode: 'UPI',
      ref: `GPAY${Math.floor(100000000 + Math.random() * 899999999)}`,
      date: state.workingDate, gstClass: 'exempt_999293', trust: brand.schoolName, bounced: false, cancelled: false, isSeed: false,
    }
    const ids = new Set(sibs.map((x) => x.id))
    setState((prev) => ({
      ...prev,
      receipts: [newReceipt, ...prev.receipts],
      students: prev.students.map((s) => (ids.has(s.id) ? { ...s, pending: 0, fine: 0, tuition: 0, bus: 0, paidTotal: (s.paidTotal || 0) + s.pending } : s)),
      auditLogs: withAudit(prev, 'Parent (UPI)', `Paid ${formatINR(total)} via 1-Tap UPI (#${receiptNo})`),
      waOutbox: withWa(prev, 'Rajesh Sharma (+91 98765 43210)', 'upi_split_receipt', 'Push ₹0.00', `✅ Paid ${formatINR(total)} via GPay. Tuition ${formatINR(tuitionAmt)} → Trust A/C, Bus ${formatINR(busAmt)} → Society A/C.`),
    }))
    setReceiptModal(newReceipt)
    notify(`1-Tap UPI succeeded! ${formatINR(total)} split across Trust & Society bank accounts.`)
  }

  const handleAddStudent = (data) => {
    const id = `ADM-${201 + state.students.length}`
    const busFee = state.feeConfig.busZones[data.busZone] ?? 0
    setState((prev) => ({
      ...prev,
      students: [{ id, ...data, campus: 'pune', tuition: data.rte ? 0 : Math.max(0, data.pending - busFee), bus: data.rte ? 0 : busFee, fine: 0, rteDue: data.rte ? 18000 : 0, gstClass: 'exempt_999293', status: 'P', daysOverdue: 0, paidTotal: 0, active: true, apaar: '', pen: '', attendancePct: 100, busRoute: data.busZone === 'None' ? 'Self' : 'R-04' }, ...prev.students],
      auditLogs: withAudit(prev, 'Admin/Accountant', `Added student ${data.name} (${id}, Grade ${data.grade}${data.sec})`),
    }))
    notify(`Added ${data.name} as ${id}!`)
  }

  const handleArchiveStudent = (id) => {
    const st = state.students.find((s) => s.id === id)
    if (st && !st.rte && st.pending > 0 && !window.confirm(`${st.name} still has ${formatINR(st.pending)} pending dues. Issue TC anyway without No-Dues Clearance?`)) return
    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) => (s.id === id ? { ...s, active: false } : s)),
      auditLogs: withAudit(prev, 'Admin', `Issued TC & archived ${st?.name || id}${st?.pending > 0 ? ` (with ${formatINR(st.pending)} pending!)` : ' (No-Dues verified)'}`),
    }))
    notify(`TC issued for ${st?.name || id} — historical receipts preserved.`)
  }

  const restoreStudentFromReceipt = (students, r, bounceFee = 0) => {
    if (r.gstClass === 'taxable') return students
    if (r.allocations?.length > 0) {
      const map = Object.fromEntries(r.allocations.map((a) => [a.studentId, a]))
      return students.map((s, idx) => {
        const al = map[s.id]
        if (!al) return s
        const bFee = s.id === r.studentId ? bounceFee : 0
        return { ...s, pending: s.pending + al.amount + bFee, tuition: (s.tuition || 0) + (al.tuitionAmt || 0), bus: (s.bus || 0) + (al.busAmt || 0), fine: (s.fine || 0) + (al.fineAmt || 0) + bFee }
      })
    }
    return students.map((s) => {
      if (s.id !== r.studentId) return s
      return { ...s, pending: s.pending + r.amount + bounceFee, tuition: (s.tuition || 0) + (r.tuitionAmt ?? r.amount), bus: (s.bus || 0) + (r.busAmt || 0), fine: (s.fine || 0) + (r.fineAmt || 0) + bounceFee }
    })
  }

  const handleCancelReceipt = (receiptNo, reason) => {
    const r = state.receipts.find((x) => x.receiptNo === receiptNo)
    if (!r || r.cancelled || r.bounced) return
    setState((prev) => ({
      ...prev,
      receipts: prev.receipts.map((x) => (x.receiptNo === receiptNo ? { ...x, cancelled: true, reversedDate: prev.workingDate } : x)),
      students: restoreStudentFromReceipt(prev.students, r, 0),
      auditLogs: withAudit(prev, 'Accountant', `Reversed #${receiptNo} (${formatINR(r.amount)}): ${reason}`),
    }))
    notify(`Receipt #${receiptNo} reversed — balance & exact fee heads restored!`)
  }

  const handleToggleBounce = (receiptNo) => {
    const r = state.receipts.find((x) => x.receiptNo === receiptNo)
    if (!r || r.bounced || r.cancelled) return
    setState((prev) => ({
      ...prev,
      receipts: prev.receipts.map((x) => (x.receiptNo === receiptNo ? { ...x, bounced: true, reversedDate: prev.workingDate } : x)),
      students: restoreStudentFromReceipt(prev.students, r, 500),
      auditLogs: withAudit(prev, 'Accountant', `Marked cheque #${receiptNo} bounced (+₹500 bounce fee)`),
    }))
    notify(`Cheque ${receiptNo} bounced — exact fee heads restored + ₹500 bounce fee posted!`)
  }

  const handleAddLead = (leadData) => {
    const id = nextSeqNo(state.leads, 'LD-', 306)
    const isPrePrimary = ['Nursery', 'LKG', 'UKG'].includes(leadData.grade)
    const firstAtt = leadData.attachments?.[0]
    setState((prev) => ({
      ...prev,
      leads: [{
        id, childName: leadData.childName, grade: leadData.grade, parent: leadData.parent, phone: leadData.phone,
        source: leadData.source, stage: 'New', slaOverdue: false, siblingMatch: leadData.siblingMatch,
        kyc: { birth: 'pending', tc: isPrePrimary ? 'na' : 'pending', marks: isPrePrimary ? 'na' : 'pending' },
        ...(firstAtt ? { kycFiles: { birth: firstAtt } } : {}),
        campus: leadData.campus, updated: 'Just now', notes: [{ ts: `Today ${nowLabel()}`, text: leadData.note, attachments: leadData.attachments || [] }],
      }, ...prev.leads],
      auditLogs: withAudit(prev, 'Counsellor', `Added enquiry ${leadData.childName} (${leadData.grade}, ${leadData.source})`),
      waOutbox: withWa(prev, `${leadData.parent} (${leadData.phone})`, 'admission_drip_v1', 'WA Utility ₹0.12', `👋 Hi ${leadData.parent}! Here's our brochure & campus tour booking link for ${leadData.childName} (${leadData.grade}).`),
    }))
    notify(`Added ${leadData.childName} (${id}) & queued WhatsApp brochure drip!`)
  }

  const handleEnrolLead = (leadId) => {
    const lead = state.leads.find((l) => l.id === leadId)
    if (!lead || lead.stage === 'Enrolled') return
    const pendingDocs = Object.entries(lead.kyc || {}).filter(([, v]) => v === 'pending' || v === 'reupload')
    if (pendingDocs.length > 0 && !window.confirm(`${lead.childName} still has ${pendingDocs.length} incomplete KYC doc(s) (${pendingDocs.map(([k]) => k.toUpperCase()).join(', ')}). Enrol anyway?`)) return
    const newAdm = nextSeqNo(state.students, 'ADM-', 209)
    const campusCode = campusIdFromName(lead.campus)
    const baseTuition = state.feeConfig.tuitionBase || 15000
    const discPct = lead.siblingMatch ? (state.feeConfig.siblingDiscountPct || 25) : 0
    const netTuition = Math.round(baseTuition * (1 - discPct / 100))
    const busFee = state.feeConfig.busZones['Zone A'] || 2800
    const existingSib = lead.siblingMatch ? state.students.find((s) => s.phone.replace(/\D/g, '').slice(-10) === lead.phone.replace(/\D/g, '').slice(-10)) : null
    setState((prev) => ({
      ...prev,
      leads: prev.leads.map((l) => (l.id === leadId ? { ...l, stage: 'Enrolled', slaOverdue: false } : l)),
      students: [{ id: newAdm, name: lead.childName, grade: lead.grade.replace('Grade ', '') || '1', sec: 'A', campus: campusCode, guardian: lead.parent, phone: lead.phone, pending: netTuition + busFee, busZone: 'Zone A', rte: false, gstClass: 'exempt_999293', tuition: netTuition, bus: busFee, fine: 0, concession: lead.siblingMatch ? `Sibling ${discPct}% Tuition` : 'New Admission', ...(existingSib?.siblingGroup ? { siblingGroup: existingSib.siblingGroup } : {}), ...(lead.kycFiles ? { kycFiles: lead.kycFiles } : {}), status: 'P', daysOverdue: 0, paidTotal: 0, active: true, apaar: '', pen: '', attendancePct: 100, busRoute: 'R-01' }, ...prev.students],
      auditLogs: withAudit(prev, 'Counsellor', `Enrolled ${lead.childName} (${leadId} → ${newAdm}, ${lead.campus}, Tuition ${formatINR(netTuition)})`),
      waOutbox: withWa(prev, `${lead.parent} (${lead.phone})`, 'welcome_kit_magic_link', 'WA Utility ₹0.12', `🎉 Welcome to ${brand.schoolName}! ${lead.childName} is enrolled (${newAdm}, ${lead.campus}).`),
    }))
    notify(`${lead.childName} enrolled as ${newAdm} (${lead.campus}, ${formatINR(netTuition + busFee)})!`)
  }

  const crumb = getModuleMeta(activeModule, subTab)

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Slim Dark DEMO SWITCHER Strip */}
      <div className="no-print bg-slate-900 text-slate-200 px-4 py-1.5">
        <div className="mx-auto max-w-[1440px] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto">
            <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider text-slate-400">Demo Role:</span>
            {PERSONAS.map((p) => (
              <button key={p.id} onClick={() => switchPersona(p)} className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition ${personaId === p.id ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:bg-slate-800 hover:text-white'}`} title={p.desc}>{p.label}</button>
            ))}
          </div>
          <div className="hidden md:flex items-center gap-2 shrink-0 text-[11px]">
            <button onClick={() => setShowTour(!showTour)} className="inline-flex items-center gap-1 text-slate-200 hover:text-white"><Sparkles className="h-3 w-3" /> {showTour ? 'Hide Tips' : 'Demo Tips'}</button>
            <span className="text-slate-600">|</span>
            <button aria-label="Reset demo data" onClick={() => { localStorage.removeItem(STORAGE_KEY); setState(DEMO_INITIAL_STATE); notify('Demo reset to clean snapshot.') }} className="inline-flex items-center gap-1 text-slate-300 hover:text-white"><RotateCcw className="h-3 w-3" /> Reset</button>
          </div>
        </div>
      </div>

      {/* White-Label Product Header */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto max-w-[1440px] px-4 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              aria-label="Open menu"
              onClick={() => setMobileNavOpen(true)}
              className="md:hidden rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="h-8 w-8 rounded-lg shadow-xs flex items-center justify-center text-xs font-bold text-white" style={{ backgroundColor: brand.primary }}>
              {brand.crest || 'QL'}
            </div>
            <div>
              <span className="text-sm font-bold tracking-tight text-slate-900">{brand.schoolName}</span>
              <p className="text-[10px] text-slate-500 hidden sm:block">{brand.tagline} · Powered by QuantumLeap</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {personaId !== 'parent' && personaId !== 'teacher' && personaId !== 'counsellor' && (
              <button
                aria-label="Customize white-label brand colors"
                onClick={() => setBrandOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <span className="h-3 w-3 rounded-full border border-slate-300" style={{ backgroundColor: brand.primary }} />
                <Palette className="h-3.5 w-3.5 hidden sm:inline text-slate-500" />
                <span className="hidden lg:inline">Brand</span>
              </button>
            )}
            {(personaId === 'trustee' || personaId === 'accountant') && (
              <button aria-label="Change working date" onClick={() => setShowDateModal(true)} className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                <Calendar className="h-3.5 w-3.5 text-indigo-600" /> {state.workingDate} <kbd className="rounded border border-slate-300 bg-slate-50 px-1 font-mono text-[9px]">F2</kbd>
              </button>
            )}
            {personaId !== 'parent' && (
              <button aria-label="Open command search" onClick={() => setPaletteOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-500 hover:bg-slate-100">
                <Search className="h-3.5 w-3.5" /> <span className="hidden md:inline">Search…</span> <kbd className="hidden md:inline rounded border border-slate-300 bg-white px-1 font-mono text-[10px]">Ctrl+K</kbd>
              </button>
            )}
            {personaId !== 'parent' && (
              <button aria-label="Open WhatsApp outbox" onClick={() => setWaOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100">
                <MessageCircle className="h-3.5 w-3.5" /> <span className="hidden sm:inline">WA</span> ({state.waOutbox.length})
              </button>
            )}
            <button aria-label="Toggle table density" onClick={() => setDensity(density === 'compact' ? 'comfort' : 'compact')} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50" title="Toggle Compact / Comfort density">
              <SlidersHorizontal className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {showTour && (
        <div className="no-print border-b border-indigo-200 bg-indigo-50/80 px-4 py-2 text-xs text-indigo-950">
          <div className="mx-auto max-w-[1440px] flex items-center justify-between gap-2">
            <span><strong>Final Demo v6.0:</strong> Try <strong>Brand</strong> (top right) for live white-labeling · <strong>Reports → Publish to Parents</strong> unlocks live inside <strong>Parent App</strong> · <strong>Teacher → My KPIs & My Classes KPIs</strong> + <strong>Timetable</strong> · Switch campuses in <strong>Command Center</strong> to see dynamic Aging & Cash-Flow charts!</span>
            <button aria-label="Close tips" onClick={() => setShowTour(false)} className="rounded p-0.5 hover:bg-indigo-100"><X className="h-3.5 w-3.5" /></button>
          </div>
        </div>
      )}

      <div className="mx-auto w-full max-w-[1440px] flex-1 flex flex-row">
        <SidebarNav
          personaId={personaId}
          activeModule={activeModule}
          activeTab={subTab}
          collapsed={sidebarCollapsed}
          mobileOpen={mobileNavOpen}
          crmOnlyMode={state.crmOnlyMode}
          showAllModules={showAllModules}
          onToggleShowAll={() => setShowAllModules((v) => !v)}
          onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
          onCloseMobile={() => setMobileNavOpen(false)}
          onSelect={(mod, tab) => navigate(mod, tab)}
          onOpenRoadmap={() => setShowRoadmap(true)}
        />

        <main className="flex-1 p-4 md:p-6 min-w-0 space-y-4">
          {/* Global Sticky Emergency Bus Safety Alert Banner */}
          {personaId !== 'counsellor' && personaId !== 'accountant' && state.routes.some((r) => r.safetyAlert) && (
            <div role="alert" className="rounded-xl border-2 border-rose-500 bg-rose-600 text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-bold shadow-md">
              <span>🚨 URGENT TRANSPORT SAFETY ALERT: Unaccounted child boarding scan missing on {state.routes.filter((r) => r.safetyAlert).map((r) => r.id).join(', ')}.</span>
              {(personaId === 'trustee' || personaId === 'principal') && (
                <button onClick={() => navigate('ops', 'transport')} className="rounded-lg bg-white text-rose-700 px-3 py-1 text-[11px] font-extrabold hover:bg-rose-50">Open Fleet Safety →</button>
              )}
            </div>
          )}

          {/* Compact Workspace Breadcrumb */}
          <div className="no-print flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
            <span>{crumb.module.label}</span>
            {crumb.tab && (
              <>
                <ChevronRight className="h-3 w-3 text-slate-300" />
                <span className="text-indigo-800">{crumb.tab.label}</span>
              </>
            )}
          </div>

          {activeModule === 'trustee' && (
            <TrusteeView
              state={state} activeTab={subTab || 'overview'} density={density}
              onApproveWaiver={(id) => { setState((p) => applyWaiverApproval(p, id, 'Trustee')); notify(`Waiver ${id} approved & deducted from student ledger!`) }}
              onRejectWaiver={(id, note, attachments = []) => { setState((p) => ({ ...p, waivers: p.waivers.map((w) => w.id === id ? { ...w, status: 'rejected', decisionNote: note, decisionAttachments: attachments } : w), auditLogs: withAudit(p, 'Trustee', `Rejected waiver ${id}: ${note}${attachments.length ? ` (${attachments.length} attachment)` : ''}`) })); notify(`Waiver ${id} rejected.`) }}
              onNudgeBucket={(bucket, count) => { setState((p) => ({ ...p, nudgedBuckets: [...p.nudgedBuckets, bucket], auditLogs: withAudit(p, 'Trustee', `Sent WA nudge batch (${count} families, ${bucket}d)`), waOutbox: withWa(p, `${count} families (${bucket}d bucket)`, 'fee_reminder_upi', 'WA Utility ₹0.12', `🔔 Friendly reminder: Pending school fee due. Tap here to pay via UPI in 15s.`) })); notify(`Queued ${count} WA reminders — check WA Outbox!`) }}
              onOpenStudent360={setStudent360}
              onUpdateCampusTargets={(campusTargets) => { setState((p) => ({ ...p, campusTargets, auditLogs: withAudit(p, 'Trustee', 'Updated AY 2026–27 annual campus budget & seat targets') })); notify('Board campus targets saved & logged!') }}
              onAddCapex={(c) => { setState((p) => ({ ...p, capexRequests: [{ id: `CPX-${103 + (p.capexRequests?.length || 0)}`, ...c, requestedBy: 'Trustee', status: 'pending' }, ...(p.capexRequests || [])], auditLogs: withAudit(p, 'Trustee', `Logged Capex proposal: ${c.title} (${formatINR(c.amount)})`) })); notify('Capex proposal added to Board register!') }}
              onDecideCapex={(id, status) => { setState((p) => ({ ...p, capexRequests: (p.capexRequests || []).map((x) => x.id === id ? { ...x, status } : x), auditLogs: withAudit(p, 'Trustee', `${status === 'approved' ? 'Sanctioned' : 'Rejected'} Capex ${id}`) })); notify(`Capex ${id} ${status}!`) }}
              onPostDirective={({ title, body, attachments = [] }) => { setState((p) => ({ ...p, diary: [{ id: `DIR-${Date.now()}`, subject: 'Board Directive', audience: 'internal', grade: 'Internal', title, body, attachments, consentRequired: false, meta: `Trust Board (Internal) · Just now`, ack: 1, total: 12 }, ...p.diary], auditLogs: withAudit(p, 'Chairman / Trustee', `Issued internal Board Directive: ${title}`), waOutbox: withWa(p, 'Campus Principals & Board', 'board_directive', 'WA Utility ₹0.12', `🏛️ Internal Trust Directive: ${title}`) })); notify('Internal Board Directive published (hidden from Parent Homework Diary)!') }}
              onNotify={(msg) => { setState((p) => ({ ...p, waOutbox: withWa(p, 'Managing Trustee', 'daily_executive_digest', 'WA Utility ₹0.12', `📊 Daily Trust Pulse (${p.workingDate}): ${p.brand?.schoolName || 'Trust'} summary sent.`) })); notify(msg) }}
            />
          )}

          {activeModule === 'principal' && (
            <PrincipalView
              state={state} activeTab={subTab || 'pulse'}
              onNavigate={navigate}
              onApproveWaiver={(id) => { setState((p) => applyWaiverApproval(p, id, 'Principal')); notify(`Waiver ${id} approved & credited to student ledger!`) }}
              onRejectWaiver={(id, note) => { setState((p) => ({ ...p, waivers: p.waivers.map((w) => w.id === id ? { ...w, status: 'rejected', decisionNote: note } : w), auditLogs: withAudit(p, 'Principal', `Declined waiver ${id}: ${note}`) })); notify(`Waiver ${id} declined.`) }}
              onApproveLeave={(id) => { const lv = state.leaves.find((l) => l.id === id); setState((p) => ({ ...p, leaves: p.leaves.map((l) => l.id === id ? { ...l, status: 'approved' } : l), students: lv ? p.students.map((s) => s.id === lv.studentId ? { ...s, status: 'L', leaveNote: lv.reason } : s) : p.students, auditLogs: withAudit(p, 'Principal', `Approved leave for ${lv?.studentName || id}`), waOutbox: lv ? withWa(p, lv.studentName, 'leave_approved', 'Push ₹0.00', `✅ Leave approved for ${lv.studentName} (${lv.dates}).`) : p.waOutbox })); notify('Leave approved, logged & parent notified!') }}
              onDeclineLeave={(id) => { const lv = state.leaves.find((l) => l.id === id); setState((p) => ({ ...p, leaves: p.leaves.map((l) => l.id === id ? { ...l, status: 'declined' } : l), auditLogs: withAudit(p, 'Principal', `Declined leave for ${lv?.studentName || id}`), waOutbox: lv ? withWa(p, lv.studentName, 'leave_declined', 'Push ₹0.00', `ℹ️ Leave request declined for ${lv.studentName} (${lv.dates}). Contact office if needed.`) : p.waOutbox })); notify('Leave declined & logged.') }}
              onPostCircular={({ audience, title, body, attachments = [], consentRequired }) => { const isInternal = /faculty/i.test(audience); setState((p) => ({ ...p, diary: [{ id: `CIR-${Date.now()}`, subject: `Circular · ${audience}`, audience: isInternal ? 'internal' : 'parents', grade: isInternal ? 'Internal' : 'All', title, body, attachments, consentRequired, meta: `Principal's Office · ${audience} · Just now`, ack: 1, total: 42 }, ...p.diary], auditLogs: withAudit(p, 'Principal', `Broadcast circular to ${audience}: ${title}`), waOutbox: withWa(p, audience, 'school_circular', 'Push → WA ₹0.12', `📢 ${brand.schoolName}: ${title}`) })); notify(isInternal ? `Internal faculty circular posted (hidden from Parents)!` : `Circular broadcast live to ${audience}!`) }}
              onAddObservation={(obs) => { setState((p) => ({ ...p, observations: [{ id: `OBS-${Date.now()}`, ...obs, ts: p.workingDate }, ...(p.observations || [])], auditLogs: withAudit(p, 'Principal', `Logged walkthrough note for ${obs.teacherName} (${obs.rating})`), waOutbox: withWa(p, obs.teacherName, 'walkthrough_feedback', 'Push ₹0.00', `📝 Classroom walkthrough note added (${obs.cls}) — tagged ${obs.rating}.`) })); notify(`Walkthrough saved for ${obs.teacherName}!`) }}
              onAddAction={(a) => { setState((p) => ({ ...p, principalActions: [{ id: `ACT-${Date.now()}`, ...a, done: false }, ...(p.principalActions || [])], auditLogs: withAudit(p, 'Principal', `Assigned action to ${a.owner}: ${a.title}`) })); notify(`Assigned action to ${a.owner}!`) }}
              onToggleAction={(id) => setState((p) => ({ ...p, principalActions: (p.principalActions || []).map((a) => a.id === id ? { ...a, done: !a.done } : a) }))}
              onAddCalendarEvent={(ev) => { setState((p) => ({ ...p, calendarEvents: [{ id: `CAL-${Date.now()}`, ...ev }, ...(p.calendarEvents || [])].sort((a, b) => a.date.localeCompare(b.date)), auditLogs: withAudit(p, 'Principal', `Added calendar ${ev.type}: ${ev.title} (${ev.date})`) })); notify(`Added ${ev.title} to Academic Calendar!`) }}
            />
          )}

          {activeModule === 'kpis' && (
            <KpiView
              state={state} initialTab={subTab || 'students'} density={density}
              onOpenTeacherSelf={() => navigate('teacher', 'my-kpi')}
              onOpenStudent360={setStudent360}
              onOpenHpc={(s, board = 'CBSE', term = 'Half-Yearly') => openHpc(s, board, term)}
              onSendCheckIn={(s, horizon) => {
                setState((p) => ({
                  ...p,
                  waOutbox: withWa(p, `${s.guardian} (${s.phone})`, `kpi_checkin_${horizon}`, 'Push → WA ₹0.12', `📈 Academic Check-In (${horizon}-term): Quick update on ${s.name}'s recent progress. Let's schedule a brief 5-min call if helpful.`),
                  auditLogs: withAudit(p, 'Principal/Teacher', `Sent ${horizon}-term KPI check-in to ${s.guardian}`),
                }))
                notify(`Parent check-in queued for ${s.name}'s family in WA Outbox!`)
              }}
              onAssignMentor={(t) => {
                setState((p) => ({
                  ...p,
                  auditLogs: withAudit(p, 'Principal', `${t.tier === 'Exemplary' ? 'Nominated Peer Mentor' : 'Assigned PD Coaching'}: ${t.name}`),
                  waOutbox: withWa(p, t.name, 'faculty_growth_note', 'Push ₹0.00', t.tier === 'Exemplary' ? `🌟 Thank you ${t.name}! You've been nominated as a Peer Mentor for your strong student growth value-add.` : `📚 Scheduled a supportive PD coaching session to help with syllabus pacing & feedback tools.`),
                }))
                notify(t.tier === 'Exemplary' ? `${t.name} nominated as Peer Mentor!` : `Supportive PD coaching assigned for ${t.name}.`)
              }}
            />
          )}

          {activeModule === 'reports' && (
            <ReportsView
              state={state} initialTab={subTab || 'marksheets'} density={density}
              onOpenHpc={openHpc}
              onOpenStudent360={setStudent360}
              onUpdateMark={(sid, val) => setState((p) => ({ ...p, marks: { ...p.marks, [sid]: val } }))}
              onUpdateSubjectMark={(term, subject, sid, val) => setState((p) => ({
                ...p,
                subjectMarks: { ...(p.subjectMarks || {}), [`${term}::${subject}::${sid}`]: val },
                ...(term === 'Half-Yearly' && subject === 'Mathematics' ? { marks: { ...p.marks, [sid]: val } } : {}),
              }))}
              onPublishTerm={(termKey, count) => {
                setState((p) => ({
                  ...p,
                  publishedTerms: p.publishedTerms?.includes(termKey) ? p.publishedTerms : [...(p.publishedTerms || []), termKey],
                  auditLogs: withAudit(p, 'Principal', `Published ${termKey} marksheets (${count} students) to Parent App`),
                  waOutbox: withWa(p, `${count} families (${termKey})`, 'result_card_published', 'Push ₹0.00', `📄 ${brand.schoolName}: ${termKey} Marksheets & NEP Holistic Progress Cards are live on your Parent App!`),
                }))
                notify(`${termKey} marksheets published & pushed to ${count} families!`)
              }}
              onNotify={notify}
            />
          )}

          {activeModule === 'finance' && (
            <FinanceView
              state={state} initialTab={subTab || 'counter'} onChangeTab={setSubTab} focusedStudentId={focusedStudentId} density={density}
              onCollectFee={handleCollectFee}
              onAddStudent={handleAddStudent}
              onUpdateStudent={(id, patch) => { setState((p) => ({ ...p, students: p.students.map((s) => s.id === id ? { ...s, ...patch } : s) })); notify(`Updated ${id}.`) }}
              onArchiveStudent={handleArchiveStudent}
              onRequestWaiver={(w) => { setState((p) => ({ ...p, waivers: [{ id: `WV-${Date.now().toString().slice(-4)}`, ...w, requestedBy: 'R. Verma (Clerk)', status: 'pending', createdAt: 'Just now' }, ...p.waivers], auditLogs: withAudit(p, 'Clerk', `Requested waiver ${formatINR(w.amount)} for ${w.studentName}`), waOutbox: withWa(p, 'Trustee / Principal', 'waiver_approval_req', 'Push ₹0.00', `⚠️ Waiver Request: ${formatINR(w.amount)} for ${w.studentName}.`) })); notify('Waiver routed live to Trustee Radar & WA Outbox!') }}
              onToggleBounce={handleToggleBounce}
              onCancelReceipt={handleCancelReceipt}
              onUpdateFeeConfig={(feeConfig) => { setState((p) => ({ ...p, feeConfig, auditLogs: withAudit(p, 'Accountant', 'Updated fee policy rules') })); notify('Fee policy rules saved!') }}
              onCreateRteClaim={() => { const rteCount = state.students.filter((s) => s.rte && s.active !== false).length; const claimAmt = Math.max(18000, rteCount * 18000); setState((p) => ({ ...p, rteClaims: [{ id: `RTE-26-Q${p.rteClaims.length + 1}`, period: `Q${p.rteClaims.length + 1} Claim Batch`, students: rteCount, amount: claimAmt, status: 'Submitted' }, ...p.rteClaims], auditLogs: withAudit(p, 'Accountant', `Generated RTE claim batch (${rteCount} active RTE seats, ${formatINR(claimAmt)})`) })); notify(`RTE Claim Batch generated for ${rteCount} active RTE student(s)!`) }}
              onOpenStudent360={setStudent360}
              onOpenReceipt={setReceiptModal}
              onTallySync={() => { setState((p) => ({ ...p, tallySyncedAt: nowLabel(), auditLogs: withAudit(p, 'Accountant', 'Exported balanced double-entry Tally Prime XML') })); notify('Downloaded balanced Tally Prime XML batch!') }}
              onNotify={notify}
            />
          )}

          {activeModule === 'teacher' && (
            <TeacherView
              state={state} initialTab={subTab || 'attendance'} onChangeTab={setSubTab}
              onToggleAttendance={(id, status) => setState((p) => ({ ...p, students: p.students.map((s) => (s.id === id ? { ...s, status } : s)) }))}
              onMarkAllPresent={(cls) => { setState((p) => ({ ...p, students: p.students.map((s) => (cls === 'All' || `${s.grade}${s.sec}` === cls ? { ...s, status: 'P' } : s)) })); notify(`Marked ${cls} all Present!`) }}
              onSubmitAttendance={(absentCount, cls) => { setState((p) => ({ ...p, auditLogs: withAudit(p, 'Teacher', `Submitted ${cls} attendance (${absentCount} absent)`), waOutbox: absentCount > 0 ? withWa(p, `${absentCount} absent student parent(s)`, 'attendance_absent_alert', 'Push → WA ₹0.12', `📋 Attendance Alert (${cls}): Child marked Absent for Period 1 on ${p.workingDate}.`) : p.waOutbox })); notify(absentCount > 0 ? `Saved ${cls}! ${absentCount} parent alerts queued.` : `Saved ${cls}! 100% present.`) }}
              onAddDiary={({ grade = '7A', subject, title, body, attachments = [], consentRequired }) => { setState((p) => ({ ...p, diary: [{ id: `DR-${Date.now()}`, grade, audience: 'parents', subject, title, body, attachments, consentRequired, meta: `Grade ${grade} · Just now${attachments.length ? ` · ${attachments.length} file${attachments.length > 1 ? 's' : ''}` : ' · text note'}`, ack: 1, total: grade === '3B' ? 36 : 42 }, ...p.diary], auditLogs: withAudit(p, 'Teacher', `Posted ${subject} diary for ${grade}: ${title}`) })); notify(`Diary posted to Grade ${grade} with formatting & attachments!`) }}
              onApproveLeave={(id) => { const lv = state.leaves.find((l) => l.id === id); setState((p) => ({ ...p, leaves: p.leaves.map((l) => (l.id === id ? { ...l, status: 'approved' } : l)), students: lv ? p.students.map((s) => (s.id === lv.studentId ? { ...s, status: 'L', leaveNote: lv.reason } : s)) : p.students, auditLogs: withAudit(p, 'Teacher', `Approved leave for ${lv?.studentName || id}`), waOutbox: lv ? withWa(p, lv.studentName, 'leave_approved', 'Push ₹0.00', `✅ Leave approved for ${lv.studentName} (${lv.dates}).`) : p.waOutbox })); notify('Leave approved, logged & synced as L!') }}
              onDeclineLeave={(id) => { const lv = state.leaves.find((l) => l.id === id); setState((p) => ({ ...p, leaves: p.leaves.map((l) => (l.id === id ? { ...l, status: 'declined' } : l)), auditLogs: withAudit(p, 'Teacher', `Declined leave for ${lv?.studentName || id}`), waOutbox: lv ? withWa(p, lv.studentName, 'leave_declined', 'Push ₹0.00', `ℹ️ Leave request declined for ${lv.studentName}.`) : p.waOutbox })); notify('Leave declined & logged.') }}
              onUpdateMark={(sid, val) => setState((p) => ({ ...p, marks: { ...p.marks, [sid]: val } }))}
              onUpdateSubjectMark={(term, subject, sid, val) => setState((p) => ({
                ...p,
                subjectMarks: { ...(p.subjectMarks || {}), [`${term}::${subject}::${sid}`]: val },
                ...(term === 'Half-Yearly' && subject === 'Mathematics' ? { marks: { ...p.marks, [sid]: val } } : {}),
              }))}
              onAddAbsenceSub={(data) => { setState((p) => ({ ...p, substitutions: [{ id: `SUB-${Date.now()}`, ...data, assignedTo: null }, ...p.substitutions] })); notify(`Logged absence for ${data.absentTeacher}!`) }}
              onAssignSub={(subId, name) => { setState((p) => ({ ...p, substitutions: p.substitutions.map((x) => (x.id === subId ? { ...x, assignedTo: name } : x)), auditLogs: withAudit(p, 'Principal', `Assigned substitute ${name}`), waOutbox: withWa(p, name, 'substitution_assigned', 'Push ₹0.00', `📚 Substitution period assigned. Tap to view lesson plan.`) })); notify(`Assigned ${name} & pushed alert!`) }}
              onOpenStudent360={setStudent360}
              onOpenHpc={(s, board = 'CBSE', term = 'Half-Yearly') => openHpc(s, board, term)}
              onSendCheckIn={(s, horizon, teacherName) => {
                setState((p) => ({
                  ...p,
                  waOutbox: withWa(p, `${s.guardian} (${s.phone})`, `kpi_checkin_${horizon}`, 'Push → WA ₹0.12', `📈 Academic Check-In (${horizon}-term) from ${teacherName}: Quick update on ${s.name}'s progress. Reply to book a 5-min call.`),
                  auditLogs: withAudit(p, teacherName, `Sent ${horizon}-term KPI check-in to ${s.guardian}`),
                }))
                notify(`Check-in sent to ${s.name}'s parent from ${teacherName}!`)
              }}
              onToggleGoal={(goalId, title, teacherName) => {
                setState((p) => {
                  const nextDone = !(p.teacherGoals && p.teacherGoals[goalId])
                  return {
                    ...p,
                    teacherGoals: { ...(p.teacherGoals || {}), [goalId]: nextDone },
                    auditLogs: withAudit(p, teacherName, `${nextDone ? 'Completed' : 'Reopened'} KPI goal: ${title}`),
                  }
                })
                notify('Updated your personal KPI goal!')
              }}
              onAddCustomGoal={(tid, title) => {
                setState((p) => ({
                  ...p,
                  customTeacherGoals: {
                    ...(p.customTeacherGoals || {}),
                    [tid]: [...((p.customTeacherGoals && p.customTeacherGoals[tid]) || []), { id: `cg-${Date.now()}`, title }],
                  },
                }))
                notify('Added personal trend goal!')
              }}
              onNotify={notify}
            />
          )}

          {activeModule === 'parent' && (
            <ParentView
              state={state} initialTab={subTab || 'home'}
              onPaySiblings={handlePaySiblings}
              onAckCircular={(id) => { setState((p) => ({ ...p, circularsAck: { ...p.circularsAck, [id]: true } })); notify('Circular acknowledged!') }}
              onSubmitLeave={(student, reason, dates, attachments = []) => { setState((p) => ({ ...p, leaves: [{ id: `LV-${Date.now()}`, studentId: student.id, studentName: `${student.name} (${student.grade}${student.sec})`, dates, reason, attachments, status: 'pending' }, ...p.leaves], auditLogs: withAudit(p, 'Parent', `Applied leave for ${student.name}${attachments.length ? ` (${attachments.length} attachment)` : ''}`) })); notify('Leave sent to Class Teacher!') }}
              onBookPtm={(b) => { setState((p) => ({ ...p, ptmBookings: [...p.ptmBookings, b] })); notify(`PTM booked for ${b.student} — ${b.slot}!`) }}
              onUpdateConsent={(k) => { setState((p) => ({ ...p, dpdpConsents: { ...p.dpdpConsents, [k]: !p.dpdpConsents[k] }, auditLogs: withAudit(p, 'Parent', `Updated DPDP consent (${k})`) })); notify('DPDP consent updated.') }}
              onOpenHpc={(s, board = 'CBSE', term = 'Half-Yearly') => openHpc(s, board, term)}
              onOpenReceipt={setReceiptModal}
            />
          )}

          {activeModule === 'crm' && (
            <CrmView
              state={state} initialTab={subTab || 'kanban'}
              onAddLead={handleAddLead}
              onAdvanceLead={(id) => { const st = ['New', 'Contacted', 'Tour Booked', 'Offered', 'Enrolled']; setState((p) => ({ ...p, leads: p.leads.map((l) => l.id === id ? { ...l, stage: st[Math.min(4, st.indexOf(l.stage) + 1)], slaOverdue: false } : l) })) }}
              onScheduleTour={(leadId, slot) => { const ld = state.leads.find((x) => x.id === leadId); setState((p) => ({ ...p, leads: p.leads.map((l) => l.id === leadId ? { ...l, stage: 'Tour Booked', tourSlot: slot, slaOverdue: false, notes: [{ ts: `Today ${nowLabel()}`, text: `Tour scheduled: ${slot}` }, ...(l.notes || [])] } : l), auditLogs: withAudit(p, 'Counsellor', `Booked tour ${leadId} (${slot})`), waOutbox: ld ? withWa(p, `${ld.parent} (${ld.phone})`, 'campus_tour_confirmed', 'WA Utility ₹0.12', `📅 Campus Tour confirmed for ${ld.childName} (${slot}) at ${ld.campus}. Maps pin attached.`) : p.waOutbox })); notify(`Tour booked for ${slot} & WA confirmation queued!`) }}
              onMarkLost={(leadId, reason) => { setState((p) => ({ ...p, leads: p.leads.map((l) => l.id === leadId ? { ...l, stage: 'Lost', lostReason: reason, slaOverdue: false } : l), auditLogs: withAudit(p, 'Counsellor', `Marked ${leadId} Lost (${reason})`) })); notify(`Marked ${leadId} Lost (${reason}).`) }}
              onRestoreLead={(id) => { setState((p) => ({ ...p, leads: p.leads.map((l) => l.id === id ? { ...l, stage: 'New', lostReason: null } : l), auditLogs: withAudit(p, 'Counsellor', `Restored lead ${id} to pipeline`) })); notify(`Restored ${id}.`) }}
              onDeleteLead={(id) => { setState((p) => ({ ...p, leads: p.leads.filter((l) => l.id !== id), auditLogs: withAudit(p, 'Counsellor', `Deleted test lead ${id}`) })); notify(`Deleted test lead ${id}.`) }}
              onAddLeadNote={(id, text, attachments = []) => { setState((p) => ({ ...p, leads: p.leads.map((l) => l.id === id ? { ...l, slaOverdue: false, notes: [{ ts: `Today ${nowLabel()}`, text, attachments }, ...(l.notes || [])] } : l) })); notify(attachments.length ? `Note logged with ${attachments.length} attachment!` : 'Note logged!') }}
              onEnrolLead={handleEnrolLead}
              onUpdateKyc={(id, k, status, fileMeta) => { const ld = state.leads.find((x) => x.id === id); setState((p) => ({ ...p, leads: p.leads.map((l) => l.id === id ? { ...l, kyc: { ...l.kyc, [k]: status }, ...(fileMeta ? { kycFiles: { ...(l.kycFiles || {}), [k]: fileMeta } } : {}) } : l), auditLogs: withAudit(p, 'Counsellor', `Updated KYC ${k.toUpperCase()} for ${id} → ${status}${fileMeta ? ` (${fileMeta.name})` : ''}`), waOutbox: status === 'reupload' && ld ? withWa(p, `${ld.parent} (${ld.phone})`, 'kyc_reupload_req', 'WA Utility ₹0.12', `📎 Please re-upload a clear copy of ${k.toUpperCase()} for ${ld.childName} using your secure link.`) : p.waOutbox })); notify(fileMeta ? `Uploaded ${fileMeta.name} — review & click Verify!` : status === 'verified' ? 'KYC verified!' : 'Re-upload link queued in WA Outbox!') }}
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
                  status: 'P', daysOverdue: r.pending > 0 ? 18 : 0, paidTotal: 0, active: true, apaar: '', pen: '', attendancePct: 95, busRoute: 'R-04',
                }))
                setState((p) => ({ ...p, students: [...mapped, ...p.students], auditLogs: withAudit(p, 'Onboarding', `Imported ${mapped.length} students via RFC-4180 CSV Mapper`) }))
                notify(`Imported ${mapped.length} students into live Student Master!`)
              }}
              onAddStaff={(st) => {
                const b = Number(st.basic) || 30000
                const h = st.hra !== '' && Number(st.hra) >= 0 ? Number(st.hra) : Math.round(b * 0.4)
                const gross = b + h
                setState((p) => ({ ...p, staff: [{ id: `ST-${Date.now()}`, name: st.name, role: st.role, regime: 'New', basic: b, hra: h, pf: Math.min(1800, Math.round(b * 0.12)), esi: gross <= 21000 ? Math.round(gross * 0.0075) : 0, pt: 200, tds: gross > 100000 ? 4500 : 0, attachments: st.attachments || [] }, ...p.staff] }))
                notify(`Added ${st.name} to Payroll (ESI on gross ₹${gross.toLocaleString('en-IN')})!`)
              }}
              onToggleRegime={(id) => setState((p) => ({ ...p, staff: p.staff.map((s) => s.id === id ? { ...s, regime: s.regime === 'New' ? 'Old' : 'New' } : s) }))}
              onAddVisitor={(v) => { setState((p) => ({ ...p, visitors: [{ id: `VS-${Date.now()}`, name: v.name, purpose: v.purpose, phone: '+91 98xxx xxxxx', host: 'Office', timeIn: nowLabel(), status: 'Inside', attachments: v.attachments || [] }, ...p.visitors], auditLogs: withAudit(p, 'Gate Guard', `Checked in visitor ${v.name}${v.attachments?.length ? ` (${v.attachments.length} ID proof)` : ''}`) })); notify(`Visitor ${v.name} checked in!`) }}
              onCheckOutVisitor={(id) => { setState((p) => ({ ...p, visitors: p.visitors.map((v) => v.id === id ? { ...v, status: 'Checked Out', timeOut: nowLabel() } : v), auditLogs: withAudit(p, 'Gate Guard', `Checked out visitor ${id}`) })); notify('Visitor checked out!') }}
              onReleaseGatePass={(studentLabel, otpCode, attachments = []) => {
                setState((p) => ({
                  ...p,
                  auditLogs: withAudit(p, 'Gate Guard', `Verified OTP ${otpCode} & released ${studentLabel}${attachments.length ? ` (${attachments.length} doc)` : ''}`),
                  waOutbox: withWa(p, 'Rajesh Sharma (+91 98765 43210)', 'gate_pickup_verified', 'Push → WA ₹0.12', `🛡️ Early Pickup Confirmed: ${studentLabel} released via OTP ${otpCode} at ${nowLabel()}.`),
                }))
                notify(`OTP verified! ${studentLabel} exit logged & WA sent to parent.`)
              }}
              onToggleBusAlert={(routeId) => {
                const r = state.routes.find((x) => x.id === routeId)
                const raising = !r?.safetyAlert
                setState((p) => ({
                  ...p,
                  routes: p.routes.map((x) => x.id === routeId ? { ...x, safetyAlert: raising } : x),
                  auditLogs: withAudit(p, 'Transport Safety', raising ? `URGENT: Unaccounted-child alert on ${routeId}` : `Resolved safety alert on ${routeId}`),
                  waOutbox: raising ? withWa(p, 'Transport Head & Principal', 'bus_safety_urgent', 'Push + WA ₹0.12', `🚨 URGENT (${routeId}): 1 student marked Boarded, exit scan missing.`) : p.waOutbox,
                }))
                notify(raising ? `URGENT safety alert raised on ${routeId}!` : `Safety alert cleared on ${routeId}.`)
              }}
              onFixUdise={(sid) => { setState((p) => ({ ...p, students: p.students.map((s) => s.id === sid ? { ...s, apaar: s.apaar || `AP-${Math.floor(1000 + Math.random() * 9000)}`, pen: s.pen || `PEN-${Math.floor(10000 + Math.random() * 90000)}` } : s) })); notify(`UDISE+ APAAR/PEN verified for ${sid}!`) }}
              onOpenStudent360={setStudent360}
              onNotify={notify}
            />
          )}

          {activeModule === 'setup' && (
            <SetupMasterView
              state={state}
              activeTab={subTab || 'campuses'}
              onUpdateMaster={(key, nextValue, auditMsg) => {
                setState((p) => ({ ...p, [key]: nextValue, auditLogs: withAudit(p, personaId === 'trustee' ? 'Trustee' : 'Principal', auditMsg) }))
                notify(auditMsg)
              }}
              onUpdateBusZones={(busZones) => {
                setState((p) => ({ ...p, feeConfig: { ...p.feeConfig, busZones }, auditLogs: withAudit(p, personaId === 'trustee' ? 'Trustee' : 'Principal', 'Updated Bus Transport Zones') }))
                notify('Bus Transport Zones saved & synced to Student Master!')
              }}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      <footer className="no-print border-t border-slate-200 bg-white px-4 py-2 text-center text-[11px] text-slate-400">
        {brand.schoolName} ({brand.affiliation}) · Powered by QuantumLeap v7.0 Full School OS · Synthetic data stored locally; production enforces Postgres RLS & DPDP Act 2023 compliance · <button onClick={() => setShowRoadmap(true)} className="text-indigo-700 font-semibold hover:underline">Phase 2–3 Roadmap</button>
      </footer>

      {showDateModal && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" onClick={() => setShowDateModal(false)}>
          <div className="w-full max-w-xs rounded-xl bg-white border border-slate-200 p-5 space-y-3 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-sm font-bold flex items-center gap-2">Working Date <kbd className="rounded border border-slate-300 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px]">F2</kbd></h3>
            <input type="date" value={state.workingDate} onChange={(e) => setState((p) => ({ ...p, workingDate: e.target.value }))} className="w-full rounded border border-slate-300 px-3 py-2 text-sm" />
            <button onClick={() => { setShowDateModal(false); notify(`Working date set to ${state.workingDate}`) }} className="w-full rounded bg-indigo-700 py-2 text-xs font-bold text-white">Apply Date</button>
          </div>
        </div>
      )}

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        role={personaId}
        students={state.students}
        leads={state.leads}
        onNavigate={navigate}
        onSelectStudent={(sid) => { setFocusedStudentId(sid); navigate('finance', 'counter') }}
        onOpenStudent360={setStudent360}
        onSelectLead={() => navigate('crm', 'kanban')}
      />
      <ReceiptModal
        receipt={receiptModal}
        brand={brand}
        role={personaId}
        onClose={() => setReceiptModal(null)}
        onSendWa={(r) => {
          setState((p) => ({
            ...p,
            waOutbox: withWa(p, `${r.studentName} (Parent)`, 'fee_receipt_pdf', 'Push → WA ₹0.12', `📄 ${brand.schoolName}: Fee Receipt #${r.receiptNo} (${formatINR(r.amount)} via ${r.mode}) PDF attached.`),
            auditLogs: withAudit(p, 'Accountant', `Queued WhatsApp PDF for receipt #${r.receiptNo}`),
          }))
          notify(`Receipt #${r.receiptNo} queued in WA Outbox!`)
        }}
        onNotify={notify}
      />
      {showRoadmap && (
        <div role="dialog" aria-modal="true" aria-label="Phase 2 and 3 Roadmap" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" onClick={() => setShowRoadmap(false)}>
          <div className="w-full max-w-2xl rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-3.5 bg-slate-50 border-b border-slate-200">
              <div><h3 className="text-sm font-bold text-slate-900">Included in Phase 2 & Phase 3 Roadmap</h3><p className="text-[11px] text-slate-500">Beyond this interactive Phase 1–UX demo — zero surprise gaps</p></div>
              <button aria-label="Close roadmap" onClick={() => setShowRoadmap(false)}><X className="h-4 w-4 text-slate-400" /></button>
            </div>
            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 space-y-1.5">
                <p className="font-bold text-indigo-900">Phase 2 (Months 4–6 · Operational Stickiness)</p>
                <ul className="space-y-1 text-slate-700 list-disc list-inside">
                  <li>Library barcode circulation & fine ledger</li>
                  <li>Hostel mess, room allocation & warden passes</li>
                  <li>Inventory, uniform & asset store PO workflow</li>
                  <li>Biometric / RFID attendance hardware webhooks</li>
                  <li>Automated AI-assisted conflict-free timetable</li>
                </ul>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-1.5">
                <p className="font-bold text-emerald-900">Phase 3 (Months 7–12 · Enterprise & India Scale)</p>
                <ul className="space-y-1 text-slate-700 list-disc list-inside">
                  <li>Vernacular scripts: Hindi, Marathi, Tamil, Telugu, Kannada, Gujarati</li>
                  <li>SAML / SSO & granular multi-branch RBAC matrix</li>
                  <li>Predictive fee-default & dropout early-warning AI</li>
                  <li>Embedded fee EMI financing (NBFC partner API)</li>
                  <li>Optional India-region AWS (ap-south-1/2) silo DB</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
      <Student360Drawer
        student={student360}
        students={state.students}
        role={personaId}
        onSelectStudent={setStudent360}
        state={state}
        onClose={() => setStudent360(null)}
        onCollect={(sid) => { setFocusedStudentId(sid); navigate('finance', 'counter') }}
        onOpenHpc={(s) => openHpc(s)}
        onOpenReceipt={setReceiptModal}
        onArchive={handleArchiveStudent}
      />
      <HpcReportModal
        student={hpcCtx?.student}
        students={state.students}
        role={personaId}
        onSelectStudent={(next) => setHpcCtx((prev) => (prev ? { ...prev, student: next } : { student: next, board: 'CBSE', term: 'Half-Yearly' }))}
        onUpdateMark={(sid, val) => setState((p) => ({ ...p, marks: { ...p.marks, [sid]: val } }))}
        mark={hpcCtx?.student ? state.marks[hpcCtx.student.id] : null}
        subjectMarks={state.subjectMarks || {}}
        brand={brand}
        initialBoard={hpcCtx?.board || 'CBSE'}
        initialTerm={hpcCtx?.term || 'Half-Yearly'}
        onClose={() => setHpcCtx(null)}
        onNotify={notify}
      />
      <WaOutboxDrawer open={waOpen} items={state.waOutbox} onClose={() => setWaOpen(false)} />
      <BrandSettingsDrawer open={brandOpen} brand={brand} onChangeBrand={(next) => setState((p) => ({ ...p, brand: next }))} onClose={() => setBrandOpen(false)} />

      {toast && (
        <div role="status" className="no-print fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-xs font-medium text-white shadow-xl max-w-sm">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  )
}
