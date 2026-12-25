import React from 'react'
import {
  LayoutDashboard, ShieldCheck, TrendingUp, FileSpreadsheet, IndianRupee,
  BookOpen, Smartphone, Users, Rocket, PanelLeftClose, PanelLeftOpen,
  ChevronRight, X,
  BarChart3, Landmark, Calculator, Megaphone, ClipboardCheck, ListChecks,
  GraduationCap, Receipt, FileText, Settings2, CheckSquare, CalendarDays,
  ArrowLeftRight, UserCheck, Target, Home, Bus, Kanban, Table2, Archive,
  UploadCloud, Wallet, DoorOpen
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
    defaultTab: 'attendance',
    children: [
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
]

export const ROLE_MODULES = {
  trustee: ['trustee', 'principal', 'kpis', 'reports', 'finance', 'crm', 'ops'],
  principal: ['principal', 'kpis', 'reports', 'teacher', 'crm', 'ops'],
  accountant: ['finance', 'reports', 'ops'],
  counsellor: ['crm'],
  teacher: ['teacher'],
  parent: ['parent'],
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
  onToggleShowAll,
  onToggleCollapse,
  onCloseMobile,
  onSelect,
  onOpenRoadmap,
}) {
  const allowedIds = crmOnlyMode
    ? ['crm']
    : showAllModules
      ? NAV_TREE.map((n) => n.id)
      : (ROLE_MODULES[personaId] || NAV_TREE.map((n) => n.id))

  const visible = NAV_TREE.filter((n) => allowedIds.includes(n.id))
  const singleRoleMenu = visible.length === 1 && !collapsed

  const content = (isMobile = false) => {
    const narrow = collapsed && !isMobile
    return (
      <div className="flex flex-col h-full">
        {/* Collapse Toggle Row */}
        <div className={`flex items-center border-b border-slate-100 px-2.5 py-2 ${narrow ? 'justify-center' : 'justify-between'}`}>
          {!narrow && (
            <div className="px-1.5 min-w-0">
              <span className="block text-[10px] font-bold uppercase tracking-widest text-slate-400">
                {singleRoleMenu ? visible[0].label : 'Workspace Menu'}
              </span>
              {!crmOnlyMode && (
                <span className="block text-[10px] font-semibold text-indigo-700 capitalize truncate">
                  {personaId} view {showAllModules ? '(All)' : '· RBAC'}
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

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto px-2 py-2.5 space-y-1">
          {singleRoleMenu ? (
            // Single-module roles (Teacher, Parent, Counsellor): show every sub-item directly at top level!
            <div className="space-y-1">
              {visible[0].children.map((sub) => {
                const SubIcon = sub.icon
                const currentTab = activeTab || visible[0].defaultTab
                const subActive = currentTab === sub.id
                return (
                  <button
                    key={sub.id}
                    onClick={() => {
                      onSelect(visible[0].id, sub.id)
                      if (isMobile) onCloseMobile()
                    }}
                    className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs transition text-left ${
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
              const isActive = activeModule === item.id
              const currentTab = activeTab || item.defaultTab
              return (
                <div key={item.id} className="space-y-0.5">
                  <button
                    onClick={() => {
                      onSelect(item.id, item.defaultTab)
                      if (isMobile) onCloseMobile()
                    }}
                    title={narrow ? item.label : undefined}
                    className={`w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition ${
                      narrow ? 'justify-center' : 'justify-between'
                    } ${
                      isActive
                        ? 'bg-indigo-50 text-indigo-900 border border-indigo-100'
                        : 'text-slate-700 hover:bg-slate-50 border border-transparent'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-indigo-700' : 'text-slate-400'}`} />
                      {!narrow && <span className="truncate">{item.label}</span>}
                    </span>
                    {!narrow && item.children?.length > 0 && (
                      <ChevronRight className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform ${isActive ? 'rotate-90 text-indigo-600' : ''}`} />
                    )}
                  </button>

                  {/* Nested Sub-Items (Expanded only for active module) */}
                  {!narrow && isActive && item.children?.length > 0 && (
                    <div className="ml-4 pl-2.5 border-l border-indigo-200/80 space-y-0.5 py-0.5">
                      {item.children.map((sub) => {
                        const SubIcon = sub.icon
                        const subActive = currentTab === sub.id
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
                            <SubIcon className={`h-3.5 w-3.5 shrink-0 ${subActive ? 'text-indigo-100' : 'text-slate-400'}`} />
                            <span className="truncate">{sub.label}</span>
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
            <button onClick={onOpenRoadmap} title="QuantumLeap v6.4 · Roadmap" className="mx-auto block font-bold text-indigo-700">v6.4</button>
          ) : (
            <>
              {!crmOnlyMode && onToggleShowAll && (
                <button
                  onClick={onToggleShowAll}
                  className="w-full rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 text-center"
                >
                  {showAllModules ? 'Apply Role RBAC' : 'Demo: Show All Modules'}
                </button>
              )}
              <p className="font-semibold text-slate-600">QuantumLeap v6.4 · OS</p>
              <button onClick={onOpenRoadmap} className="font-semibold text-indigo-700 hover:underline text-left">
                Phase 2–3 Roadmap →
              </button>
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
        className={`no-print hidden md:flex flex-col shrink-0 border-r border-slate-200 bg-white transition-all duration-200 sticky top-[57px] h-[calc(100vh-57px-34px)] ${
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
