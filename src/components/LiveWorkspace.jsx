import React, { useState, useEffect, useCallback, useMemo } from 'react'
import {
  LogOut, ShieldCheck, CheckCircle2, AlertTriangle, RefreshCw, Download,
  Menu, ChevronRight, Globe, Building2, Shield, KeyRound, Activity, Landmark, Users, GraduationCap,
  Search, SlidersHorizontal, X
} from 'lucide-react'
import SidebarNav, { NAV_TREE, ROLE_MODULES, getAllowedTabs } from './SidebarNav'
import { authApi, attendanceApi, apiDownloadFile } from '../api/client'
import { clearAllQueuedRollCalls } from '../api/offlineQueue'
import ErrorBoundary from './ErrorBoundary'
import { setupApi } from '../api/setupApi'
import { academicsApi } from '../api/academicsApi'
import { sprint9Api } from '../api/sprint9Api'
import { portalApi } from '../api/portalApi'
import { i18nPushApi } from '../api/i18nPushApi'
import { planApi } from '../api/planApi'
import { applyBrandTheme } from '../data/brandTheme'
import { LANGUAGES, t } from '../i18n/translations'
import { formatSectionLabel } from '../utils/formatters'
import LiveFinanceViews from './live/LiveFinanceViews'
import LiveCrmViews from './live/LiveCrmViews'
import LiveSetupViews from './live/LiveSetupViews'
import LiveAcademicsViews, { KpiHorizonCards } from './live/LiveAcademicsViews'
import LiveParentViews from './live/LiveParentViews'
import LiveEnterpriseView from './live/LiveEnterpriseView'
import LiveWellbeingView from './live/LiveWellbeingView'
import PlanUpgradeCard from './live/PlanUpgradeCard'
import { LivePayrollTab, LiveKpiLoopsTab, LiveOpsTab, LiveMigrationTab, LiveCampusModulesTab } from './LivePhase2Tabs'
import { LiveTrustCommandTab, LiveDpdpTab } from './LivePhase3Tabs'
import { sortSectionsNaturally } from '../utils/formatters'

/**
 * Demo-Exact Live API Workspace (VITE_DEMO_MODE === 'false').
 * Uses the EXACT same CSS, white-label top header, collapsible SidebarNav (NAV_TREE),
 * breadcrumbs, role landing modules, and SoD tab scoping as the marketed Sales Demo,
 * with every screen backed by real PostgreSQL 16 + RLS + JWT APIs.
 */
function LiveBroadcastCirculars({ campusId, can, notify, fail }) {
  const [items, setItems] = useState([])
  const [sections, setSections] = useState([])
  const [form, setForm] = useState({ audience: 'ALL_PARENTS', targetSectionId: '', subject: 'Circular', title: '', bodyMarkdown: '', consentRequired: false })

  const load = useCallback(async () => {
    try {
      const [d, cls] = await Promise.all([
        portalApi.listDiary(),
        can('ATTENDANCE_READ') ? attendanceApi.listClasses().catch(() => []) : Promise.resolve([]),
      ])
      setItems(d || [])
      const sorted = sortSectionsNaturally(cls || [])
      setSections(sorted)
      if (!form.targetSectionId && sorted[0]?.id) setForm((p) => ({ ...p, targetSectionId: sorted[0].id }))
    } catch (e) { fail(e) }
  }, [fail, can, form.targetSectionId])
  useEffect(() => { load() }, [load])

  return (
    <div className="space-y-4 text-xs">
      {can('DIARY_WRITE') && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
          <h2 className="text-sm font-bold">Broadcast Official School Circular</h2>
          <div className="flex flex-wrap gap-2">
            <select value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })} className="rounded border bg-white px-2.5 py-1.5 font-semibold">
              <option value="ALL_PARENTS">All Parents</option>
              <option value="GRADE_SECTION">Specific Class / Section</option>
              <option value="WING_9_12">Senior Wing (9–12)</option>
              <option value="FACULTY_INTERNAL">Faculty Internal</option>
              <option value="BOARD_ONLY">Trust Board Only</option>
            </select>
            {form.audience === 'GRADE_SECTION' && sections.length > 0 && (
              <select aria-label="Target class section" value={form.targetSectionId} onChange={(e) => setForm({ ...form, targetSectionId: e.target.value })} className="rounded border bg-white px-2.5 py-1.5 font-semibold">
                {sections.map((s) => <option key={s.id} value={s.id}>{formatSectionLabel(s.label)} ({s.studentCount})</option>)}
              </select>
            )}
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Circular headline…" className="flex-1 min-w-[180px] rounded border px-3 py-1.5" />
            <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={form.consentRequired} onChange={(e) => setForm({ ...form, consentRequired: e.target.checked })} /> Ack required</label>
          </div>
          <textarea value={form.bodyMarkdown} onChange={(e) => setForm({ ...form, bodyMarkdown: e.target.value })} rows={3} placeholder="Official message body…" className="w-full rounded border p-2" />
          <button
            disabled={!form.title.trim() || !form.bodyMarkdown.trim()}
            onClick={async () => {
              try {
                await portalApi.createDiary({
                  campusId,
                  audience: form.audience,
                  classSectionId: form.audience === 'GRADE_SECTION' ? form.targetSectionId : null,
                  subject: form.subject,
                  title: form.title,
                  bodyMarkdown: form.bodyMarkdown,
                  consentRequired: form.consentRequired,
                  attachmentsJson: '[]',
                })
                notify(`Broadcast circular published to ${form.audience === 'GRADE_SECTION' ? (sections.find((x) => x.id === form.targetSectionId)?.label || 'section') : form.audience}!`)
                setForm({ ...form, title: '', bodyMarkdown: '' })
                load()
              } catch (e) { fail(e) }
            }}
            className="rounded-lg bg-indigo-700 text-white px-4 py-1.5 font-bold disabled:opacity-50"
          >
            Publish Circular
          </button>
        </div>
      )}
      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
        <h3 className="font-bold">Published Circulars ({items.length})</h3>
        {items.length === 0 ? <p className="text-slate-400">No circulars published yet.</p> : (
          <div className="divide-y">
            {items.map((d) => (
              <div key={d.id} className="py-2 space-y-0.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong>{d.title}</strong>
                  <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-800">{d.audience || 'ALL_PARENTS'}{d.ackCount != null ? ` · ${d.ackCount} ack` : ''}</span>
                </div>
                <p className="text-slate-600">{d.body || d.bodyMarkdown}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function LiveRoiEstimator() {
  const [students, setStudents] = useState(1200)
  const [campuses, setCampuses] = useState(2)
  const awsMonthly = Math.round(campuses * 1800 + Math.max(1, students / 1000) * 3800)
  const paperAndManualSavedYearly = Math.round(students * 420)
  const feeLeakageSavedYearly = Math.round(students * 1150)
  const saasYearly = Math.round(students * 360)
  const infraYearly = awsMonthly * 12
  const netBenefit = paperAndManualSavedYearly + feeLeakageSavedYearly - saasYearly - infraYearly
  return (
    <div className="space-y-4 text-xs">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2"><Landmark className="h-5 w-5 text-indigo-700" /> ROI &amp; SaaS Plans</h1>
        <p className="text-xs text-slate-500">Interactive Year-1 Trust ROI estimator · Starter Mumbai (India) vs Multi-AZ HA sizing</p>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="space-y-1.5">
            <div className="flex justify-between font-semibold text-slate-700"><span>Total Students</span><strong className="text-indigo-700 tabular-nums">{students.toLocaleString('en-IN')}</strong></div>
            <input type="range" min="300" max="5000" step="100" value={students} onChange={(e) => setStudents(Number(e.target.value))} className="w-full accent-indigo-700" />
          </label>
          <label className="space-y-1.5">
            <div className="flex justify-between font-semibold text-slate-700"><span>Campuses</span><strong className="text-indigo-700 tabular-nums">{campuses}</strong></div>
            <input type="range" min="1" max="8" step="1" value={campuses} onChange={(e) => setCampuses(Number(e.target.value))} className="w-full accent-indigo-700" />
          </label>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl border bg-slate-50 p-3.5"><p className="text-slate-500">Est. AWS / Month</p><p className="text-lg font-extrabold tabular-nums text-slate-900">₹{awsMonthly.toLocaleString('en-IN')}</p><p className="text-[10px] text-slate-400">~₹{Math.round((awsMonthly * 12) / students)}/student/yr</p></div>
          <div className="rounded-xl border bg-slate-50 p-3.5"><p className="text-slate-500">Paper &amp; Ops Saved</p><p className="text-lg font-extrabold tabular-nums text-emerald-700">₹{paperAndManualSavedYearly.toLocaleString('en-IN')}</p><p className="text-[10px] text-slate-400">Annualized estimate</p></div>
          <div className="rounded-xl border bg-slate-50 p-3.5"><p className="text-slate-500">Leakage Recovery</p><p className="text-lg font-extrabold tabular-nums text-emerald-700">₹{feeLeakageSavedYearly.toLocaleString('en-IN')}</p><p className="text-[10px] text-slate-400">WA reminders + RTE</p></div>
          <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-3.5"><p className="text-indigo-700 font-semibold">Est. Net Year-1 Gain</p><p className="text-lg font-extrabold tabular-nums text-indigo-900">₹{netBenefit.toLocaleString('en-IN')}</p><p className="text-[10px] text-indigo-600">After AWS &amp; ₹360/stu SaaS</p></div>
        </div>
        <p className="text-[11px] text-slate-500">Starter Mumbai (India) reference: <strong>~₹3,650–₹6,050 / 1,000 students / month</strong> · Multi-AZ HA: <strong>~₹7,150–₹11,000 / month</strong>. Estimates are indicative planning figures.</p>
      </div>
    </div>
  )
}

export default function LiveWorkspace({ user, brand, onBrandingSynced, onLogout }) {
  const role = (user?.role || '').toUpperCase()
  const personaId = role.toLowerCase()
  const perms = useMemo(() => new Set(user?.permissions || []), [user?.permissions])
  const can = useCallback((p) => perms.has(p), [perms])

  const [refreshKey, setRefreshKey] = useState(0)

  // Live plan entitlement + white-label branding state (refreshes cleanly from /api/v1/plan/current so Control Plane updates appear immediately)
  const [planInfo, setPlanInfo] = useState(() => (user?.planCode ? {
    planCode: user.planCode,
    planDisplayName: user.planDisplayName,
    subscriptionStatus: user.subscriptionStatus,
    entitlements: user.entitlements || [],
    readOnlyFeatures: user.readOnlyFeatures || [],
    limits: user.limits || null,
    branding: user.branding || null,
    impersonation: user.impersonation || { active: false },
  } : null))
  useEffect(() => {
    let active = true
    planApi.getCurrent().then((res) => {
      if (active && res?.planCode) {
        setPlanInfo(res)
        if (res.branding && onBrandingSynced) onBrandingSynced(res.branding)
      }
    }).catch(() => {})
    return () => { active = false }
  }, [user?.tenantId, refreshKey, onBrandingSynced])

  const effectiveBrand = useMemo(() => {
    const b = planInfo?.branding || user?.branding
    if (b?.primary || b?.schoolName) {
      return {
        schoolName: b.schoolName || user?.tenantName || 'QuantumLeap School ERP',
        tagline: b.tagline || 'K-12 Multi-Board School OS',
        crest: b.crest || (user?.tenantCode || 'QL').slice(0, 2).toUpperCase(),
        affiliation: b.affiliation || '',
        primary: b.primary || '#3730A3',
      }
    }
    return {
      schoolName: user?.tenantName || brand?.schoolName || 'QuantumLeap School ERP',
      tagline: brand?.tagline || 'K-12 Multi-Board School OS',
      crest: (user?.tenantCode || brand?.crest || 'QL').slice(0, 2).toUpperCase(),
      affiliation: brand?.affiliation || '',
      primary: brand?.primary || '#3730A3',
    }
  }, [planInfo?.branding, user?.branding, user?.tenantName, user?.tenantCode, brand])

  useEffect(() => {
    applyBrandTheme(effectiveBrand)
  }, [effectiveBrand])

  const entitledSet = useMemo(() => new Set(planInfo?.entitlements || user?.entitlements || []), [planInfo, user?.entitlements])
  const readOnlySet = useMemo(() => new Set(planInfo?.readOnlyFeatures || user?.readOnlyFeatures || []), [planInfo, user?.readOnlyFeatures])
  const hasPlanInfo = Boolean(planInfo?.planCode || user?.planCode)
  const isDecisionMaker = personaId === 'trustee' || personaId === 'principal' || personaId === 'accountant' || personaId === 'rbac_admin' || personaId === 'school_admin'

  const featureForTab = useCallback((modId, tabId) => {
    if (modId === 'trustee' && (tabId === 'overview' || tabId === 'governance')) return { key: 'MULTI_BRANCH', minPlan: 'ENTERPRISE' }
    if (modId === 'kpis') return { key: 'KPI_HUB', minPlan: 'GROWTH' }
    if (modId === 'finance' && tabId === 'tally') return { key: 'TALLY_XML', minPlan: 'GROWTH' }
    if (modId === 'teacher' && (tabId === 'my-kpi' || tabId === 'class-kpi')) return { key: 'KPI_HUB', minPlan: 'GROWTH' }
    if (modId === 'crm') return { key: 'CRM', minPlan: 'CRM_WEDGE' }
    if (modId === 'ops' && tabId === 'migration') return { key: 'MIGRATION', minPlan: 'GROWTH' }
    if (modId === 'ops' && tabId === 'payroll') return { key: 'PAYROLL', minPlan: 'GROWTH' }
    if (modId === 'setup' && tabId === 'store') return { key: 'STORE_GST', minPlan: 'GROWTH' }
    if (modId === 'enterprise' && tabId === 'enterprise') return { key: 'AI_INSIGHTS', minPlan: 'ENTERPRISE' }
    if (modId === 'enterprise' && tabId === 'campus') return { key: 'LIBRARY', minPlan: 'GROWTH' }
    return null
  }, [])

  // Build clean role-scoped + plan-entitlement-scoped nav
  // - Teachers/Parents: unentitled tabs are HIDDEN (zero clutter)
  // - Trustee/Principal/Accountant: unentitled tabs stay visible with lock badge + Upgrade Request card
  const navTree = useMemo(() => {
    let baseIds = ROLE_MODULES[personaId] || []
    if (personaId === 'trustee') baseIds = ['trustee', 'principal', 'kpis', 'reports']
    if (personaId === 'wellbeing_counsellor') baseIds = []
    if (personaId === 'rbac_admin') baseIds = ['setup', 'reports']
    const decorateChild = (modId, c) => {
      if (!hasPlanInfo) return c
      const req = featureForTab(modId, c.id)
      if (!req) return c
      const ok = entitledSet.has(req.key)
      const ro = !ok && readOnlySet.has(req.key)
      if (!ok && !ro && !isDecisionMaker) return null
      return { ...c, featureKey: req.key, requiredPlan: req.minPlan, locked: !ok && !ro, readOnly: ro }
    }
    const baseGroups = NAV_TREE
      .filter((n) => baseIds.includes(n.id))
      .map((n) => {
        let children = getAllowedTabs(personaId, n.id, n.children, false)
        if (n.id === 'trustee') {
          children = children.filter((c) => c.id !== 'roi')
        }
        if (personaId === 'trustee' && n.id === 'principal') {
          children = children.filter((c) => c.id === 'pulse' || c.id === 'actions')
        }
        if (personaId === 'trustee' && n.id === 'reports') {
          children = children.filter((c) => c.id === 'library')
        }
        // Strict RBAC guard on Ops tabs (fixes QLV2-104/109/110 — never show blank Gate Pass or unauthorized Migration!)
        if (n.id === 'ops') {
          children = n.children.filter((c) => {
            if (c.id === 'migration') return can('MIGRATION_ADMIN')
            if (c.id === 'payroll') return can('PAYROLL_READ')
            if (c.id === 'transport') return can('OPS_TRANSPORT')
            if (c.id === 'gate') return can('OPS_GATE')
            if (c.id === 'udise') return can('OPS_COMPLIANCE')
            return true
          })
        }
        // Dynamic Report Library label (never hardcode "(8)" for scoped roles — fixes QLV2-106!)
        if (n.id === 'reports') {
          children = children.map((c) => c.id === 'library' ? { ...c, label: 'Report Library' } : c)
        }
        children = children.map((c) => decorateChild(n.id, c)).filter(Boolean)
        return { ...n, children }
      })
      .filter((n) => n.children.length > 0)

    const extChildren = []
    if (can('WELLBEING_READ')) {
      extChildren.push({ id: 'wellbeing', label: 'Wellbeing & Discipline', icon: Activity })
    }
    if (can('OPS_LIBRARY') || can('OPS_HOSTEL') || can('OPS_PROCUREMENT') || can('OPS_RFID_ADMIN')) {
      if (personaId !== 'trustee') {
        const campusLabel = can('OPS_LIBRARY') && can('OPS_HOSTEL') && can('OPS_PROCUREMENT')
          ? 'Library, Hostel & PO'
          : can('OPS_PROCUREMENT') && !can('OPS_LIBRARY')
            ? 'Store Vendors & POs'
            : 'Library'
        const decorated = decorateChild('enterprise', { id: 'campus', label: campusLabel, icon: Building2 })
        if (decorated) extChildren.push(decorated)
      }
    }
    if (can('DPDP_ADMIN') || can('DPDP_SELF_SERVICE')) {
      extChildren.push({ id: 'dpdp', label: 'DPDP Privacy', icon: Shield })
    }
    if (can('ENTERPRISE_ADMIN') || can('AI_INSIGHTS')) {
      const decorated = decorateChild('enterprise', {
        id: 'enterprise',
        label: can('ENTERPRISE_ADMIN') ? 'SSO, Silo DB & AI' : 'AI Early-Warning',
        icon: KeyRound,
      })
      if (decorated) extChildren.push(decorated)
    }
    if (extChildren.length > 0) {
      baseGroups.push({
        id: 'enterprise',
        label: 'Enterprise & Privacy',
        icon: Shield,
        defaultTab: extChildren[0].id,
        children: extChildren,
      })
    }
    return baseGroups
  }, [personaId, can, hasPlanInfo, entitledSet, readOnlySet, isDecisionMaker, featureForTab])

  const defaultModule = useMemo(() => {
    const preferred = personaId === 'rbac_admin' ? 'setup' : (user?.landingModule || navTree[0]?.id || 'setup')
    return navTree.find((n) => n.id === preferred) || navTree[0] || NAV_TREE[0]
  }, [personaId, user?.landingModule, navTree])

  const [activeModule, setActiveModule] = useState(defaultModule?.id || 'setup')
  const [activeTab, setActiveTab] = useState(
    personaId === 'rbac_admin' ? 'rbac' : (defaultModule?.defaultTab || defaultModule?.children?.[0]?.id || 'overview')
  )
  const [navSectionId, setNavSectionId] = useState('')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [density, setDensity] = useState('comfortable')
  const [quickOpen, setQuickOpen] = useState(false)
  const [quickQuery, setQuickQuery] = useState('')
  const [lang, setLang] = useState(() => {
    try { return localStorage.getItem('ql_lang') || 'en' } catch { return 'en' }
  })
  const [defaultCampusId, setDefaultCampusId] = useState(user?.campusIds?.[0] || '')
  const [toast, setToast] = useState(null)
  const [error, setError] = useState('')

  // Shared Reports state
  const [reportLib, setReportLib] = useState([])
  const [classes, setClasses] = useState([])
  const [terms, setTerms] = useState([])
  const [sectionId, setSectionId] = useState('')
  const [termId, setTermId] = useState('')
  const [board, setBoard] = useState('CBSE')
  const [register, setRegister] = useState(null)
  const [hpcDocs, setHpcDocs] = useState([])

  // KPI Hub state
  const [kpiData, setKpiData] = useState([])
  const [myTeacherKpi, setMyTeacherKpi] = useState(null)
  const [kpiTeachers, setKpiTeachers] = useState([])
  const [selectedTeacherKpiId, setSelectedTeacherKpiId] = useState('')

  const notify = useCallback((msg) => {
    setToast(msg)
    setError('')
    setTimeout(() => setToast((c) => (c === msg ? null : c)), 4000)
  }, [])

  const fail = useCallback((err) => {
    setError(err?.message || 'API error')
  }, [])

  useEffect(() => {
    i18nPushApi.getPreference().then((r) => {
      if (r?.langCode) {
        setLang(r.langCode)
        try { localStorage.setItem('ql_lang', r.langCode) } catch {}
      }
    }).catch(() => {})
  }, [])

  useEffect(() => {
    if (!defaultCampusId && (can('SETUP_CAMPUSES_WRITE') || can('FINANCE_READ') || can('SETUP_ADMIN') || can('TRUST_COMMAND'))) {
      setupApi.listCampuses().then((list) => { if (list?.[0]?.id) setDefaultCampusId(list[0].id) }).catch(() => {})
    }
  }, [defaultCampusId, can])

  useEffect(() => {
    if (activeModule === 'reports') {
      academicsApi.listReportsLibrary().then((r) => setReportLib(r || [])).catch(fail)
      if (can('ATTENDANCE_READ')) {
        attendanceApi.listClasses().then((cls) => {
          setClasses(sortSectionsNaturally(cls || []))
          if (!sectionId && cls?.[0]?.id) setSectionId(sortSectionsNaturally(cls)[0].id)
        }).catch(() => {})
      }
      if (can('MARKS_READ') || can('SETUP_EXAMS_WRITE') || can('SETUP_ADMIN')) {
        setupApi.listExamTerms().then((tResp) => {
          const list = Array.isArray(tResp) ? tResp : (tResp?.terms || [])
          setTerms(list)
          if (!termId && list?.[0]?.id) setTermId(list[0].id)
        }).catch(() => {})
      }
    }
    if (activeModule === 'kpis' && (!hasPlanInfo || entitledSet.has('KPI_HUB') || readOnlySet.has('KPI_HUB'))) {
      if (activeTab === 'students' && can('ATTENDANCE_READ')) {
        attendanceApi.listClasses().then(async (cls) => {
          const sorted = sortSectionsNaturally(cls || [])
          setClasses(sorted)
          const defaultSec = sorted.find((x) => x.label?.includes('7A')) || sorted[0]
          const sid = sectionId || defaultSec?.id
          if (sid) {
            if (!sectionId) setSectionId(sid)
            const k = await sprint9Api.getSectionStudentKpis(sid).catch(() => [])
            setKpiData(k || [])
          }
        }).catch(() => {})
      }
      if (activeTab === 'teachers' && can('KPI_READ')) {
        let cancelled = false
        setMyTeacherKpi(null)
        sprint9Api.listTeachers().then((ts) => {
          if (cancelled) return
          const list = ts || []
          setKpiTeachers(list)
          const targetId = selectedTeacherKpiId || (list.some((x) => x.id === user?.id) ? user?.id : list[0]?.id) || user?.id
          if (targetId && !selectedTeacherKpiId) setSelectedTeacherKpiId(targetId)
          if (targetId) {
            sprint9Api.getTeacherKpi(targetId)
              .then((res) => { if (!cancelled) setMyTeacherKpi(res) })
              .catch(() => { if (!cancelled) setMyTeacherKpi(null) })
          }
        }).catch(() => {
          if (!cancelled && user?.id) sprint9Api.getTeacherKpi(user.id).then(setMyTeacherKpi).catch(() => setMyTeacherKpi(null))
        })
        return () => { cancelled = true }
      }
    }
  }, [activeModule, activeTab, sectionId, selectedTeacherKpiId, refreshKey])

  const currentMod = navTree.find((n) => n.id === activeModule) || navTree[0]
  const currentTabMeta = currentMod?.children?.find((c) => c.id === activeTab) || currentMod?.children?.[0]

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'F8' && can('FINANCE_READ')) {
        e.preventDefault()
        setActiveModule('finance')
        setActiveTab('counter')
      } else if (e.key === 'F9' && can('FINANCE_READ')) {
        e.preventDefault()
        setActiveModule('finance')
        setActiveTab('daybook')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [can])

  const handleSelect = (modId, tabId) => {
    setError('')
    setActiveModule(modId)
    setActiveTab(tabId)
  }

  const handleLogout = async () => {
    try {
      await authApi.logout()
    } finally {
      try { localStorage.removeItem('ql_live_offline_att') } catch {}
      try { await clearAllQueuedRollCalls() } catch {}
      onLogout()
    }
  }

  const openSafeDownloadUrl = (rawUrl) => {
    try {
      const parsed = new URL(rawUrl, window.location.origin)
      const isTrustedLocal = parsed.protocol === 'http:' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
      if (parsed.protocol !== 'https:' && !isTrustedLocal && parsed.origin !== window.location.origin) {
        throw new Error('Blocked unsafe download URL protocol.')
      }
      window.open(parsed.toString(), '_blank', 'noopener,noreferrer')
    } catch (e) {
      fail(e)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Slim Dark LIVE SESSION Strip (mirrors Demo Role strip styling exactly!) */}
      <div className="no-print bg-slate-900 text-slate-200 px-2.5 sm:px-4 py-1.5">
        <div className="mx-auto max-w-[1440px] flex items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 sm:px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shrink-0 mr-1">
              <ShieldCheck className="h-3 w-3" /> <span className="hidden sm:inline">{t(lang, 'securePortal')}</span><span className="sm:hidden">Secure</span>
            </span>
            <span className="text-slate-300 truncate">
              <span className="hidden sm:inline">{t(lang, 'signedInAs')} </span><strong className="text-white">{user?.fullName || user?.email}</strong> <span className="hidden md:inline">({role === 'COUNSELLOR' ? 'ADMISSIONS COUNSELLOR' : role.replace('_', ' ')})</span>
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <label className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2 py-0.5">
              <Globe className="h-3 w-3 text-indigo-300" />
              <select
                aria-label="Language"
                value={lang}
                onChange={async (e) => {
                  const next = e.target.value
                  setLang(next)
                  try { localStorage.setItem('ql_lang', next) } catch {}
                  try { await i18nPushApi.setPreference(next); notify(`${t(next, 'languageSaved')} (${next.toUpperCase()})`) } catch (err) { fail(err) }
                }}
                className="bg-transparent text-[11px] font-semibold text-white outline-none cursor-pointer"
              >
                {LANGUAGES.map((l) => <option key={l.code} value={l.code} className="text-slate-900">{l.label}</option>)}
              </select>
            </label>
            <button onClick={() => setRefreshKey((k) => k + 1)} className="inline-flex items-center gap-1 text-slate-200 hover:text-white">
              <RefreshCw className="h-3 w-3" /> <span className="hidden sm:inline">{t(lang, 'refresh')}</span>
            </button>
            <span className="text-slate-600">|</span>
            <button onClick={handleLogout} className="inline-flex items-center gap-1 text-rose-300 hover:text-white font-semibold">
              <LogOut className="h-3 w-3" /> {t(lang, 'signOut')}
            </button>
          </div>
        </div>
      </div>

      {/* White-Label Product Header (100% identical to Demo CSS!) */}
      <header className="no-print sticky top-0 z-30 h-14 border-b border-slate-200 bg-white/95 backdrop-blur flex items-center">
        <div className="mx-auto w-full max-w-[1440px] px-3 sm:px-4 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <button aria-label="Open menu" onClick={() => setMobileNavOpen(true)} className="md:hidden shrink-0 rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50">
              <Menu className="h-4 w-4" />
            </button>
            <div className="h-8 w-8 shrink-0 rounded-lg shadow-xs flex items-center justify-center text-xs font-bold text-white" style={{ backgroundColor: effectiveBrand?.primary || '#3730A3' }}>
              {effectiveBrand?.crest || 'QL'}
            </div>
            <div className="min-w-0">
              <span className="text-sm font-bold tracking-tight text-slate-900 truncate block">{effectiveBrand?.schoolName || 'QuantumLeap School ERP'}</span>
              <p className="text-[10px] text-slate-500 hidden sm:block truncate">{effectiveBrand?.tagline || 'K-12 Multi-Board School OS'} · Powered by QuantumLeap</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => { setQuickQuery(''); setQuickOpen(true) }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-100"
              aria-label="Quick search workspace"
            >
              <Search className="h-3.5 w-3.5" /> <span className="hidden md:inline">{t(lang, 'quickJump')}</span>
            </button>
            <button
              type="button"
              onClick={() => setDensity((d) => (d === 'compact' ? 'comfortable' : 'compact'))}
              className="hidden sm:inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
              aria-label="Toggle UI density"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" /> {density === 'compact' ? t(lang, 'compact') : t(lang, 'standard')}
            </button>
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-[11px] font-bold text-indigo-800 capitalize">
              {role.toLowerCase().replace('_', ' ')} {t(lang, 'workspace')}
            </span>
          </div>
        </div>
      </header>

      <div className="mx-auto w-full max-w-[1440px] flex-1 flex flex-row">
        <SidebarNav
          personaId={personaId}
          activeModule={activeModule}
          activeTab={activeTab}
          collapsed={sidebarCollapsed}
          mobileOpen={mobileNavOpen}
          crmOnlyMode={false}
          isLiveMode={true}
          navTreeOverride={navTree.map((g) => ({
            ...g,
            label: t(lang, `nav_${g.id}`) !== `nav_${g.id}` ? t(lang, `nav_${g.id}`) : g.label,
            children: g.children.map((c) => ({
              ...c,
              label: t(lang, `tab_${c.id}`) !== `tab_${c.id}` ? t(lang, `tab_${c.id}`) : c.label,
            })),
          }))}
          onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
          onCloseMobile={() => setMobileNavOpen(false)}
          onSelect={handleSelect}
        />

        <div className="flex-1 flex flex-col min-w-0">
        <main className={`flex-1 ${density === 'compact' ? 'p-3 md:p-4 pb-16 sm:pb-6 space-y-2.5' : 'p-4 md:p-6 pb-16 sm:pb-6 space-y-4'} min-w-0`}>
          {/* Exact Demo Breadcrumb */}
          <div className="no-print flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
            <span>{currentMod?.label}</span>
            {currentTabMeta && (
              <>
                <ChevronRight className="h-3 w-3 text-slate-300" />
                <span className="text-indigo-800">{currentTabMeta.label}</span>
              </>
            )}
          </div>

          {error && (
            <div role="alert" className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-900 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" /> <span>{error}</span>
            </div>
          )}

          {planInfo?.impersonation?.active && (
            <div className="rounded-xl border border-amber-400 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-950 flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-amber-700 shrink-0" />
                <span>Support View ({planInfo.impersonation.readOnly ? 'Read-Only' : 'Elevated'}) · Operator: {planInfo.impersonation.operatorEmail} · Ticket: {planInfo.impersonation.ticketRef}</span>
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wide text-amber-800">Expires {new Date(planInfo.impersonation.expiresAt).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' })} IST</span>
            </div>
          )}

          {isDecisionMaker && planInfo?.limits && (planInfo.limits.studentWarning || planInfo.limits.campusWarning) && (() => {
            const atCap = planInfo.limits.studentCount >= planInfo.limits.studentCap || planInfo.limits.campusCount >= planInfo.limits.campusCap
            return (
              <div className={`rounded-xl border px-4 py-2 text-xs flex flex-wrap items-center justify-between gap-2 ${atCap ? 'border-rose-300 bg-rose-50 text-rose-900' : 'border-amber-200 bg-amber-50/70 text-amber-900'}`}>
                <span className="flex items-center gap-2">
                  <AlertTriangle className={`h-4 w-4 shrink-0 ${atCap ? 'text-rose-600' : 'text-amber-600'}`} />
                  <span>{atCap ? `${planInfo.planDisplayName || planInfo.planCode} plan limit reached` : `Approaching ${planInfo.planDisplayName || planInfo.planCode} plan limit`} — Students: <strong>{planInfo.limits.studentCount}/{planInfo.limits.studentCap}</strong> · Campuses: <strong>{planInfo.limits.campusCount}/{planInfo.limits.campusCap}</strong></span>
                </span>
              </div>
            )
          })()}

          {currentTabMeta?.readOnly && (
            <div className="rounded-xl border border-slate-300 bg-slate-100 px-4 py-2 text-xs text-slate-700">
              <strong>Read-Only Mode:</strong> This feature is no longer in your active <strong>{planInfo?.planDisplayName || planInfo?.planCode}</strong> plan. Historical records remain viewable; edits are disabled until upgraded.
            </div>
          )}

          <ErrorBoundary resetKey={`${activeModule}:${activeTab}`}>

          {currentTabMeta?.locked ? (
            <PlanUpgradeCard featureKey={currentTabMeta.featureKey} planInfo={planInfo} notify={notify} fail={fail} />
          ) : (<>

          {/* TRUSTEE: Command Center */}
          {activeModule === 'trustee' && (activeTab === 'overview' || activeTab === 'governance') && (
            <LiveTrustCommandTab key={`${refreshKey}:${activeTab}`} viewMode={activeTab} can={can} campusId={defaultCampusId} notify={notify} fail={fail} />
          )}
          {activeModule === 'trustee' && activeTab === 'roi' && (
            <LiveRoiEstimator />
          )}

          {/* PRINCIPAL PULSE */}
          {activeModule === 'principal' && (
            <div className="space-y-4">
              <div>
                <h1 className="text-xl font-bold tracking-tight text-slate-900">
                  {{ pulse: 'Principal Daily Cockpit', broadcast: 'School Circulars', observations: 'Walkthrough Notes', actions: 'Actions & Calendar' }[activeTab] || 'Principal Pulse'}
                </h1>
                <p className="text-xs text-slate-500">Morning campus loops, walkthrough observations, calendar &amp; action items</p>
              </div>
              {activeTab === 'broadcast' ? (
                <LiveBroadcastCirculars key={`${refreshKey}:broadcast`} campusId={defaultCampusId} can={can} notify={notify} fail={fail} />
              ) : (
                <LiveKpiLoopsTab key={`${refreshKey}:${activeTab}`} activeTab={activeTab} can={can} campusId={defaultCampusId} notify={notify} fail={fail} />
              )}
            </div>
          )}

          {/* KPI HUB */}
          {activeModule === 'kpis' && (
            <div className="space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
                  {activeTab === 'students' ? <GraduationCap className="h-5 w-5 text-indigo-700" /> : <Users className="h-5 w-5 text-indigo-700" />}
                  {activeTab === 'students' ? 'Student KPIs (3-Horizon)' : 'Teacher KPIs & Growth'}
                </h1>
                {activeTab === 'students' && classes.length > 0 && (
                  <select aria-label="Select section" value={sectionId} onChange={(e) => setSectionId(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold">
                    {classes.map((c) => <option key={c.id} value={c.id}>{formatSectionLabel(c.label)}</option>)}
                  </select>
                )}
                {activeTab === 'teachers' && kpiTeachers.length > 0 && (
                  <select aria-label="Select teacher" value={selectedTeacherKpiId} onChange={(e) => setSelectedTeacherKpiId(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold">
                    {kpiTeachers.map((tch) => <option key={tch.id} value={tch.id}>{tch.fullName} ({tch.role})</option>)}
                  </select>
                )}
              </div>
              {activeTab === 'students' ? (
                kpiData.length === 0 ? (
                  <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-slate-400">No student KPI rows computed yet for the selected section.</div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {kpiData.map((k, i) => {
                      const att = k.shortAttendancePct ?? k.attendancePct ?? k.shortTermAttPct
                      const avg = k.mediumScorePct ?? k.avgScorePct ?? k.mediumTermScorePct
                      return (
                        <div key={k.studentId || i} className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
                          <p className="font-bold text-slate-900">{k.studentName}</p>
                          <div className="grid grid-cols-2 gap-2 text-center">
                            <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-2">
                              <p className="text-[10px] text-emerald-700 font-semibold">Attendance</p>
                              <p className="text-base font-extrabold text-emerald-800 tabular-nums">{att != null ? `${att}%` : '—'}</p>
                            </div>
                            <div className="rounded-lg bg-indigo-50 border border-indigo-200 p-2">
                              <p className="text-[10px] text-indigo-700 font-semibold">Marks Avg</p>
                              <p className="text-base font-extrabold text-indigo-800 tabular-nums">{avg != null ? `${avg}%` : '—'}</p>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )
              ) : (
                <KpiHorizonCards
                  data={myTeacherKpi}
                  campusId={defaultCampusId}
                  notify={notify}
                  fail={fail}
                  onGoalsChanged={async () => {
                    if (selectedTeacherKpiId) setMyTeacherKpi(await sprint9Api.getTeacherKpi(selectedTeacherKpiId))
                  }}
                />
              )}
            </div>
          )}

          {/* REPORTS & MARKSHEETS */}
          {activeModule === 'reports' && (
            <div className="space-y-4 text-xs">
              <h1 className="text-xl font-bold tracking-tight text-slate-900">{activeTab === 'library' ? `Report Library (${reportLib.length} Exports)` : 'Marksheet Register'}</h1>
              {activeTab === 'marksheets' && (can('MARKS_READ') || can('HPC_RENDER')) && (
                <div className="space-y-3">
                  <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-wrap items-center gap-2">
                    <select value={sectionId} onChange={(e) => setSectionId(e.target.value)} className="rounded-lg border px-2.5 py-1.5">{classes.map((c) => <option key={c.id} value={c.id}>{formatSectionLabel(c.label)}</option>)}</select>
                    <select value={termId} onChange={(e) => setTermId(e.target.value)} className="rounded-lg border px-2.5 py-1.5">{terms.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
                    <select value={board} onChange={(e) => setBoard(e.target.value)} className="rounded-lg border px-2.5 py-1.5"><option>CBSE</option><option>ICSE</option><option>IB</option></select>
                    <button onClick={async () => { try { setRegister(await academicsApi.getRegister(sectionId, termId, board)) } catch (e) { fail(e) } }} className="rounded-lg bg-slate-900 text-white px-3 py-1.5 font-semibold">Compute Register</button>
                    {can('HPC_RENDER') && <button onClick={async () => { try { const j = await academicsApi.preRenderHpcBatch({ examTermId: termId, sectionId, board, brandName: effectiveBrand?.schoolName, brandColorHex: effectiveBrand?.primary }); notify(`Pre-rendered ${j.renderedCount} HPC PDF(s) → ${j.status}`); setHpcDocs(await academicsApi.listHpcDocuments(sectionId, termId)) } catch (e) { fail(e) } }} className="rounded-lg bg-indigo-700 text-white px-3 py-1.5 font-bold">Pre-Render HPC PDFs</button>}
                  </div>
                  {register && (
                    <div className="rounded-xl border bg-white p-4">
                      <p className="font-bold mb-2">{register.board} {register.termName} — {register.subjectCount} Subjects (/{register.dynamicTotalMax})</p>
                      {register.rows.map((r) => <div key={r.studentId} className="flex justify-between border-b py-1"><span>#{r.rank} · <strong>{r.studentName}</strong></span><span>{r.totalObtained}/{r.totalMax} ({r.percentage}%) · Grade <strong>{r.grade}</strong></span></div>)}
                    </div>
                  )}
                  {hpcDocs.length > 0 && (
                    <div className="rounded-xl border bg-white p-4 space-y-1.5">
                      <p className="font-bold">Pre-Rendered Immutable HPC PDFs ({hpcDocs.length})</p>
                      {hpcDocs.map((d) => <div key={d.id} className="flex justify-between border-b py-1"><span>{d.studentName} (v{d.versionNo}, {d.board})</span><button onClick={async () => { try { const u = await academicsApi.getHpcDownloadUrl(d.id); openSafeDownloadUrl(u.downloadUrl) } catch (e) { fail(e) } }} className="text-indigo-700 font-bold hover:underline">Signed PDF ↓</button></div>)}
                    </div>
                  )}
                </div>
              )}
              {activeTab === 'library' && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {reportLib.map((r) => (
                    <div key={r.code} className="rounded-xl border border-slate-200 bg-white p-4 flex items-center justify-between gap-2">
                      <div><p className="font-bold text-slate-900">{r.title}</p><p className="text-[10px] text-slate-500">{r.category}</p></div>
                      <button onClick={() => apiDownloadFile(academicsApi.getReportExportUrl(r.code, r.code === 'BOARD_RESULTS' ? { sectionId, termId, board } : {}), `${r.code.toLowerCase()}.csv`).then(() => notify(`Exported ${r.code} — Excel-ready CSV!`)).catch(fail)} className="rounded-lg border px-2.5 py-1.5 font-semibold hover:bg-slate-50 inline-flex items-center gap-1"><Download className="h-3.5 w-3.5" /> CSV</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* FEES & TALLY (All 6 Demo tabs!) */}
          {activeModule === 'finance' && (
            <LiveFinanceViews key={refreshKey} activeTab={activeTab} can={can} notify={notify} fail={fail} />
          )}

          {/* ACADEMICS (My Day, Schedule + all 7 Demo tabs!) */}
          {activeModule === 'teacher' && (
            <LiveAcademicsViews
              key={refreshKey}
              activeTab={activeTab}
              user={user}
              campusId={defaultCampusId}
              can={can}
              notify={notify}
              fail={fail}
              initialSectionId={navSectionId}
              onNavigate={(dest) => {
                if (dest && typeof dest === 'object') {
                  if (dest.sectionId) setNavSectionId(dest.sectionId)
                  setActiveTab(dest.tab)
                } else {
                  setActiveTab(dest)
                }
              }}
            />
          )}

          {/* PARENT APP (All 3 Demo tabs!) */}
          {activeModule === 'parent' && (
            <LiveParentViews key={refreshKey} activeTab={activeTab} lang={lang} notify={notify} fail={fail} />
          )}

          {/* ADMISSIONS CRM (All 3 Demo tabs!) */}
          {activeModule === 'crm' && (
            <LiveCrmViews key={refreshKey} activeTab={activeTab} campusId={defaultCampusId} can={can} notify={notify} fail={fail} />
          )}

          {/* ONBOARDING & OPS (All 5 Demo tabs!) */}
          {activeModule === 'ops' && activeTab === 'migration' && (
            <LiveMigrationTab key={refreshKey} campusId={defaultCampusId} notify={notify} fail={fail} />
          )}
          {activeModule === 'ops' && activeTab === 'payroll' && (
            <LivePayrollTab key={refreshKey} can={can} notify={notify} fail={fail} />
          )}
          {activeModule === 'ops' && (activeTab === 'transport' || activeTab === 'gate' || activeTab === 'udise') && (
            <LiveOpsTab key={`${refreshKey}:${activeTab}`} activeTab={activeTab} can={can} campusId={defaultCampusId} notify={notify} fail={fail} />
          )}

          {/* SCHOOL SETUP (All 8 Demo tabs w/ SoD!) */}
          {activeModule === 'setup' && (
            <LiveSetupViews key={refreshKey} activeTab={activeTab} campusId={defaultCampusId} can={can} notify={notify} fail={fail} />
          )}

          {/* PHASE 2–3 ENTERPRISE & PRIVACY EXTENSIONS */}
          {activeModule === 'enterprise' && activeTab === 'wellbeing' && (
            <LiveWellbeingView key={refreshKey} can={can} notify={notify} fail={fail} />
          )}
          {activeModule === 'enterprise' && activeTab === 'campus' && (
            <LiveCampusModulesTab key={refreshKey} can={can} campusId={defaultCampusId} notify={notify} fail={fail} />
          )}
          {activeModule === 'enterprise' && activeTab === 'dpdp' && (
            <LiveDpdpTab key={refreshKey} can={can} notify={notify} fail={fail} />
          )}
          {activeModule === 'enterprise' && activeTab === 'enterprise' && (
            <LiveEnterpriseView key={refreshKey} can={can} notify={notify} fail={fail} />
          )}
          </>)}
          </ErrorBoundary>
        </main>
        {/* Clean Branded Footer inside right column so sticky sidebar never gets pushed under header */}
        <footer className="no-print border-t border-slate-200 bg-white px-4 py-3 pb-4 text-center text-[11px] text-slate-500">
          {effectiveBrand?.schoolName || 'QuantumLeap School ERP'}{effectiveBrand?.affiliation && !effectiveBrand.affiliation.trim().startsWith('·') ? ` (${effectiveBrand.affiliation})` : ''} · Powered by QuantumLeap School ERP · DPDP Act 2023 Compliant
        </footer>
        </div>
      </div>

      {quickOpen && (
        <div
          className="no-print fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-start justify-center pt-20 px-4"
          onClick={() => setQuickOpen(false)}
          onKeyDown={(e) => { if (e.key === 'Escape') setQuickOpen(false) }}
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2 border-b px-3.5 py-2.5">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                autoFocus
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Escape') setQuickOpen(false) }}
                placeholder="Jump to module or tab…"
                className="flex-1 text-xs outline-none"
              />
              <button type="button" aria-label="Close quick jump" onClick={() => setQuickOpen(false)} className="text-slate-400 hover:text-slate-700"><X className="h-4 w-4" /></button>
            </div>
            <div className="max-h-72 overflow-y-auto divide-y text-xs">
              {navTree.flatMap((m) => m.children.map((c) => ({ modId: m.id, modLabel: m.label, tabId: c.id, tabLabel: c.label })))
                .filter((x) => `${x.modLabel} ${x.tabLabel}`.toLowerCase().includes(quickQuery.toLowerCase()))
                .map((x) => (
                  <button
                    key={`${x.modId}:${x.tabId}`}
                    type="button"
                    onClick={() => { handleSelect(x.modId, x.tabId); setQuickOpen(false) }}
                    className="w-full px-4 py-2.5 text-left hover:bg-indigo-50 flex items-center justify-between"
                  >
                    <span className="font-semibold text-slate-800">{x.tabLabel}</span>
                    <span className="text-[10px] text-slate-500">{x.modLabel}</span>
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div role="status" className="no-print fixed bottom-14 sm:bottom-5 right-3 sm:right-5 left-3 sm:left-auto z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-xs font-medium text-white shadow-xl pointer-events-none">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" /><span>{toast}</span>
        </div>
      )}
    </div>
  )
}
