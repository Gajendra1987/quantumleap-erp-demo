import React, { useState, useMemo } from 'react'
import {
  TrendingUp, TrendingDown, ShieldCheck, CheckCircle2, Circle, Target,
  Sparkles, Users, MessageCircle, FileText, Search, Plus, ArrowRight, Award
} from 'lucide-react'
import { sprint9Api } from '../../api/sprint9Api'
import { formatSectionLabel } from '../../utils/formatters'

const HORIZONS = [
  { id: 'short', apiKey: 'SHORT', label: 'Short-Term', sub: '7–30 Days · Daily Habits' },
  { id: 'medium', apiKey: 'MEDIUM', label: 'Medium-Term', sub: 'Term / Quarter · Pacing' },
  { id: 'long', apiKey: 'LONG', label: 'Long-Term', sub: '1–3 Years · Value-Add' },
]

function Sparkline({ values = [], color = 'var(--color-brand, #3730A3)' }) {
  const nums = (values || []).map((v) => Number(v ?? 0))
  if (nums.length < 2) return <span className="text-[10px] text-slate-400">—</span>
  const min = Math.min(...nums) - 3
  const max = Math.max(...nums) + 3
  const range = Math.max(1, max - min)
  const w = 90
  const h = 26
  const pts = nums.map((v, i) => `${(i / (nums.length - 1)) * w},${h - ((v - min) / range) * h}`).join(' ')
  return (
    <svg width={w} height={h} className="overflow-visible" aria-hidden="true">
      <polyline fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" points={pts} />
      {nums.map((v, i) => (
        <circle key={i} cx={(i / (nums.length - 1)) * w} cy={h - ((v - min) / range) * h} r="2.4" fill={color} />
      ))}
    </svg>
  )
}

function TrendChart({ values = [], labels = [], target = 90, risingIsGood = true }) {
  const nums = (values || []).map((v) => Number(v ?? 0))
  if (!nums.length) {
    return <p className="py-10 text-center text-xs text-slate-400">Trend points populate automatically as attendance &amp; marks accumulate.</p>
  }
  const allVals = [...nums, Number(target)]
  const min = Math.min(...allVals) - 6
  const max = Math.max(...allVals) + 6
  const range = Math.max(1, max - min)
  const w = 440
  const h = 152
  const padLeft = 32
  const padRight = 80
  const padY = 22
  const plotW = w - padLeft - padRight
  const plotH = h - padY * 2
  const xAt = (i) => padLeft + (nums.length <= 1 ? plotW / 2 : (i / (nums.length - 1)) * plotW)
  const yAt = (v) => padY + plotH - ((v - min) / range) * plotH
  const targetY = yAt(Number(target))
  const linePts = nums.map((v, i) => `${xAt(i)},${yAt(v)}`).join(' ')
  const areaPts = `${xAt(0)},${padY + plotH} ${linePts} ${xAt(nums.length - 1)},${padY + plotH}`
  const trendColor = !risingIsGood ? '#D97706' : 'var(--color-brand, #3730A3)'

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto" role="img" aria-label="Personal KPI trend vs target">
      <line x1={padLeft} y1={targetY} x2={w - padRight + 8} y2={targetY} stroke="#059669" strokeWidth="1.5" strokeDasharray="5 4" />
      <text x={w - padRight + 13} y={targetY + 3.5} textAnchor="start" fontSize="10" fill="#047857" fontWeight="700">Target {target}%</text>
      {nums.length >= 2 && <polygon points={areaPts} fill="var(--color-brand-soft, #EEF2FF)" opacity="0.7" />}
      {nums.length >= 2 && <polyline fill="none" stroke={trendColor} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" points={linePts} />}
      {nums.map((v, i) => (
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

function initials(name = '') {
  return String(name || '?')
    .split(' ')
    .filter((x) => x && !x.endsWith('.'))
    .slice(0, 2)
    .map((x) => x[0])
    .join('')
    .toUpperCase() || '?'
}

/**
 * Demo-faithful Live 3-Horizon Teacher & My Classes KPI Panel (QLV2-171, QLV2-172).
 * Backed 100% by PostgreSQL 16 APIs (/api/v1/kpis/*).
 */
export default function LiveTeacherKpiPanel({
  mode = 'self',
  data,
  studentRows = [],
  classes = [],
  campusId,
  selectedClassId = 'ALL',
  onChangeClass,
  onSwitchToMyClasses,
  onOpenStudent360,
  onOpenHpc,
  onGoalsChanged,
  notify,
  fail,
}) {
  const [horizon, setHorizon] = useState('short')
  const [statusFilter, setStatusFilter] = useState('All')
  const [query, setQuery] = useState('')
  const [newGoal, setNewGoal] = useState('')
  const [goalBusy, setGoalBusy] = useState(false)
  const [waBusyId, setWaBusyId] = useState(null)

  const hMeta = HORIZONS.find((h) => h.id === horizon) || HORIZONS[0]
  const assignedClasses = useMemo(() => {
    if (data?.assignedClasses?.length) return data.assignedClasses
    return (classes || []).map((c) => ({
      sectionId: c.id,
      label: c.label,
      isHomeroom: false,
      studentCount: c.studentCount || 0,
      avgPct: 0,
      attendancePct: 100,
      supportCount: 0,
    }))
  }, [data?.assignedClasses, classes])

  // Filtered student rows (My Classes view)
  const filteredStudents = useMemo(() => {
    return (studentRows || []).filter((s) => {
      const clsMatch = selectedClassId === 'ALL' || s.classSectionId === selectedClassId
      const q = query.trim().toLowerCase()
      const qMatch = !q || String(s.studentName || '').toLowerCase().includes(q) || String(s.admissionNo || '').toLowerCase().includes(q)
      const stMatch = statusFilter === 'All'
        || (statusFilter === 'Support' ? (s.tier === 'Needs Support' || s.tier === 'Watch') : s.tier === statusFilter)
      return clsMatch && qMatch && stMatch
    })
  }, [studentRows, selectedClassId, query, statusFilter])

  const classScopedStudents = useMemo(() => {
    return (studentRows || []).filter((s) => selectedClassId === 'ALL' || s.classSectionId === selectedClassId)
  }, [studentRows, selectedClassId])

  const cohortStats = useMemo(() => {
    const src = classScopedStudents
    const thriving = src.filter((s) => s.tier === 'Thriving').length
    const support = src.filter((s) => s.tier === 'Needs Support' || s.tier === 'Watch').length
    const avgGrowth = src.length
      ? Math.round(src.reduce((acc, s) => acc + Number(s.longGrowthIndex ?? 0), 0) / src.length)
      : 0
    return { total: src.length, allTotal: (studentRows || []).length, thriving, support, avgGrowth }
  }, [classScopedStudents, studentRows])

  if (mode === 'self' && !data) {
    return <p className="rounded-xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-400">KPI aggregation ready once attendance &amp; marks accumulate.</p>
  }

  const shortD = data?.shortDetails || {}
  const medD = data?.mediumDetails || {}
  const longD = data?.longDetails || {}
  const series = horizon === 'short'
    ? (shortD.trendValues || [Number(data?.shortTerm?.score ?? 0)])
    : horizon === 'medium'
      ? (medD.trendValues || [Number(data?.mediumTerm?.score ?? 0)])
      : (longD.trendValues || [Number(data?.longTerm?.score ?? 0)])
  const labels = horizon === 'short'
    ? (shortD.trendLabels || ['Wk-3', 'Wk-2', 'Wk-1', 'Now'])
    : horizon === 'medium'
      ? (medD.trendLabels || ['Prior', 'Current'])
      : (longD.trendLabels || ['FY24-25', 'FY25-26', 'FY26-27'])
  const target = horizon === 'short' ? Number(shortD.target ?? 95) : horizon === 'medium' ? Number(medD.target ?? 80) : Number(longD.target ?? 85)
  const rising = series.length < 2 || Number(series[series.length - 1]) >= Number(series[0])

  const selfCards = horizon === 'short'
    ? [
        { label: 'Attendance Rate', value: `${shortD.attOnTimePct ?? data?.shortTerm?.score ?? 0}%`, target: 'Target: ≥95%', ok: Number(shortD.attOnTimePct ?? data?.shortTerm?.score ?? 0) >= 95 },
        { label: 'Diary Posts', value: `${shortD.diaryPostsCount ?? data?.shortTerm?.activityCount ?? 0}`, target: 'Active classroom cadence', ok: Number(shortD.diaryPostsCount ?? data?.shortTerm?.activityCount ?? 0) > 0 },
        { label: 'HW Feedback Rate', value: `${shortD.hwFeedbackPct ?? 100}%`, target: 'Target: ≥90%', ok: Number(shortD.hwFeedbackPct ?? 100) >= 90 },
        { label: 'Substitution Load', value: `${shortD.subLoadCount ?? 0} assigned`, target: 'Balanced cover rotation', ok: Number(shortD.subLoadCount ?? 0) <= 6 },
      ]
    : horizon === 'medium'
      ? [
          { label: 'Avg Class Mastery', value: `${medD.avgClassScorePct ?? data?.mediumTerm?.score ?? 0}%`, target: 'Target: ≥80%', ok: Number(medD.avgClassScorePct ?? data?.mediumTerm?.score ?? 0) >= 80 },
          { label: 'PTM Slot Rate', value: `${medD.ptmBookedPct ?? 100}%`, target: 'Target: ≥90%', ok: Number(medD.ptmBookedPct ?? 100) >= 90 },
          { label: 'Observations', value: `${medD.observationsCount ?? data?.mediumTerm?.activityCount ?? 0}`, target: 'Principal walkthroughs', ok: Number(medD.observationsCount ?? 0) > 0 },
          { label: 'Class Learning Delta', value: `${Number(medD.classDeltaPct ?? 0) > 0 ? '+' : ''}${medD.classDeltaPct ?? 0}%`, target: 'vs. prior term', ok: Number(medD.classDeltaPct ?? 0) >= 0 },
        ]
      : [
          { label: 'Long-Term Growth', value: `${longD.growthScore ?? data?.longTerm?.score ?? 0}%`, target: 'Target: ≥85%', ok: Number(longD.growthScore ?? data?.longTerm?.score ?? 0) >= 85 },
          { label: 'NEP PD Hours', value: `${longD.pdHours ?? 0} / ${longD.pdTarget ?? 50}`, target: 'Tracked UDISE+ goal', ok: Number(longD.pdHours ?? 0) >= 40 },
          { label: 'Exemplary Tags', value: `${longD.exemplaryCount ?? data?.longTerm?.activityCount ?? 0}`, target: 'Walkthrough commendations', ok: Number(longD.exemplaryCount ?? 0) > 0 },
          { label: 'Retention Stability', value: `${longD.retentionStablePct ?? data?.longTerm?.score ?? 0}%`, target: 'School avg: 85%', ok: Number(longD.retentionStablePct ?? data?.longTerm?.score ?? 0) >= 85 },
        ]

  const pdHours = Number(longD.pdHours ?? 0)
  const pdTarget = Number(longD.pdTarget ?? 50)
  const pdPct = Math.min(100, Math.round((pdHours / Math.max(1, pdTarget)) * 100))
  const goals = data?.goals || []
  const playbook = data?.playbook || []
  const scopeLabels = assignedClasses.map((c) => formatSectionLabel(c.label)).join(', ')

  const handleToggleGoal = async (g) => {
    setGoalBusy(true)
    try {
      await sprint9Api.toggleKpiGoal(g.id, !g.completed)
      notify?.(`Goal marked ${!g.completed ? 'complete' : 'active'}.`)
      await onGoalsChanged?.()
    } catch (e) { fail?.(e) } finally { setGoalBusy(false) }
  }

  const handleAddGoal = async () => {
    if (!newGoal.trim() || !data?.teacherId) return
    setGoalBusy(true)
    try {
      await sprint9Api.addKpiGoal({
        campusId,
        ownerType: 'TEACHER',
        ownerId: data.teacherId,
        horizon: hMeta.apiKey,
        title: newGoal.trim(),
      })
      setNewGoal('')
      notify?.('Personal coaching goal added!')
      await onGoalsChanged?.()
    } catch (e) { fail?.(e) } finally { setGoalBusy(false) }
  }

  const handleSendWa = async (stu) => {
    setWaBusyId(stu.studentId)
    try {
      const res = await sprint9Api.sendStudentCheckIn(stu.studentId, hMeta.apiKey)
      notify?.(res?.message || `Check-in processed (${res?.status || 'OK'}).`)
    } catch (e) { fail?.(e) } finally { setWaBusyId(null) }
  }

  return (
    <div className="space-y-4 text-xs">
      {/* Header + 3-Horizon Switcher */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="h-9 w-9 rounded-lg bg-indigo-700 text-white text-xs font-bold flex items-center justify-center shrink-0">
            {initials(data?.teacherName || 'Faculty')}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-sm text-slate-900">{data?.teacherName || 'My Classes Overview'}</span>
              {data?.tier && <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${tierBadge(data.tier)}`}>{data.tier}</span>}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {data?.department || 'Academics'} · {data?.designation || 'Faculty'}
              {assignedClasses.length > 0 ? ` · Classes: ${assignedClasses.map((c) => `${formatSectionLabel(c.label)}${c.isHomeroom ? ' (Class Teacher)' : ''}`).join(', ')}` : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs">
          {HORIZONS.map((h) => (
            <button
              key={h.id}
              type="button"
              onClick={() => setHorizon(h.id)}
              className={`rounded-md px-3 py-1.5 font-semibold transition ${horizon === h.id ? 'bg-indigo-700 text-white' : 'text-slate-600 hover:bg-white'}`}
              title={h.sub}
            >
              {h.label}
            </button>
          ))}
        </div>
      </div>

      {/* Private Coaching / Scope Banner */}
      <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-[11px] text-slate-600">
        <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
        {mode === 'self' ? (
          <span><strong>Private Self-Coaching View:</strong> Built to help you spot and improve your own live trend — never punitive public rankings.</span>
        ) : (
          <span><strong>My Classes Scope{scopeLabels ? ` (${scopeLabels})` : ''}:</strong> Includes both homeroom and timetable-assigned subject classes so you can intervene early.</span>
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
            {/* Performance Trend SVG Chart + NEP PD Bar */}
            <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    <Target className="h-4 w-4 text-indigo-700" /> My Performance Trend vs. Target
                  </h2>
                  <p className="text-[11px] text-slate-500">{hMeta.sub} · Live PG16 metric</p>
                </div>
                <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold border ${rising ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200'}`}>
                  {rising ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
                  {rising ? 'Improving' : 'Needs Focus'}
                </span>
              </div>

              <TrendChart values={series} labels={labels} target={target} risingIsGood={rising} />

              <div className="rounded-lg border border-slate-100 bg-slate-50 p-3 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800 flex items-center gap-1.5"><Award className="h-3.5 w-3.5 text-indigo-700" /> Tracked NEP 2020 PD Progress</span>
                  <span className="font-bold tabular-nums text-indigo-800">{pdHours} / {pdTarget} hrs ({pdPct}%)</span>
                </div>
                <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                  <div className="h-full rounded-full bg-indigo-700 transition-all" style={{ width: `${pdPct}%` }} />
                </div>
                <p className="text-[10px] text-slate-500">Derived from walkthrough observations, exemplary tags &amp; completed Long-Term PD goals.</p>
              </div>
            </div>

            {/* Playbook + Live Coaching Goals */}
            <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-4 space-y-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-indigo-700" /> Perfect My Trend Playbook
                </h2>
                <p className="text-[11px] text-slate-500">Actionable habits &amp; persisted personal goals</p>
              </div>

              <div className="space-y-2">
                {playbook.map((tip) => (
                  <div key={tip.id} className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5 flex items-start gap-2.5">
                    <Sparkles className="h-3.5 w-3.5 text-indigo-600 shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-slate-900">{tip.title}</p>
                        <span className="shrink-0 rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-800">{tip.impact}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">{tip.detail}</p>
                    </div>
                  </div>
                ))}

                {goals.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    disabled={goalBusy}
                    onClick={() => handleToggleGoal(g)}
                    className={`w-full text-left rounded-lg border p-2.5 transition flex items-center gap-2 disabled:opacity-60 ${g.completed ? 'border-emerald-200 bg-emerald-50/70' : 'border-slate-200 hover:bg-slate-50'}`}
                  >
                    {g.completed ? <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" /> : <Circle className="h-4 w-4 text-slate-400 shrink-0" />}
                    <span title={g.title} className={`text-xs font-semibold leading-snug ${g.completed ? 'line-through text-emerald-900' : 'text-slate-800'}`}>{g.title}</span>
                    <span className="ml-auto text-[10px] font-semibold text-slate-400 shrink-0">{g.horizon}</span>
                  </button>
                ))}
              </div>

              <div className="flex gap-1.5 pt-1">
                <input
                  value={newGoal}
                  onChange={(e) => setNewGoal(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleAddGoal() }}
                  placeholder={`Add ${hMeta.label} personal goal…`}
                  className="flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs outline-none focus:border-indigo-700"
                />
                <button
                  type="button"
                  disabled={goalBusy || !newGoal.trim()}
                  onClick={handleAddGoal}
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-800 disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" /> Add
                </button>
              </div>
            </div>
          </div>

          {/* Assigned Classes Jump Strip */}
          {assignedClasses.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                My Assigned Classes ({assignedClasses.reduce((a, c) => a + Number(c.studentCount || 0), 0)} Students)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {assignedClasses.map((c) => (
                  <button
                    key={c.sectionId}
                    type="button"
                    onClick={() => onSwitchToMyClasses?.(c.sectionId)}
                    className="rounded-xl border border-slate-200 bg-white p-4 text-left hover:border-indigo-400 hover:shadow-xs transition group"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        {formatSectionLabel(c.label)} {c.isHomeroom ? '· Class Teacher' : '· Subject'}
                      </span>
                      <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-indigo-700 transition shrink-0" />
                    </div>
                    <div className="flex flex-wrap items-center gap-3 mt-2 text-xs">
                      <span className="text-slate-600"><strong className="text-slate-900">{c.studentCount}</strong> students</span>
                      <span className="text-slate-600">Avg <strong className="text-indigo-800 tabular-nums">{c.avgPct}%</strong></span>
                      <span className={c.supportCount > 0 ? 'font-semibold text-rose-700' : 'text-emerald-700 font-semibold'}>
                        {c.supportCount > 0 ? `${c.supportCount} need support` : 'All on track'}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* MY CLASSES STUDENT KPI VIEW (QLV2-172) */
        <div className="space-y-4">
          {/* Class Filter Pills + Search + Tier Select */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => onChangeClass?.('ALL')}
                className={`rounded-full px-3 py-1.5 font-semibold border transition ${selectedClassId === 'ALL' ? 'bg-indigo-700 text-white border-indigo-700' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'}`}
              >
                All My Classes ({cohortStats.allTotal})
              </button>
              {assignedClasses.map((c) => (
                <button
                  key={c.sectionId}
                  type="button"
                  onClick={() => onChangeClass?.(c.sectionId)}
                  className={`rounded-full px-3 py-1.5 font-semibold border transition ${selectedClassId === c.sectionId ? 'bg-indigo-700 text-white border-indigo-700' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'}`}
                >
                  {formatSectionLabel(c.label)} ({c.studentCount}){c.isHomeroom ? ' ★' : ''}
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
                aria-label="Filter by KPI tier"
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

          {/* 4-Tile Cohort Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-xl border border-slate-200 border-l-4 border-l-indigo-700 bg-white p-3.5">
              <p className="text-[11px] text-slate-500">Students in Scope</p>
              <p className="text-2xl font-bold tabular-nums">{cohortStats.total}</p>
              <p className="text-[11px] text-slate-500">{selectedClassId === 'ALL' ? `${assignedClasses.length} section${assignedClasses.length === 1 ? '' : 's'}` : 'Filtered section'}</p>
            </div>
            <div className="rounded-xl border border-slate-200 border-l-4 border-l-emerald-600 bg-white p-3.5">
              <p className="text-[11px] text-slate-500">Thriving</p>
              <p className="text-2xl font-bold tabular-nums text-emerald-700">{cohortStats.thriving}</p>
              <p className="text-[11px] text-slate-500">Consistent attendance &amp; growth</p>
            </div>
            <div className="rounded-xl border border-slate-200 border-l-4 border-l-rose-600 bg-white p-3.5">
              <p className="text-[11px] text-slate-500">Watch / Needs Support</p>
              <p className="text-2xl font-bold tabular-nums text-rose-700">{cohortStats.support}</p>
              <p className="text-[11px] text-slate-500">Early intervention priority</p>
            </div>
            <div className="rounded-xl border border-slate-200 border-l-4 border-l-amber-500 bg-white p-3.5">
              <p className="text-[11px] text-slate-500">Avg Growth Index</p>
              <p className="text-2xl font-bold tabular-nums">{cohortStats.avgGrowth}</p>
              <p className="text-[11px] text-slate-500">70% marks · 30% attendance</p>
            </div>
          </div>

          {/* 3-Horizon Student Table */}
          <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                {horizon === 'short' && (
                  <tr><th className="px-3.5 py-2.5">Student</th><th className="px-3.5 py-2.5">Class</th><th className="px-3.5 py-2.5 text-right">Att. Streak</th><th className="px-3.5 py-2.5 text-right">Diary Ack %</th><th className="px-3.5 py-2.5 text-right">Attendance</th><th className="px-3.5 py-2.5">4-Wk Trend</th><th className="px-3.5 py-2.5">Tier</th><th className="px-3.5 py-2.5">Actions</th></tr>
                )}
                {horizon === 'medium' && (
                  <tr><th className="px-3.5 py-2.5">Student</th><th className="px-3.5 py-2.5">Class</th><th className="px-3.5 py-2.5 text-right">Term Delta</th><th className="px-3.5 py-2.5 text-right">Marks Avg</th><th className="px-3.5 py-2.5 text-right">HPC Docs</th><th className="px-3.5 py-2.5">Term Arc</th><th className="px-3.5 py-2.5">Tier</th><th className="px-3.5 py-2.5">Actions</th></tr>
                )}
                {horizon === 'long' && (
                  <tr><th className="px-3.5 py-2.5">Student</th><th className="px-3.5 py-2.5">Class</th><th className="px-3.5 py-2.5 text-right">Growth Idx</th><th className="px-3.5 py-2.5">Readiness</th><th className="px-3.5 py-2.5">Risk</th><th className="px-3.5 py-2.5">Arc</th><th className="px-3.5 py-2.5">Portfolio</th><th className="px-3.5 py-2.5">Actions</th></tr>
                )}
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center space-y-2 text-slate-500">
                      <Users className="h-6 w-6 mx-auto text-indigo-400" />
                      <p className="font-semibold text-slate-700">No students match this filter right now.</p>
                      <button type="button" onClick={() => { setQuery(''); setStatusFilter('All'); onChangeClass?.('ALL') }} className="rounded-full bg-indigo-50 border border-indigo-200 px-3 py-1 text-[11px] font-bold text-indigo-800 hover:bg-indigo-100">Reset Filters</button>
                    </td>
                  </tr>
                ) : filteredStudents.map((s) => {
                  const delta = Number(s.termDeltaPct ?? 0)
                  return (
                    <tr key={s.studentId} className="hover:bg-slate-50">
                      <td className="px-3.5 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <span className="h-7 w-7 rounded-full bg-indigo-100 text-indigo-800 flex items-center justify-center text-[10px] font-bold shrink-0">
                            {initials(s.studentName)}
                          </span>
                          <div>
                            <button type="button" onClick={() => onOpenStudent360?.(s)} className="font-semibold text-indigo-800 hover:underline text-left">{s.studentName}</button>
                            <div className="text-[10px] text-slate-400 font-mono">{s.admissionNo}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3.5 py-2.5">
                        <span className="rounded bg-slate-100 border border-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700">{formatSectionLabel(s.sectionLabel || '')}</span>
                      </td>

                      {horizon === 'short' && (
                        <>
                          <td className="px-3.5 py-2.5 text-right font-medium">{s.attendanceStreakDays ?? 0}d</td>
                          <td className="px-3.5 py-2.5 text-right">{s.hwCompletionPct ?? 100}%</td>
                          <td className="px-3.5 py-2.5 text-right font-bold">{s.shortAttendancePct ?? 0}%</td>
                          <td className="px-3.5 py-2.5"><Sparkline values={s.shortTrend} color={s.tier === 'Needs Support' ? '#DC2626' : undefined} /></td>
                          <td className="px-3.5 py-2.5"><span className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${tierBadge(s.tier)}`}>{s.tier}</span></td>
                        </>
                      )}
                      {horizon === 'medium' && (
                        <>
                          <td className={`px-3.5 py-2.5 text-right font-bold ${delta >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                            <span className="inline-flex items-center gap-0.5">{delta >= 0 ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}{delta > 0 ? '+' : ''}{delta}%</span>
                          </td>
                          <td className="px-3.5 py-2.5 text-right font-bold">{s.mediumScorePct ?? 0}%</td>
                          <td className="px-3.5 py-2.5 text-right">{s.portfolioHpcCount ?? 0}</td>
                          <td className="px-3.5 py-2.5"><Sparkline values={s.mediumTrend} color={delta < 0 ? '#DC2626' : undefined} /></td>
                          <td className="px-3.5 py-2.5"><span className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${tierBadge(s.tier)}`}>{s.tier}</span></td>
                        </>
                      )}
                      {horizon === 'long' && (
                        <>
                          <td className={`px-3.5 py-2.5 text-right font-bold ${Number(s.longGrowthIndex ?? 0) >= 65 ? 'text-emerald-700' : 'text-rose-700'}`}>{s.longGrowthIndex ?? 0}</td>
                          <td className="px-3.5 py-2.5"><span className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${tierBadge(s.boardReadiness)}`}>{s.boardReadiness || s.tier}</span></td>
                          <td className={`px-3.5 py-2.5 font-semibold ${s.retentionRisk === 'High' ? 'text-rose-700' : s.retentionRisk === 'Medium' ? 'text-amber-700' : 'text-emerald-700'}`}>{s.retentionRisk || 'Low'}</td>
                          <td className="px-3.5 py-2.5"><Sparkline values={s.longTrend} color={Number(s.longGrowthIndex ?? 0) < 65 ? '#DC2626' : '#059669'} /></td>
                          <td className="px-3.5 py-2.5">{s.portfolioHpcCount ?? 0} HPC</td>
                        </>
                      )}

                      <td className="px-3.5 py-2.5 whitespace-nowrap space-x-1.5">
                        <button type="button" onClick={() => onOpenHpc?.(s)} className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-50"><FileText className="h-3 w-3" /> HPC</button>
                        <button
                          type="button"
                          disabled={waBusyId === s.studentId}
                          onClick={() => handleSendWa(s)}
                          className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                        >
                          <MessageCircle className="h-3 w-3" /> Parent WA
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
