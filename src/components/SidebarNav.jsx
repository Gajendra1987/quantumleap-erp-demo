import React, { useState, useEffect } from 'react'
import {
  LayoutDashboard, ShieldCheck, TrendingUp, FileSpreadsheet, IndianRupee,
  BookOpen, Smartphone, Users, Rocket, PanelLeftClose, PanelLeftOpen,
  ChevronDown, X,
  BarChart3, Landmark, Calculator, Megaphone, ClipboardCheck, ListChecks,
  GraduationCap, Receipt, FileText, Settings2, CheckSquare, CalendarDays,
  ArrowLeftRight, UserCheck, Target, Home, Bus, Kanban, Table2, Archive,
  UploadCloud, Wallet, DoorOpen, Building2, Layers, Tags, ShoppingBag, Award, UserCog, Lock
} from 'lucide-react'

export const NAV_TREE = [
  {
    id: 'trustee',
    label: 'Command Center',
    icon: LayoutDashboard,
    defaultTab: 'overview',
    children: [
      { id: 'overview', label: 'Executive Overview', icon: BarChart3 },
      { id: 'governance', label: 'Board Governance', icon: Landmark },
      { id: 'roi', label: 'ROI & SaaS Plans', icon: Calculator },
    ],
  },
  {
    id: 'principal',
    label: 'Principal Pulse',
    icon: ShieldCheck,
    defaultTab: 'pulse',
    children: [
      { id: 'pulse', label: 'Daily Cockpit', icon: ShieldCheck },
      { id: 'broadcast', label: 'School Circulars', icon: Megaphone },
      { id: 'observations', label: 'Walkthrough Notes', icon: ClipboardCheck },
      { id: 'actions', label: 'Actions & Calendar', icon: ListChecks },
    ],
  },
  {
    id: 'kpis',
    label: 'KPI Hub',
    icon: TrendingUp,
    defaultTab: 'students',
    children: [
      { id: 'students', label: 'Student KPIs', icon: GraduationCap },
      { id: 'teachers', label: 'Teacher KPIs', icon: Users },
    ],
  },
  {
    id: 'reports',
    label: 'Reports & Marksheets',
    icon: FileSpreadsheet,
    defaultTab: 'marksheets',
    children: [
      { id: 'marksheets', label: 'Marksheet Register', icon: FileText },
      { id: 'library', label: 'Report Library (8)', icon: FileSpreadsheet },
    ],
  },
  {
    id: 'finance',
    label: 'Fees & Tally',
    icon: IndianRupee,
    defaultTab: 'counter',
    children: [
      { id: 'counter', label: 'Fee Counter (F8)', icon: IndianRupee },
      { id: 'students', label: 'Student Master', icon: Users },
      { id: 'dues', label: 'Dues & RTE Claims', icon: Landmark },
      { id: 'daybook', label: 'Daybook (F9)', icon: Receipt },
      { id: 'tally', label: 'Tally XML', icon: FileSpreadsheet },
      { id: 'config', label: 'Fee Rules', icon: Settings2 },
    ],
  },
  {
    id: 'teacher',
    label: 'Academics',
    icon: BookOpen,
    defaultTab: 'my-day',
    children: [
      { id: 'my-day', label: 'My Day', icon: LayoutDashboard },
      { id: 'my-schedule', label: 'My Teaching Schedule', icon: CalendarDays },
      { id: 'attendance', label: '10-Sec Attendance', icon: CheckSquare },
      { id: 'diary', label: 'Diary & Leaves', icon: BookOpen },
      { id: 'marks', label: 'Marks & NEP HPC', icon: FileText },
      { id: 'timetable', label: 'Timetable', icon: CalendarDays },
      { id: 'subs', label: 'Auto-Substitution', icon: ArrowLeftRight },
      { id: 'my-kpi', label: 'My KPIs', icon: Target },
      { id: 'class-kpi', label: 'My Classes KPIs', icon: UserCheck },
    ],
  },
  {
    id: 'parent',
    label: 'Parent App',
    icon: Smartphone,
    defaultTab: 'home',
    children: [
      { id: 'home', label: 'Home & Fees', icon: Home },
      { id: 'diary', label: 'Diary & Leave', icon: BookOpen },
      { id: 'reports', label: 'Marks & Bus GPS', icon: Bus },
    ],
  },
  {
    id: 'crm',
    label: 'Admissions CRM',
    icon: Users,
    defaultTab: 'kanban',
    children: [
      { id: 'kanban', label: 'Pipeline Board', icon: Kanban },
      { id: 'table', label: 'Leads Table', icon: Table2 },
      { id: 'lost', label: 'Lost Archive', icon: Archive },
    ],
  },
  {
    id: 'ops',
    label: 'Onboarding & Ops',
    icon: Rocket,
    defaultTab: 'migration',
    children: [
      { id: 'migration', label: '48-Hr Migration', icon: UploadCloud },
      { id: 'transport', label: 'Fleet Safety', icon: Bus },
      { id: 'payroll', label: 'Payroll', icon: Wallet },
      { id: 'gate', label: 'Gate Pass', icon: DoorOpen },
      { id: 'udise', label: 'UDISE+', icon: ShieldCheck },
    ],
  },
  {
    id: 'setup',
    label: 'School Setup (Masters)',
    icon: Settings2,
    defaultTab: 'campuses',
    children: [
      { id: 'campuses', label: 'Campuses & Banks', icon: Building2 },
      { id: 'classes', label: 'Classes & Subjects', icon: Layers },
      { id: 'fees', label: 'Fee Heads & Zones', icon: Tags },
      { id: 'transport', label: 'Bus Routes & Fleet', icon: Bus },
      { id: 'staff', label: 'Staff & HR Master', icon: Users },
      { id: 'store', label: 'Store SKUs & HSN', icon: ShoppingBag },
      { id: 'exams', label: 'Exam Terms & Scales', icon: Award },
      { id: 'rbac', label: 'Users & Permissions', icon: UserCog },
    ],
  },
]

export const ROLE_MODULES = {
  trustee: ['trustee', 'principal', 'kpis', 'reports', 'finance', 'crm', 'ops', 'setup'],
  principal: ['principal', 'kpis', 'reports', 'teacher', 'crm', 'ops', 'setup'],
  vice_principal: ['principal', 'kpis', 'reports', 'teacher', 'ops', 'setup'],
  school_admin: ['ops', 'reports', 'setup'],
  exam_coordinator: ['reports', 'teacher', 'setup'],
  hr_admin: ['setup', 'ops'],
  accountant: ['finance', 'reports', 'ops', 'setup'],
  fee_clerk: ['finance'],
  counsellor: ['crm'],
  admissions_officer: ['crm'],
  teacher: ['teacher'],
  librarian: [],
  transport_manager: ['ops', 'setup'],
  gate_security: ['ops'],
  hostel_warden: [],
  parent: ['parent'],
}

// Granular Need-to-Know Tab Isolation (SoD)
export const ROLE_SETUP_TABS = {
  trustee: ['campuses', 'classes', 'fees', 'transport', 'staff', 'store', 'exams', 'rbac'],
  principal: ['classes', 'exams', 'transport', 'staff'],
  accountant: ['fees', 'store', 'campuses', 'staff'],
}

export const ROLE_SETUP_WRITABLE = {
  trustee: ['campuses', 'classes', 'fees', 'transport', 'staff', 'store', 'exams', 'rbac'],
  principal: ['classes', 'exams'],
  accountant: ['fees', 'store'],
}

export const ROLE_OPS_TABS = {
  trustee: ['migration', 'transport', 'payroll', 'gate', 'udise'],
  principal: ['migration', 'transport', 'udise'],
  accountant: ['payroll', 'migration'],
}

export const ROLE_REPORTS_TABS = {
  trustee: ['marksheets', 'library'],
  principal: ['marksheets', 'library'],
  accountant: ['library'],
}

export function getAllowedTabs(personaId, moduleId, children = [], showAll = false) {
  if (showAll) return children
  if (moduleId === 'setup' && ROLE_SETUP_TABS[personaId]) return children.filter((c) => ROLE_SETUP_TABS[personaId].includes(c.id))
  if (moduleId === 'ops' && ROLE_OPS_TABS[personaId]) return children.filter((c) => ROLE_OPS_TABS[personaId].includes(c.id))
  if (moduleId === 'reports' && ROLE_REPORTS_TABS[personaId]) return children.filter((c) => ROLE_REPORTS_TABS[personaId].includes(c.id))
  return children
}

export function getModuleMeta(moduleId, tabId) {
  const mod = NAV_TREE.find((n) => n.id === moduleId) || NAV_TREE[0]
  const child = mod.children?.find((c) => c.id === tabId) || mod.children?.[0]
  return { module: mod, tab: child }
}

export default function SidebarNav({
  personaId = 'trustee',
  activeModule,
  activeTab,
  collapsed,
  mobileOpen,
  crmOnlyMode,
  showAllModules = false,
  isLiveMode = false,
  navTreeOverride = null,
  onToggleShowAll,
  onToggleCollapse,
  onCloseMobile,
  onSelect,
  onOpenRoadmap,
  onOpenLogin,
}) {
  // Every module group starts EXPANDED so personas immediately see ALL available options on the left!
  const [closedGroups, setClosedGroups] = useState({})

  // Whenever the active module changes, ensure its group is open
  useEffect(() => {
    setClosedGroups((prev) => (prev[activeModule] ? { ...prev, [activeModule]: false } : prev))
  }, [activeModule])

  const tree = navTreeOverride || NAV_TREE
  const allowedIds = navTreeOverride
    ? navTreeOverride.map((n) => n.id)
    : crmOnlyMode
      ? ['crm']
      : showAllModules
        ? tree.map((n) => n.id)
        : (ROLE_MODULES[personaId] || [])

  const visible = tree
    .filter((n) => allowedIds.includes(n.id))
    .map((n) => ({ ...n, children: navTreeOverride ? n.children : getAllowedTabs(personaId, n.id, n.children, showAllModules) }))
    .filter((n) => n.children.length > 0)
  const singleRoleMenu = visible.length === 1 && !collapsed

  const toggleGroup = (id) => {
    setClosedGroups((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const content = (isMobile = false) => {
    const narrow = collapsed && !isMobile
    return (
      <div className="flex flex-col h-full">
        {/* Collapse Toggle Row */}
        <div className={`flex items-center border-b border-slate-100 px-2.5 py-2 ${narrow ? 'justify-center' : 'justify-between'}`}>
          {!narrow && (
            <div className="px-1.5 min-w-0">
              <span className="block text-[10px] font-bold uppercase tracking-widest text-slate-400">
                {singleRoleMenu ? visible[0].label : 'All Features Menu'}
              </span>
              {!crmOnlyMode && (
                <span className="block text-[10px] font-semibold text-indigo-700 capitalize truncate">
                  {personaId.replace('_', ' ')} view {showAllModules ? '(All)' : '· Scoped'}
                </span>
              )}
            </div>
          )}
          {isMobile ? (
            <button
              aria-label="Close navigation"
              onClick={onCloseMobile}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <button
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              onClick={onToggleCollapse}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition"
            >
              {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </button>
          )}
        </div>

        {/* Navigation Groups — ALL options visible by default */}
        <nav className="flex-1 overflow-y-auto px-2 py-2.5 space-y-2">
          {singleRoleMenu ? (
            <div className="space-y-1">
              {visible[0].children.map((sub) => {
                const SubIcon = sub.icon
                const currentTab = activeTab || visible[0].defaultTab
                const subActive = activeModule === visible[0].id && currentTab === sub.id
                return (
                  <button
                    key={sub.id}
                    onClick={() => {
                      onSelect(visible[0].id, sub.id)
                      if (isMobile) onCloseMobile()
                    }}
                    className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs transition text-left ${
                      subActive
                        ? 'bg-indigo-700 text-white font-semibold shadow-xs'
                        : 'text-slate-700 hover:bg-slate-100 font-medium'
                    }`}
                  >
                    <SubIcon className={`h-4 w-4 shrink-0 ${subActive ? 'text-indigo-100' : 'text-slate-400'}`} />
                    <span className="truncate">{sub.label}</span>
                  </button>
                )
              })}
            </div>
          ) : (
            visible.map((item) => {
              const Icon = item.icon
              const isActiveModule = activeModule === item.id
              const isOpen = !closedGroups[item.id]
              const currentTab = activeTab || item.defaultTab

              if (narrow) {
                return (
                  <button
                    key={item.id}
                    onClick={() => onSelect(item.id, item.defaultTab)}
                    title={item.label}
                    className={`w-full flex items-center justify-center rounded-lg p-2 transition ${
                      isActiveModule ? 'bg-indigo-700 text-white shadow-xs' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </button>
                )
              }

              return (
                <div key={item.id} className="space-y-0.5">
                  {/* Group Header (clickable to fold/unfold, defaults OPEN) */}
                  <button
                    onClick={() => toggleGroup(item.id)}
                    className="w-full flex items-center justify-between gap-2 rounded-md px-2 py-1 text-[10.5px] font-bold uppercase tracking-wider text-slate-500 hover:bg-slate-50 hover:text-slate-800 transition"
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      <Icon className={`h-3.5 w-3.5 shrink-0 ${isActiveModule ? 'text-indigo-700' : 'text-slate-400'}`} />
                      <span className={`truncate ${isActiveModule ? 'text-indigo-900' : ''}`}>{item.label}</span>
                    </span>
                    <ChevronDown className={`h-3 w-3 shrink-0 text-slate-400 transition-transform ${isOpen ? '' : '-rotate-90'}`} />
                  </button>

                  {/* Always-Visible Child Option Buttons */}
                  {isOpen && (
                    <div className="ml-2.5 pl-2 border-l border-slate-200 space-y-0.5">
                      {item.children.map((sub) => {
                        const SubIcon = sub.icon
                        const subActive = isActiveModule && currentTab === sub.id
                        return (
                          <button
                            key={sub.id}
                            onClick={() => {
                              onSelect(item.id, sub.id)
                              if (isMobile) onCloseMobile()
                            }}
                            className={`w-full flex items-center gap-2 rounded-md px-2.5 py-1.5 text-[11.5px] transition text-left ${
                              subActive
                                ? 'bg-indigo-700 text-white font-semibold shadow-2xs'
                                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-medium'
                            }`}
                          >
                            <SubIcon className={`h-3.5 w-3.5 shrink-0 ${subActive ? 'text-indigo-100' : sub.locked ? 'text-slate-300' : 'text-slate-400'}`} />
                            <span className={`truncate flex-1 ${sub.locked && !subActive ? 'text-slate-400' : ''}`}>{sub.label}</span>
                            {sub.locked && (
                              <span className={`shrink-0 inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-[9px] font-bold uppercase ${subActive ? 'bg-white/20 text-white' : 'bg-amber-50 text-amber-700 border border-amber-200'}`}>
                                <Lock className="h-2.5 w-2.5" />
                                {sub.requiredPlan === 'ENTERPRISE' ? 'Ent' : sub.requiredPlan === 'CRM_WEDGE' ? 'CRM' : 'Grow'}
                              </span>
                            )}
                            {!sub.locked && sub.readOnly && (
                              <span className="shrink-0 rounded px-1 py-0.5 text-[9px] font-bold uppercase bg-slate-100 text-slate-500 border border-slate-200">RO</span>
                            )}
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })
          )}
        </nav>

        {/* Footer Info */}
        <div className={`border-t border-slate-100 p-2.5 text-[10px] text-slate-400 ${narrow ? 'text-center' : 'space-y-1.5'}`}>
          {narrow ? (
            <button onClick={onOpenRoadmap} title="QuantumLeap v7.9 · Roadmap" className="mx-auto block font-bold text-indigo-700">v7.9</button>
          ) : (
            <>
              {!crmOnlyMode && !isLiveMode && onToggleShowAll && (
                <button
                  onClick={onToggleShowAll}
                  className={`w-full rounded-md border px-2 py-1 text-[10px] font-semibold text-center transition ${
                    showAllModules
                      ? 'border-amber-400 bg-amber-50 text-amber-900 hover:bg-amber-100'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {showAllModules ? '⚠ Exit Demo Override (RBAC)' : 'Demo Override: Show All'}
                </button>
              )}
              <p className="font-semibold text-slate-600">{isLiveMode ? 'QuantumLeap v7.9 · Live' : 'QuantumLeap v7.9 · Verified'}</p>
              <div className="flex items-center justify-between gap-2">
                {onOpenRoadmap ? (
                  <button onClick={onOpenRoadmap} className="font-semibold text-indigo-700 hover:underline text-left">
                    Roadmap →
                  </button>
                ) : <span />}
                {onOpenLogin && (
                  <button onClick={onOpenLogin} className="font-semibold text-slate-500 hover:text-indigo-700 hover:underline text-right">
                    Sign Out
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    )
  }

  return (
    <>
      {/* Desktop Sticky Collapsible Rail */}
      <aside
        className={`no-print hidden md:flex flex-col shrink-0 border-r border-slate-200 bg-white transition-all duration-200 sticky top-14 z-10 h-[calc(100vh-3.5rem)] overflow-hidden ${
          collapsed ? 'w-16' : 'w-60'
        }`}
      >
        {content(false)}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 md:hidden flex">
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]" onClick={onCloseMobile} />
          <aside className="relative z-10 w-68 max-w-[82vw] bg-white h-full shadow-2xl border-r border-slate-200">
            {content(true)}
          </aside>
        </div>
      )}
    </>
  )
}
