import React, { useState, useEffect, useRef } from 'react'
import { Search, IndianRupee, Users, BookOpen, ShieldCheck, Rocket, LayoutDashboard, X, ArrowRight } from 'lucide-react'
import { formatINR, phoneDigits10 } from '../data/mockData'
import { ROLE_MODULES } from './SidebarNav'

export default function CommandPalette({ open, onClose, role = 'trustee', students = [], leads = [], onNavigate, onSelectStudent, onOpenStudent360, onSelectLead }) {
  const [query, setQuery] = useState('')
  const inputRef = useRef(null)

  useEffect(() => {
    if (open) {
      setQuery('')
      setTimeout(() => inputRef.current?.focus(), 20)
    }
  }, [open])

  if (!open || role === 'parent') return null

  const allowed = ROLE_MODULES[role] || ROLE_MODULES.trustee
  const canFinance = allowed.includes('finance')
  const q = query.trim().toLowerCase()
  const qDigits = phoneDigits10(q)

  const actions = [
    { id: 'act-f8', mod: 'finance', label: 'Collect Fee (F8)', hint: 'Keyboard counter', icon: IndianRupee, run: () => onNavigate('finance', 'counter') },
    { id: 'act-f9', mod: 'finance', label: 'Open Daybook (F9)', hint: 'Daily totals', icon: IndianRupee, run: () => onNavigate('finance', 'daybook') },
    { id: 'act-tally', mod: 'finance', label: 'Sync to Tally Prime XML', hint: 'Variance check', icon: ShieldCheck, run: () => onNavigate('finance', 'tally') },
    { id: 'act-att', mod: 'teacher', label: 'Take 10-Sec Attendance', hint: 'Grade 7A', icon: BookOpen, run: () => onNavigate('teacher', 'attendance') },
    { id: 'act-mykpi', mod: 'teacher', label: 'Teacher: My KPIs & Trend', hint: 'Self-coaching', icon: Users, run: () => onNavigate('teacher', 'my-kpi') },
    { id: 'act-clskpi', mod: 'teacher', label: 'Teacher: My Classes KPIs', hint: 'All taught classes', icon: Users, run: () => onNavigate('teacher', 'class-kpi') },
    { id: 'act-trustee', mod: 'trustee', label: 'Trustee Command Center', hint: 'Aging & digest', icon: LayoutDashboard, run: () => onNavigate('trustee', 'overview') },
    { id: 'act-reports', mod: 'reports', label: 'Reports & Marksheets', hint: 'Bulk register & CSV', icon: BookOpen, run: () => onNavigate('reports', 'marksheets') },
    { id: 'act-kpis', mod: 'kpis', label: 'Student & Teacher KPIs', hint: 'Short/Med/Long term', icon: Users, run: () => onNavigate('kpis', 'students') },
    { id: 'act-crm', mod: 'crm', label: 'Admissions & Growth CRM', hint: 'Enquiry funnel', icon: Users, run: () => onNavigate('crm', 'kanban') },
    { id: 'act-mig', mod: 'ops', label: '48-Hr AI Migration Studio', hint: 'Entab / Fedena', icon: Rocket, run: () => onNavigate('ops', 'migration') },
  ].filter((a) => allowed.includes(a.mod) && (!q || a.label.toLowerCase().includes(q) || a.hint.toLowerCase().includes(q)))

  const matchedStudents = role === 'parent' || role === 'counsellor'
    ? []
    : students
        .filter((s) => {
          if (role === 'teacher' && !['7A', '3B'].includes(`${s.grade}${s.sec}`)) return false
          const matchText = !q || s.name.toLowerCase().includes(q) || s.id.toLowerCase().includes(q)
          const matchPhone = role !== 'teacher' && qDigits.length >= 4 && phoneDigits10(s.phone).includes(qDigits)
          return matchText || matchPhone
        })
        .slice(0, 5)

  const matchedLeads = allowed.includes('crm')
    ? leads
        .filter((l) => !q || l.childName.toLowerCase().includes(q) || l.parent.toLowerCase().includes(q) || l.id.toLowerCase().includes(q) || (qDigits.length >= 4 && phoneDigits10(l.phone).includes(qDigits)))
        .slice(0, 5)
    : []

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/40 pt-[12vh] px-4 backdrop-blur-[1px]" onClick={onClose}>
      <div className="w-full max-w-xl rounded-xl border border-slate-200 bg-white shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search student, enquiry, phone or jump to action..."
            className="w-full text-sm outline-none placeholder:text-slate-400"
          />
          <button onClick={onClose} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2 space-y-3">
          <div>
            <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Quick Actions</div>
            {actions.map((a) => {
              const Icon = a.icon
              return (
                <button
                  key={a.id}
                  onClick={() => { a.run(); onClose() }}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm hover:bg-indigo-50 hover:text-indigo-900 transition"
                >
                  <span className="flex items-center gap-2.5 font-medium">
                    <Icon className="h-4 w-4 text-indigo-600" />
                    {a.label}
                  </span>
                  <span className="text-xs text-slate-400">{a.hint}</span>
                </button>
              )
            })}
          </div>

          {matchedStudents.length > 0 && (
            <div>
              <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Students ({canFinance ? 'Collect Fee' : 'Open Academic Profile'})
              </div>
              {matchedStudents.map((s) => (
                <button
                  key={s.id}
                  onClick={() => {
                    if (canFinance) onSelectStudent(s.id)
                    else if (onOpenStudent360) onOpenStudent360(s)
                    onClose()
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm hover:bg-slate-50 transition"
                >
                  <div>
                    <span className="font-medium text-slate-900">{s.name}</span>
                    <span className="ml-2 text-xs text-slate-500">{s.id} · {s.grade}{s.sec}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {canFinance && (
                      <span className={`tabular-nums text-xs font-semibold ${s.pending > 0 ? 'text-rose-700' : 'text-emerald-700'}`}>
                        {s.rte ? 'RTE Quota' : s.pending > 0 ? `Due ${formatINR(s.pending)}` : 'Paid'}
                      </span>
                    )}
                    <ArrowRight className="h-3.5 w-3.5 text-slate-300" />
                  </div>
                </button>
              ))}
            </div>
          )}

          {matchedLeads.length > 0 && (
            <div>
              <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Admissions Enquiries</div>
              {matchedLeads.map((l) => (
                <button
                  key={l.id}
                  onClick={() => {
                    if (onSelectLead) onSelectLead(l.id)
                    else onNavigate('crm', 'kanban')
                    onClose()
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm hover:bg-slate-50 transition"
                >
                  <div>
                    <span className="font-medium text-slate-900">{l.childName}</span>
                    <span className="ml-2 text-xs text-slate-500">{l.id} · {l.grade} · {l.parent}</span>
                  </div>
                  <span className="rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">{l.stage}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-4 py-2 text-[11px] text-slate-500">
          <span>{canFinance ? <><kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono">F8</kbd> Fee · <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono">F9</kbd> Daybook · </> : null}<kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono">Esc</kbd> Close</span>
          <span>QuantumLeap OS</span>
        </div>
      </div>
    </div>
  )
}
