import React, { useState, useMemo } from 'react'
import {
  TrendingUp, TrendingDown, ShieldCheck, CheckCircle2, Circle, Target,
  Sparkles, Users, MessageCircle, FileText, Search, Plus, ArrowRight, Award
} from 'lucide-react'
import { STUDENT_KPI_META, TEACHER_KPI_DATA, computeStudentSubjects } from '../data/mockData'
import StudentAvatar from './StudentAvatar'

const HORIZONS = [
  { id: 'short', label: 'Short-Term', sub: '7–30 Days · Daily Habits' },
  { id: 'medium', label: 'Medium-Term', sub: 'Term / Quarter · Pacing' },
  { id: 'long', label: 'Long-Term', sub: '1–3 Years · Value-Add' },
]

function Sparkline({ values = [], color = 'var(--color-brand, #3730A3)' }) {
  if (values.length < 2) return null
  const min = Math.min(...values) - 3
  const max = Math.max(...values) + 3
  const range = Math.max(1, max - min)
  const w = 90
  const h = 26
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * w},${h - ((v - min) / range) * h}`).join(' ')
  return (
    <svg width={w} height={h} className="overflow-visible" aria-hidden="true">
      <polyline fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" points={pts} />
      {values.map((v, i) => (
        <circle key={i} cx={(i / (values.length - 1)) * w} cy={h - ((v - min) / range) * h} r="2.4" fill={color} />
      ))}
    </svg>
  )
}

function TrendChart({ values = [], labels = [], target = 90, risingIsGood = true }) {
  const allVals = [...values, target]
  const min = Math.min(...allVals) - 6
  const max = Math.max(...allVals) + 6
  const range = Math.max(1, max - min)
  const w = 420
  const h = 150
  const padX = 34
  const padY = 20
  const plotW = w - padX * 2
  const plotH = h - padY * 2
  const xAt = (i) => padX + (values.length <= 1 ? plotW / 2 : (i / (values.length - 1)) * plotW)
  const yAt = (v) => padY + plotH - ((v - min) / range) * plotH
  const targetY = yAt(target)
  const linePts = values.map((v, i) => `${xAt(i)},${yAt(v)}`).join(' ')
  const areaPts = `${xAt(0)},${padY + plotH} ${linePts} ${xAt(values.length - 1)},${padY + plotH}`
  const trendColor = !risingIsGood ? '#D97706' : 'var(--color-brand, #3730A3)'

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto" role="img" aria-label="Personal KPI trend vs target">
      <line x1={padX} y1={targetY} x2={w - padX} y2={targetY} stroke="#059669" strokeWidth="1.5" strokeDasharray="5 4" />
      <text x={w - padX} y={targetY - 5} textAnchor="end" fontSize="10" fill="#047857" fontWeight="700">Target {target}%</text>
      <polygon points={areaPts} fill="var(--color-brand-soft, #EEF2FF)" opacity="0.7" />
      <polyline fill="none" stroke={trendColor} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" points={linePts} />
      {values.map((v, i) => (
        <g key={i}>
          <circle cx={xAt(i)} cy={yAt(v)} r="4.5" fill="#fff" stroke={trendColor} strokeWidth="2.5" />
          <text x={xAt(i)} y={yAt(v) - 10} textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F172A">{v}%</text>
          <text x={xAt(i)} y={h - 4} textAnchor="middle" fontSize="10" fill="#64748B" fontWeight="600">{labels[i] || `P${i + 1}`}</text>
        </g>
      ))}
    </svg>
  )
}

function tierBadge(tier) {
  const map = {
    Thriving: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    Exemplary: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    'On Track': 'bg-indigo-50 text-indigo-800 border-indigo-200',
    Watch: 'bg-amber-50 text-amber-800 border-amber-200',
    'Coaching Needed': 'bg-amber-50 text-amber-800 border-amber-200',
    'Needs Support': 'bg-rose-50 text-rose-800 border-rose-200',
    High: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    'At Risk': 'bg-rose-50 text-rose-800 border-rose-200',
  }
  return map[tier] || 'bg-slate-100 text-slate-700 border-slate-200'
}

export default function TeacherKpiPanel({
  mode = 'self',
  role = 'teacher',
  state,
  teacherId,
  onChangeTeacher,
  selectedClass,
  onChangeClass,
  onSwitchToMyClasses,
  onOpenStudent360,
  onOpenHpc,
  onSendCheckIn,
  onToggleGoal,
  onAddCustomGoal,
}) {
  const [horizon, setHorizon] = useState('short')
  const [statusFilter, setStatusFilter] = useState('All')
  const [query, setQuery] = useState('')
  const [newGoal, setNewGoal] = useState('')

  const teacher = TEACHER_KPI_DATA.find((t) => t.id === teacherId) || TEACHER_KPI_DATA[0]
  const hData = teacher[horizon]
  const rising = hData.trend
    ? hData.trend[hData.trend.length - 1] >= hData.trend[0]
    : hData.years[hData.years.length - 1] >= hData.years[0]
  const series = horizon === 'long' ? hData.years : hData.trend
  const goalMap = state.teacherGoals || {}
  const customGoals = (state.customTeacherGoals && state.customTeacherGoals[teacher.id]) || []

  // Students scoped strictly to ALL classes taught by this teacher
  const assignedStudents = useMemo(() => {
    return state.students.filter(
      (s) => s.active !== false && teacher.assignedClasses.includes(`${s.grade}${s.sec}`)
    )
  }, [state.students, teacher.assignedClasses])

  const buildStudentMeta = (s) => STUDENT_KPI_META[s.id] || {
    short: { attStreak: 8, hwPct: 84, quizAvg: 81, trend: [78, 80, 81, 82] },
    medium: { termDelta: +1.8, competencyPct: 81, coScholastic: '4.1/5', trend: [77, 79, 80, 81] },
    long: { growthIdx: 105, years: [75, 79, 83], boardReadiness: 'On Track', retentionRisk: 'Low', portfolioItems: 7 },
    tier: 'On Track',
  }

  const classCards = teacher.assignedClasses.map((cls) => {
    const kids = assignedStudents.filter((s) => `${s.grade}${s.sec}` === cls)
    const avgPct = kids.length
      ? (kids.reduce((acc, s) => acc + computeStudentSubjects(s, state.marks[s.id], 'CBSE', 'Half-Yearly', state.subjectMarks, state.subjectsMaster).pct, 0) / kids.length).toFixed(1)
      : '0.0'
    const support = kids.filter((s) => {
      const t = buildStudentMeta(s).tier
      return t === 'Needs Support' || t === 'Watch'
    }).length
    return { cls, count: kids.length, avgPct, support, isHomeroom: teacher.homeroom === cls }
  })

  const filteredStudents = assignedStudents
    .map((s) => ({ student: s, meta: buildStudentMeta(s) }))
    .filter(({ student: s, meta }) => {
      const clsMatch = selectedClass === 'All' || `${s.grade}${s.sec}` === selectedClass
      const q = query.trim().toLowerCase()
      const qMatch = !q || s.name.toLowerCase().includes(q) || s.id.toLowerCase().includes(q)
      const stMatch = statusFilter === 'All' || (statusFilter === 'Support' ? (meta.tier === 'Needs Support' || meta.tier === 'Watch') : meta.tier === statusFilter)
      return clsMatch && qMatch && stMatch
    })

  const supportCount = assignedStudents.filter((s) => {
    const t = buildStudentMeta(s).tier
    return t === 'Needs Support' || t === 'Watch'
  }).length
  const thrivingCount = assignedStudents.filter((s) => buildStudentMeta(s).tier === 'Thriving').length
  const avgGrowth = Math.round(assignedStudents.reduce((a, s) => a + buildStudentMeta(s).long.growthIdx, 0) / Math.max(1, assignedStudents.length))

  // KPI summary tiles for Self view
  const selfCards = horizon === 'short'
    ? [
        { label: 'Attendance On-Time', value: `${teacher.short.attOnTime}%`, target: 'Target: ≥95%', ok: teacher.short.attOnTime >= 95 },
        { label: 'Marks SLA', value: `${teacher.short.marksSlaHrs} hrs`, target: 'Target: ≤24 hrs', ok: teacher.short.marksSlaHrs <= 24 },
        { label: 'HW Feedback Rate', value: `${teacher.short.hwFeedbackPct}%`, target: 'Target: ≥90%', ok: teacher.short.hwFeedbackPct >= 90 },
        { label: 'Substitution Load', value: teacher.short.subFairness, target: 'Peer avg: 4 / mo', ok: !teacher.short.subFairness.includes('High') },
      ]
    : horizon === 'medium'
      ? [
          { label: 'Syllabus Completed', value: `${teacher.medium.syllabusPct}%`, target: 'Target: ≥90%', ok: teacher.medium.syllabusPct >= 90 },
          { label: 'PTM Attendance', value: `${teacher.medium.ptmPct}%`, target: 'Target: ≥90%', ok: teacher.medium.ptmPct >= 90 },
          { label: 'Parent NPS', value: `${teacher.medium.parentNps}`, target: 'Peer median: 66', ok: teacher.medium.parentNps >= 66 },
          { label: 'Class Learning Delta', value: `${teacher.medium.classDelta > 0 ? '+' : ''}${teacher.medium.classDelta}%`, target: 'vs. prior term', ok: teacher.medium.classDelta >= 0 },
        ]
      : [
          { label: 'Student Value-Add', value: `${teacher.long.valueAddPts > 0 ? '+' : ''}${teacher.long.valueAddPts} pts`, target: 'Growth vs. baseline', ok: teacher.long.valueAddPts >= 0 },
          { label: 'NEP PD Hours', value: `${teacher.long.pdHours} / 50`, target: 'UDISE+ annual goal', ok: teacher.long.pdHours >= 40 },
          { label: 'TET Verification', value: teacher.long.tetVerified ? 'Verified ✓' : 'Pending', target: 'UDISE+ compliance', ok: teacher.long.tetVerified },
          { label: 'Retention Stability', value: teacher.long.retentionProb, target: 'School avg: 85%', ok: parseInt(teacher.long.retentionProb, 10) >= 85 },
        ]

  const pdPct = Math.min(100, Math.round((teacher.long.pdHours / 50) * 100))

  return (
    <div className="space-y-4">
      {/* Teacher Profile & Horizon Header */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="h-9 w-9 rounded-lg bg-indigo-700 text-white text-xs font-bold flex items-center justify-center shrink-0">
            {teacher.name.split(' ').filter((x) => !x.endsWith('.')).slice(0, 2).map((x) => x[0]).join('')}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {role === 'teacher' || mode === 'self' ? (
                <span className="font-bold text-sm text-slate-900">{teacher.name} ({teacher.subject})</span>
              ) : (
                <select
                  aria-label="Select teacher profile"
                  value={teacher.id}
                  onChange={(e) => onChangeTeacher(e.target.value)}
                  className="font-bold text-sm text-slate-900 bg-transparent border border-slate-200 rounded-md px-2 py-0.5 hover:bg-slate-50 cursor-pointer"
                >
                  {TEACHER_KPI_DATA.map((t) => (
                    <option key={t.id} value={t.id}>{t.name} ({t.subject})</option>
                  ))}
                </select>
              )}
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${tierBadge(teacher.tier)}`}>{teacher.tier}</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {teacher.dept} · {teacher.expYrs} yrs · Classes:{' '}
              {teacher.assignedClasses.map((c) => `${c}${teacher.homeroom === c ? ' (Class Teacher)' : ''}`).join(', ')}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs">
          {HORIZONS.map((h) => (
            <button
              key={h.id}
              onClick={() => setHorizon(h.id)}
              className={`rounded-md px-3 py-1.5 font-semibold transition ${horizon === h.id ? 'bg-indigo-700 text-white' : 'text-slate-600 hover:bg-white'}`}
              title={h.sub}
            >
              {h.label}
            </button>
          ))}
        </div>
      </div>

      {/* Private Coaching / DPDP Banner */}
      <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-[11px] text-slate-600">
        <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
        {mode === 'self' ? (
          <span><strong>Private Self-Coaching View:</strong> Built to help you spot and improve your own trend over time — never punitive public rankings.</span>
        ) : (
          <span><strong>My Classes Scope ({teacher.assignedClasses.join(', ')}):</strong> Shows every student across the classes you teach so you can intervene early.</span>
        )}
      </div>

      {mode === 'self' ? (
        <div className="space-y-4">
          {/* 4 Self KPI Tiles */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {selfCards.map((c) => (
              <div key={c.label} className={`rounded-xl border border-slate-200 border-l-4 ${c.ok ? 'border-l-emerald-600' : 'border-l-amber-500'} bg-white p-3.5`}>
                <p className="text-[11px] text-slate-500">{c.label}</p>
                <p className="text-2xl font-bold tabular-nums text-slate-900 mt-0.5">{c.value}</p>
                <p className={`text-[11px] font-medium mt-0.5 ${c.ok ? 'text-emerald-700' : 'text-amber-700'}`}>
                  {c.target} {c.ok ? '✓' : '· Focus'}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Personal Trend Chart */}
            <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    <Target className="h-4 w-4 text-indigo-700" /> My Performance Trend vs. Target
                  </h2>
                  <p className="text-[11px] text-slate-500">{HORIZONS.find((h) => h.id === horizon)?.sub} · Composite index</p>
                </div>
                <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold border ${rising ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200'}`}>
                  {rising ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
                  {rising ? 'Improving' : 'Needs Focus'}
                </span>
              </div>

              <TrendChart values={series} labels={hData.labels} target={hData.target} risingIsGood={rising} />

              {/* NEP PD Hours Bar */}
              <div className="rounded-lg border border-slate-100 bg-slate-50 p-3 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800 flex items-center gap-1.5"><Award className="h-3.5 w-3.5 text-indigo-700" /> Annual NEP 2020 PD Progress</span>
                  <span className="font-bold tabular-nums text-indigo-800">{teacher.long.pdHours} / 50 hrs ({pdPct}%)</span>
                </div>
                <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                  <div className="h-full rounded-full bg-indigo-700 transition-all" style={{ width: `${pdPct}%` }} />
                </div>
                <p className="text-[10px] text-slate-500">Top quartile peers average 42+ hrs by December · DIKSHA & in-house workshops auto-sync.</p>
              </div>
            </div>

            {/* Perfect My Trend Checklist & Custom Goal */}
            <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-4 space-y-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-indigo-700" /> Perfect My Trend Playbook
                </h2>
                <p className="text-[11px] text-slate-500">Concrete habits & personal goals to lift your curve</p>
              </div>

              <div className="space-y-2">
                {teacher.tips.map((tip) => {
                  const done = !!goalMap[tip.id]
                  return (
                    <button
                      key={tip.id}
                      onClick={() => onToggleGoal(tip.id, tip.title, teacher.name)}
                      className={`w-full text-left rounded-lg border p-3 transition flex items-start gap-2.5 ${done ? 'border-emerald-200 bg-emerald-50/70' : 'border-slate-200 hover:bg-slate-50'}`}
                    >
                      {done ? <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" /> : <Circle className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className={`text-xs font-bold ${done ? 'line-through text-emerald-900' : 'text-slate-900'}`}>{tip.title}</p>
                          <span className="shrink-0 rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-800">{tip.impact}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">{tip.detail}</p>
                      </div>
                    </button>
                  )
                })}

                {customGoals.map((g) => {
                  const done = !!goalMap[g.id]
                  return (
                    <button
                      key={g.id}
                      onClick={() => onToggleGoal(g.id, g.title, teacher.name)}
                      className={`w-full text-left rounded-lg border p-2.5 transition flex items-center gap-2 ${done ? 'border-emerald-200 bg-emerald-50/70' : 'border-slate-200 hover:bg-slate-50'}`}
                    >
                      {done ? <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" /> : <Circle className="h-4 w-4 text-slate-400 shrink-0" />}
                      <span className={`text-xs font-semibold ${done ? 'line-through text-emerald-900' : 'text-slate-800'}`}>{g.title}</span>
                      <span className="ml-auto text-[10px] text-slate-400">Personal</span>
                    </button>
                  )
                })}
              </div>

              <div className="flex gap-1.5 pt-1">
                <input
                  value={newGoal}
                  onChange={(e) => setNewGoal(e.target.value)}
                  placeholder="Add personal goal (e.g. Grade quizzes in 24h)"
                  className="flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs outline-none focus:border-indigo-700"
                />
                <button
                  onClick={() => {
                    if (!newGoal.trim()) return
                    onAddCustomGoal(teacher.id, newGoal.trim())
                    setNewGoal('')
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-800"
                >
                  <Plus className="h-3.5 w-3.5" /> Add
                </button>
              </div>
            </div>
          </div>

          {/* Assigned Classes Jump Strip */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">My Assigned Classes ({assignedStudents.length} Students)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {classCards.map((c) => (
                <button
                  key={c.cls}
                  onClick={() => onSwitchToMyClasses(c.cls)}
                  className="rounded-xl border border-slate-200 bg-white p-4 text-left hover:border-indigo-400 hover:shadow-xs transition group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900">Grade {c.cls} {c.isHomeroom ? '· Class Teacher' : `· ${teacher.subject}`}</span>
                    <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-indigo-700 transition" />
                  </div>
                  <div className="flex items-center gap-4 mt-2 text-xs">
                    <span className="text-slate-600"><strong className="text-slate-900">{c.count}</strong> students</span>
                    <span className="text-slate-600">Avg <strong className="text-indigo-800 tabular-nums">{c.avgPct}%</strong></span>
                    <span className={c.support > 0 ? 'font-semibold text-rose-700' : 'text-emerald-700 font-semibold'}>
                      {c.support > 0 ? `${c.support} need support` : 'All on track'}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* MY CLASSES STUDENT KPI VIEW */
        <div className="space-y-4">
          {/* Class Filter + Search + Support Filter */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                onClick={() => onChangeClass('All')}
                className={`rounded-full px-3 py-1.5 font-semibold border transition ${selectedClass === 'All' ? 'bg-indigo-700 text-white border-indigo-700' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'}`}
              >
                All My Classes ({assignedStudents.length})
              </button>
              {classCards.map((c) => (
                <button
                  key={c.cls}
                  onClick={() => onChangeClass(c.cls)}
                  className={`rounded-full px-3 py-1.5 font-semibold border transition ${selectedClass === c.cls ? 'bg-indigo-700 text-white border-indigo-700' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'}`}
                >
                  Grade {c.cls} ({c.count}){c.isHomeroom ? ' ★' : ''}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-2" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Find student…"
                  className="rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-2.5 py-1.5 text-xs outline-none focus:border-indigo-700 w-40"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-semibold"
              >
                <option value="All">All Tiers</option>
                <option value="Support">Watch / Needs Support</option>
                <option value="Thriving">Thriving</option>
                <option value="On Track">On Track</option>
              </select>
            </div>
          </div>

          {/* Cohort Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-xl border border-slate-200 border-l-4 border-l-indigo-700 bg-white p-3.5">
              <p className="text-[11px] text-slate-500">Students in My Classes</p>
              <p className="text-2xl font-bold tabular-nums">{assignedStudents.length}</p>
              <p className="text-[11px] text-slate-500">{teacher.assignedClasses.length} sections ({teacher.assignedClasses.join(', ')})</p>
            </div>
            <div className="rounded-xl border border-slate-200 border-l-4 border-l-emerald-600 bg-white p-3.5">
              <p className="text-[11px] text-slate-500">Thriving</p>
              <p className="text-2xl font-bold tabular-nums text-emerald-700">{thrivingCount}</p>
              <p className="text-[11px] text-slate-500">Consistent attendance & growth</p>
            </div>
            <div className="rounded-xl border border-slate-200 border-l-4 border-l-rose-600 bg-white p-3.5">
              <p className="text-[11px] text-slate-500">Watch / Needs Support</p>
              <p className="text-2xl font-bold tabular-nums text-rose-700">{supportCount}</p>
              <p className="text-[11px] text-slate-500">Early intervention priority</p>
            </div>
            <div className="rounded-xl border border-slate-200 border-l-4 border-l-amber-500 bg-white p-3.5">
              <p className="text-[11px] text-slate-500">Avg Growth Index</p>
              <p className="text-2xl font-bold tabular-nums">{avgGrowth}</p>
              <p className="text-[11px] text-slate-500">Base 100 = expected arc</p>
            </div>
          </div>

          {/* All Students KPI Table */}
          <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                {horizon === 'short' && (
                  <tr><th className="px-3.5 py-2.5">Student</th><th className="px-3.5 py-2.5">Class</th><th className="px-3.5 py-2.5 text-right">Att. Streak</th><th className="px-3.5 py-2.5 text-right">HW %</th><th className="px-3.5 py-2.5 text-right">30d Quiz</th><th className="px-3.5 py-2.5">4-Wk Trend</th><th className="px-3.5 py-2.5">Tier</th><th className="px-3.5 py-2.5">Actions</th></tr>
                )}
                {horizon === 'medium' && (
                  <tr><th className="px-3.5 py-2.5">Student</th><th className="px-3.5 py-2.5">Class</th><th className="px-3.5 py-2.5 text-right">Term Delta</th><th className="px-3.5 py-2.5 text-right">Competency</th><th className="px-3.5 py-2.5 text-right">Co-Scholastic</th><th className="px-3.5 py-2.5">Term Arc</th><th className="px-3.5 py-2.5">Tier</th><th className="px-3.5 py-2.5">Actions</th></tr>
                )}
                {horizon === 'long' && (
                  <tr><th className="px-3.5 py-2.5">Student</th><th className="px-3.5 py-2.5">Class</th><th className="px-3.5 py-2.5 text-right">Growth Idx</th><th className="px-3.5 py-2.5">Readiness</th><th className="px-3.5 py-2.5">Risk</th><th className="px-3.5 py-2.5">3-Yr Arc</th><th className="px-3.5 py-2.5">Portfolio</th><th className="px-3.5 py-2.5">Actions</th></tr>
                )}
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center space-y-2 text-slate-500">
                      <Users className="h-6 w-6 mx-auto text-indigo-400" />
                      <p className="font-semibold text-slate-700">No students match this filter right now.</p>
                      <button onClick={() => { setQuery(''); setStatusFilter('All'); onChangeClass('All') }} className="rounded-full bg-indigo-50 border border-indigo-200 px-3 py-1 text-[11px] font-bold text-indigo-800 hover:bg-indigo-100">Reset Filters</button>
                    </td>
                  </tr>
                ) : filteredStudents.map(({ student: s, meta }) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="px-3.5 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <StudentAvatar name={s.name} id={s.id} />
                        <div>
                          <button onClick={() => onOpenStudent360(s)} className="font-semibold text-indigo-800 hover:underline text-left">{s.name}</button>
                          <div className="text-[10px] text-slate-400 font-mono">{s.id}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3.5 py-2.5">
                      <span className="rounded bg-slate-100 border border-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700">{s.grade}{s.sec}</span>
                    </td>

                    {horizon === 'short' && (
                      <>
                        <td className="px-3.5 py-2.5 text-right font-medium">{meta.short.attStreak}d</td>
                        <td className="px-3.5 py-2.5 text-right">{meta.short.hwPct}%</td>
                        <td className="px-3.5 py-2.5 text-right font-bold">{meta.short.quizAvg}%</td>
                        <td className="px-3.5 py-2.5"><Sparkline values={meta.short.trend} color={meta.tier === 'Needs Support' ? '#DC2626' : undefined} /></td>
                        <td className="px-3.5 py-2.5"><span className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${tierBadge(meta.tier)}`}>{meta.tier}</span></td>
                      </>
                    )}
                    {horizon === 'medium' && (
                      <>
                        <td className={`px-3.5 py-2.5 text-right font-bold ${meta.medium.termDelta >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                          <span className="inline-flex items-center gap-0.5">{meta.medium.termDelta >= 0 ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}{meta.medium.termDelta > 0 ? '+' : ''}{meta.medium.termDelta}%</span>
                        </td>
                        <td className="px-3.5 py-2.5 text-right">{meta.medium.competencyPct}%</td>
                        <td className="px-3.5 py-2.5 text-right">{meta.medium.coScholastic}</td>
                        <td className="px-3.5 py-2.5"><Sparkline values={meta.medium.trend} color={meta.medium.termDelta < 0 ? '#DC2626' : undefined} /></td>
                        <td className="px-3.5 py-2.5"><span className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${tierBadge(meta.tier)}`}>{meta.tier}</span></td>
                      </>
                    )}
                    {horizon === 'long' && (
                      <>
                        <td className={`px-3.5 py-2.5 text-right font-bold ${meta.long.growthIdx >= 100 ? 'text-emerald-700' : 'text-rose-700'}`}>{meta.long.growthIdx}</td>
                        <td className="px-3.5 py-2.5"><span className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${tierBadge(meta.long.boardReadiness)}`}>{meta.long.boardReadiness}</span></td>
                        <td className={`px-3.5 py-2.5 font-semibold ${meta.long.retentionRisk === 'High' ? 'text-rose-700' : meta.long.retentionRisk === 'Medium' ? 'text-amber-700' : 'text-emerald-700'}`}>{meta.long.retentionRisk}</td>
                        <td className="px-3.5 py-2.5"><Sparkline values={meta.long.years} color={meta.long.growthIdx < 100 ? '#DC2626' : '#059669'} /></td>
                        <td className="px-3.5 py-2.5">{meta.long.portfolioItems} items</td>
                      </>
                    )}

                    <td className="px-3.5 py-2.5 whitespace-nowrap space-x-1.5">
                      <button onClick={() => onOpenHpc(s)} className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-50"><FileText className="h-3 w-3" /> HPC</button>
                      <button onClick={() => onSendCheckIn(s, horizon, teacher.name)} className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-800 hover:bg-emerald-100"><MessageCircle className="h-3 w-3" /> Parent WA</button>
                    </td>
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
