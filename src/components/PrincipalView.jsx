import React from 'react'
import { AlertTriangle, Clock, CheckCircle2, Users, BookOpen, Bus, ShieldCheck, ArrowRight } from 'lucide-react'
import { formatINR } from '../data/mockData'

export default function PrincipalView({ state, onNavigate, onApproveWaiver, onApproveLeave }) {
  const pendingWaivers = state.waivers.filter((w) => w.status === 'pending')
  const pendingLeaves = state.leaves.filter((l) => l.status === 'pending')
  const openSubs = state.substitutions.filter((s) => !s.assignedTo)
  const overdueLeads = state.leads.filter((l) => l.slaOverdue && l.stage !== 'Lost' && l.stage !== 'Enrolled')
  const safetyAlerts = state.routes.filter((r) => r.safetyAlert)

  const activeStudents = state.students.filter((s) => s.active !== false)
  const presentToday = activeStudents.filter((s) => s.status !== 'A').length
  const liveAttPct = activeStudents.length ? ((presentToday / activeStudents.length) * 100).toFixed(1) : '93.4'
  const classCodes = [...new Set(activeStudents.map((s) => `${s.grade}${s.sec}`))]
  const classStats = classCodes.map((cls) => {
    const kids = activeStudents.filter((s) => `${s.grade}${s.sec}` === cls)
    const absent = kids.filter((s) => s.status === 'A').length
    const avg30 = kids.reduce((a, s) => a + (s.attendancePct || 93), 0) / Math.max(1, kids.length)
    const pct = absent > 0 ? Number((((kids.length - absent) / kids.length) * 100).toFixed(1)) : Number(avg30.toFixed(1))
    return { cls, pct, teacher: cls === '7A' ? 'Mrs. Sunita Verma' : cls === '3B' ? 'Ms. Kavita Rao' : 'Class Teacher', absent }
  }).sort((a, b) => a.pct - b.pct)
  const below90 = classStats.filter((c) => c.pct < 90).length

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Principal Campus Pulse</h1>
        <p className="text-xs text-slate-500">Zero-chaos daily cockpit — school-wide exceptions, substitutions, SLAs & NEP readiness</p>
      </div>

      {/* Action-First KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-xl border border-slate-200 border-l-4 border-l-indigo-600 bg-white p-4">
          <p className="text-[11px] font-medium text-slate-500">Sandbox Attendance Today</p>
          <p className="text-2xl font-bold tabular-nums mt-1">{liveAttPct}%</p>
          <p className="text-[11px] text-slate-500">{below90 > 0 ? `${below90} class${below90 === 1 ? '' : 'es'} below 90%` : `${presentToday}/${activeStudents.length} present/leave`}</p>
        </div>
        <button onClick={() => onNavigate('teacher', 'subs')} className="text-left rounded-xl border border-slate-200 border-l-4 border-l-amber-500 bg-white p-4 hover:border-amber-400 transition">
          <p className="text-[11px] font-medium text-slate-500">Open Substitutions</p>
          <p className="text-2xl font-bold tabular-nums mt-1 text-amber-700">{openSubs.length}</p>
          <p className="text-[11px] text-amber-700 font-semibold">Assign now →</p>
        </button>
        <button onClick={() => onNavigate('crm')} className="text-left rounded-xl border border-slate-200 border-l-4 border-l-rose-600 bg-white p-4 hover:border-rose-400 transition">
          <p className="text-[11px] font-medium text-slate-500">Overdue CRM SLAs</p>
          <p className="text-2xl font-bold tabular-nums mt-1 text-rose-700">{overdueLeads.length}</p>
          <p className="text-[11px] text-rose-700 font-semibold">Escalate counsellors →</p>
        </button>
        <button onClick={() => onNavigate('ops', 'transport')} className="text-left rounded-xl border border-slate-200 border-l-4 border-l-emerald-600 bg-white p-4 hover:border-emerald-400 transition">
          <p className="text-[11px] font-medium text-slate-500">Bus Safety Status</p>
          <p className="text-2xl font-bold tabular-nums mt-1">{safetyAlerts.length > 0 ? `${safetyAlerts.length} Alert` : 'All Clear'}</p>
          <p className="text-[11px] text-slate-500">{state.routes.length} active routes</p>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Needs Your Decision Today */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-4 space-y-3">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-amber-600" /> Needs Your Decision Today</h2>

          {pendingWaivers.map((w) => (
            <div key={w.id} className="flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50/50 p-3 text-xs">
              <div><strong className="text-slate-900">Waiver: {w.studentName} ({formatINR(w.amount)})</strong><p className="text-[11px] text-slate-600">{w.reason}</p></div>
              <button onClick={() => onApproveWaiver(w.id)} className="shrink-0 rounded-md bg-emerald-600 px-3 py-1.5 font-semibold text-white">Approve</button>
            </div>
          ))}

          {pendingLeaves.map((lv) => (
            <div key={lv.id} className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
              <div><strong>Leave: {lv.studentName} ({lv.dates})</strong><p className="text-[11px] text-slate-600">{lv.reason}</p></div>
              <button onClick={() => onApproveLeave(lv.id)} className="shrink-0 rounded-md bg-indigo-700 px-3 py-1.5 font-semibold text-white">Approve</button>
            </div>
          ))}

          {openSubs.map((s) => (
            <div key={s.id} className="flex items-center justify-between gap-2 rounded-lg border border-rose-200 bg-rose-50/40 p-3 text-xs">
              <div><strong className="text-rose-900">Uncovered Period: {s.absentTeacher} ({s.period}, {s.grade})</strong><p className="text-[11px] text-rose-700">{s.subject} needs substitute</p></div>
              <button onClick={() => onNavigate('teacher', 'subs')} className="shrink-0 rounded-md bg-indigo-700 px-3 py-1.5 font-semibold text-white">Auto-Assign</button>
            </div>
          ))}

          {pendingWaivers.length === 0 && pendingLeaves.length === 0 && openSubs.length === 0 && (
            <div className="rounded-lg border border-dashed border-emerald-200 bg-emerald-50/40 p-6 text-center text-xs text-emerald-800">
              <CheckCircle2 className="h-6 w-6 mx-auto mb-1 text-emerald-600" />
              All morning campus decisions cleared!
            </div>
          )}
        </div>

        {/* Lowest Attendance Watchlist */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-4 space-y-3">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2"><Clock className="h-4 w-4 text-indigo-600" /> Lowest Attendance Watchlist</h2>
          <div className="space-y-2.5">
            {classStats.map((c) => (
              <div key={c.cls} className="flex items-center justify-between rounded-lg border border-slate-200 p-3 text-xs">
                <div><strong className="text-slate-900">Grade {c.cls}</strong><p className="text-[11px] text-slate-500">{c.teacher} · {c.absent} absent today</p></div>
                <span className={`tabular-nums font-bold px-2 py-0.5 rounded-full border ${c.pct < 85 ? 'bg-rose-50 text-rose-700 border-rose-200' : c.pct < 90 ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}>{c.pct}%</span>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs">
            <button onClick={() => onNavigate('reports')} className="flex items-center justify-between rounded-lg border border-slate-200 p-2.5 font-semibold hover:bg-slate-50"><span className="flex items-center gap-1.5"><BookOpen className="h-3.5 w-3.5 text-indigo-600" /> Marksheets</span><ArrowRight className="h-3 w-3" /></button>
            <button onClick={() => onNavigate('kpis')} className="flex items-center justify-between rounded-lg border border-slate-200 p-2.5 font-semibold hover:bg-slate-50"><span className="flex items-center gap-1.5"><Users className="h-3.5 w-3.5 text-emerald-600" /> Student/Teacher KPIs</span><ArrowRight className="h-3 w-3" /></button>
            <button onClick={() => onNavigate('ops', 'udise')} className="flex items-center justify-between rounded-lg border border-slate-200 p-2.5 font-semibold hover:bg-slate-50"><span className="flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-indigo-600" /> UDISE+</span><ArrowRight className="h-3 w-3" /></button>
            <button onClick={() => onNavigate('ops', 'transport')} className="flex items-center justify-between rounded-lg border border-slate-200 p-2.5 font-semibold hover:bg-slate-50"><span className="flex items-center gap-1.5"><Bus className="h-3.5 w-3.5 text-amber-600" /> Fleet Safety</span><ArrowRight className="h-3 w-3" /></button>
          </div>
        </div>
      </div>
    </div>
  )
}
