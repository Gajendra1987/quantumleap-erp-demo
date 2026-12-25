import React, { useState } from 'react'
import { TrendingUp, TrendingDown, ShieldCheck, GraduationCap, Users, MessageCircle, Award, FileText } from 'lucide-react'
import { STUDENT_KPI_META, TEACHER_KPI_DATA } from '../data/mockData'
import StudentAvatar from './StudentAvatar'

function Sparkline({ values = [], color = 'var(--color-brand, #3730A3)' }) {
  if (values.length < 2) return null
  const min = Math.min(...values) - 3
  const max = Math.max(...values) + 3
  const range = Math.max(1, max - min)
  const w = 96
  const h = 28
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * w},${h - ((v - min) / range) * h}`).join(' ')
  return (
    <svg width={w} height={h} className="overflow-visible" aria-hidden="true">
      <polyline fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" points={pts} />
      {values.map((v, i) => (
        <circle key={i} cx={(i / (values.length - 1)) * w} cy={h - ((v - min) / range) * h} r="2.5" fill={color} />
      ))}
    </svg>
  )
}

const HORIZONS = [
  { id: 'short', label: 'Short-Term', sub: '7–30 Days · Leading' },
  { id: 'medium', label: 'Medium-Term', sub: 'Term / Quarter · Trajectory' },
  { id: 'long', label: 'Long-Term', sub: '1–3 Years · Outcomes' },
]

export default function KpiView({ state, density, onOpenStudent360, onOpenHpc, onSendCheckIn, onAssignMentor, onOpenTeacherSelf }) {
  const [entity, setEntity] = useState('students')
  const [horizon, setHorizon] = useState('medium')
  const [tierFilter, setTierFilter] = useState('All')
  const pad = density === 'compact' ? 'py-2 px-2.5 text-xs' : 'py-3 px-3.5 text-sm'

  const activeStudents = state.students.filter((s) => s.active !== false)
  const studentRows = activeStudents.map((s) => ({
    student: s,
    meta: STUDENT_KPI_META[s.id] || {
      short: { attStreak: 9, hwPct: 85, quizAvg: 82, trend: [78, 80, 82, 83] },
      medium: { termDelta: +2.0, competencyPct: 82, coScholastic: '4.2/5', trend: [78, 80, 81, 82] },
      long: { growthIdx: 106, years: [76, 80, 84], boardReadiness: 'On Track', retentionRisk: 'Low', portfolioItems: 8 },
      tier: 'On Track',
    },
  }))

  const needsSupportStudents = studentRows.filter((r) => r.meta.tier === 'Needs Support' || r.meta.tier === 'Watch').length
  const thrivingStudents = studentRows.filter((r) => r.meta.tier === 'Thriving').length
  const avgGrowth = Math.round(studentRows.reduce((s, r) => s + r.meta.long.growthIdx, 0) / Math.max(1, studentRows.length))
  const avgTeacherVa = (TEACHER_KPI_DATA.reduce((s, t) => s + t.long.valueAddPts, 0) / TEACHER_KPI_DATA.length).toFixed(1)

  const tierBadge = (tier) => {
    const map = {
      Thriving: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      Exemplary: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      'On Track': 'bg-indigo-50 text-indigo-800 border-indigo-200',
      Watch: 'bg-amber-50 text-amber-800 border-amber-200',
      'Coaching Needed': 'bg-amber-50 text-amber-800 border-amber-200',
      'Needs Support': 'bg-rose-50 text-rose-800 border-rose-200',
    }
    return map[tier] || 'bg-slate-100 text-slate-700 border-slate-200'
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Student & Teacher KPI Hub</h1>
          <p className="text-xs text-slate-500">3-Horizon performance architecture — leading execution, term trajectory & multi-year value-add</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
            <button onClick={() => setEntity('students')} className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-semibold ${entity === 'students' ? 'bg-indigo-700 text-white' : 'text-slate-600'}`}><GraduationCap className="h-3.5 w-3.5" /> Students</button>
            <button onClick={() => setEntity('teachers')} className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-semibold ${entity === 'teachers' ? 'bg-indigo-700 text-white' : 'text-slate-600'}`}><Users className="h-3.5 w-3.5" /> Teachers</button>
          </div>
          {onOpenTeacherSelf && (
            <button onClick={onOpenTeacherSelf} className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-800 hover:bg-indigo-100">
              Preview Teacher Self-View →
            </button>
          )}
        </div>
      </div>

      {/* 3-Horizon Selector Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {HORIZONS.map((h) => {
          const active = horizon === h.id
          return (
            <button
              key={h.id}
              onClick={() => setHorizon(h.id)}
              className={`rounded-xl border px-4 py-3 text-left transition ${active ? 'border-indigo-700 bg-indigo-50 ring-1 ring-indigo-700' : 'border-slate-200 bg-white hover:bg-slate-50'}`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-sm font-bold ${active ? 'text-indigo-900' : 'text-slate-900'}`}>{h.label}</span>
                {active && <span className="h-2 w-2 rounded-full bg-indigo-700" />}
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">{h.sub}</p>
            </button>
          )
        })}
      </div>

      {/* DPDP & Fair Evaluation Governance Note */}
      <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-[11px] text-slate-600">
        <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
        <span>
          <strong>{entity === 'students' ? 'DPDP Act 2023 Guardrail:' : 'Fair Faculty Framework:'}</strong>{' '}
          {entity === 'students'
            ? 'Student KPIs are restricted strictly to teachers, counsellors & parents for academic support — zero ads or external profiling.'
            : 'Teachers are evaluated on learning value-add (student growth delta), syllabus pace & feedback SLA — never punitive raw exam ranks.'}
        </span>
      </div>

      {/* Top Executive KPI Strip */}
      {entity === 'students' ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl border border-slate-200 border-l-4 border-l-emerald-600 bg-white p-3.5"><p className="text-[11px] text-slate-500">Thriving Cohort</p><p className="text-2xl font-bold tabular-nums text-emerald-700">{thrivingStudents} / {studentRows.length}</p><p className="text-[11px] text-slate-500">Consistent growth & attendance</p></div>
          <div className="rounded-xl border border-slate-200 border-l-4 border-l-rose-600 bg-white p-3.5"><p className="text-[11px] text-slate-500">Watch / Needs Support</p><p className="text-2xl font-bold tabular-nums text-rose-700">{needsSupportStudents}</p><p className="text-[11px] text-slate-500">Flagged for early intervention</p></div>
          <div className="rounded-xl border border-slate-200 border-l-4 border-l-indigo-700 bg-white p-3.5"><p className="text-[11px] text-slate-500">3-Yr Growth Index</p><p className="text-2xl font-bold tabular-nums">{avgGrowth}</p><p className="text-[11px] text-slate-500">Base 100 = expected trajectory</p></div>
          <div className="rounded-xl border border-slate-200 border-l-4 border-l-amber-500 bg-white p-3.5"><p className="text-[11px] text-slate-500">Avg Attendance Streak</p><p className="text-2xl font-bold tabular-nums">{Math.round(studentRows.reduce((s, r) => s + r.meta.short.attStreak, 0) / Math.max(1, studentRows.length))} days</p><p className="text-[11px] text-slate-500">Leading short-term indicator</p></div>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl border border-slate-200 border-l-4 border-l-emerald-600 bg-white p-3.5"><p className="text-[11px] text-slate-500">Avg Learning Value-Add</p><p className="text-2xl font-bold tabular-nums text-emerald-700">+{avgTeacherVa} pts</p><p className="text-[11px] text-slate-500">Student score gain vs. baseline</p></div>
          <div className="rounded-xl border border-slate-200 border-l-4 border-l-indigo-700 bg-white p-3.5"><p className="text-[11px] text-slate-500">Attendance SLA</p><p className="text-2xl font-bold tabular-nums">92%</p><p className="text-[11px] text-slate-500">Submitted before 8:30 AM</p></div>
          <div className="rounded-xl border border-slate-200 border-l-4 border-l-amber-500 bg-white p-3.5"><p className="text-[11px] text-slate-500">Avg PD / Training Hrs</p><p className="text-2xl font-bold tabular-nums">30.8 hrs</p><p className="text-[11px] text-slate-500">UDISE+ NEP target: 50 hrs/yr</p></div>
          <div className="rounded-xl border border-slate-200 border-l-4 border-l-slate-400 bg-white p-3.5"><p className="text-[11px] text-slate-500">Faculty Retention Signal</p><p className="text-2xl font-bold tabular-nums">85%</p><p className="text-[11px] text-slate-500">12-mo projected stability</p></div>
        </div>
      )}

      {/* Main KPI Scorecard Table */}
      {entity === 'students' ? (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            {[['All', `All Students (${studentRows.length})`], ['Thriving', `Thriving (${thrivingStudents})`], ['Support', `Watch / Needs Support (${needsSupportStudents})`]].map(([k, lbl]) => (
              <button key={k} onClick={() => setTierFilter(k)} className={`rounded-full px-3 py-1 font-semibold border transition ${tierFilter === k ? 'bg-indigo-700 text-white border-indigo-700' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}>{lbl}</button>
            ))}
          </div>
          <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
              {horizon === 'short' && (
                <tr><th className={pad}>Student</th><th className={`${pad} text-right`}>Att. Streak</th><th className={`${pad} text-right`}>HW Completion</th><th className={`${pad} text-right`}>30d Quiz Avg</th><th className={pad}>4-Wk Trend</th><th className={pad}>Status</th><th className={pad}>Action</th></tr>
              )}
              {horizon === 'medium' && (
                <tr><th className={pad}>Student</th><th className={`${pad} text-right`}>Term Delta</th><th className={`${pad} text-right`}>Competency %</th><th className={`${pad} text-right`}>Co-Scholastic</th><th className={pad}>Term Trend</th><th className={pad}>Status</th><th className={pad}>Action</th></tr>
              )}
              {horizon === 'long' && (
                <tr><th className={pad}>Student</th><th className={`${pad} text-right`}>Growth Index</th><th className={pad}>Board Readiness</th><th className={pad}>Retention Risk</th><th className={pad}>3-Yr Arc (24–26)</th><th className={pad}>Portfolio</th><th className={pad}>Action</th></tr>
              )}
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {studentRows.filter(({ meta }) => tierFilter === 'All' || (tierFilter === 'Support' ? (meta.tier === 'Watch' || meta.tier === 'Needs Support') : meta.tier === tierFilter)).map(({ student: s, meta }) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className={pad}>
                    <div className="flex items-center gap-2.5">
                      <StudentAvatar name={s.name} id={s.id} />
                      <div>
                        <button onClick={() => onOpenStudent360(s)} className="font-semibold text-indigo-800 hover:underline text-left">{s.name}</button>
                        <span className="ml-1.5 rounded bg-slate-100 border border-slate-200 px-1.5 py-0 text-[9px] font-bold text-slate-600">{s.grade}{s.sec}</span>
                      </div>
                    </div>
                  </td>

                  {horizon === 'short' && (
                    <>
                      <td className={`${pad} text-right font-medium`}>{meta.short.attStreak}d</td>
                      <td className={`${pad} text-right`}>{meta.short.hwPct}%</td>
                      <td className={`${pad} text-right font-bold`}>{meta.short.quizAvg}%</td>
                      <td className={pad}><Sparkline values={meta.short.trend} color={meta.tier === 'Needs Support' ? '#DC2626' : undefined} /></td>
                      <td className={pad}><span className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${tierBadge(meta.tier)}`}>{meta.tier}</span></td>
                    </>
                  )}
                  {horizon === 'medium' && (
                    <>
                      <td className={`${pad} text-right font-bold ${meta.medium.termDelta >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                        <span className="inline-flex items-center gap-0.5">{meta.medium.termDelta >= 0 ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}{meta.medium.termDelta > 0 ? '+' : ''}{meta.medium.termDelta}%</span>
                      </td>
                      <td className={`${pad} text-right font-medium`}>{meta.medium.competencyPct}%</td>
                      <td className={`${pad} text-right`}>{meta.medium.coScholastic}</td>
                      <td className={pad}><Sparkline values={meta.medium.trend} color={meta.medium.termDelta < 0 ? '#DC2626' : undefined} /></td>
                      <td className={pad}><span className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${tierBadge(meta.tier)}`}>{meta.tier}</span></td>
                    </>
                  )}
                  {horizon === 'long' && (
                    <>
                      <td className={`${pad} text-right font-bold ${meta.long.growthIdx >= 100 ? 'text-emerald-700' : 'text-rose-700'}`}>{meta.long.growthIdx}</td>
                      <td className={pad}><span className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${tierBadge(meta.long.boardReadiness === 'At Risk' ? 'Needs Support' : meta.long.boardReadiness === 'High' ? 'Thriving' : meta.long.boardReadiness)}`}>{meta.long.boardReadiness}</span></td>
                      <td className={`${pad} font-semibold ${meta.long.retentionRisk === 'High' ? 'text-rose-700' : meta.long.retentionRisk === 'Medium' ? 'text-amber-700' : 'text-emerald-700'}`}>{meta.long.retentionRisk}</td>
                      <td className={pad}><Sparkline values={meta.long.years} color={meta.long.growthIdx < 100 ? '#DC2626' : '#059669'} /></td>
                      <td className={pad}>{meta.long.portfolioItems} items</td>
                    </>
                  )}

                  <td className={`${pad} whitespace-nowrap space-x-1.5`}>
                    <button onClick={() => onOpenHpc(s)} className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-50"><FileText className="h-3 w-3" /> HPC</button>
                    <button onClick={() => onSendCheckIn(s, horizon)} className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-800 hover:bg-emerald-100"><MessageCircle className="h-3 w-3" /> Parent WA</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
              {horizon === 'short' && (
                <tr><th className={pad}>Teacher</th><th className={`${pad} text-right`}>Att. On-Time</th><th className={`${pad} text-right`}>Marks SLA</th><th className={`${pad} text-right`}>HW Feedback</th><th className={pad}>Sub Load</th><th className={pad}>4-Wk Trend</th><th className={pad}>Action</th></tr>
              )}
              {horizon === 'medium' && (
                <tr><th className={pad}>Teacher</th><th className={`${pad} text-right`}>Syllabus %</th><th className={`${pad} text-right`}>PTM Rate</th><th className={`${pad} text-right`}>Parent NPS</th><th className={`${pad} text-right`}>Class Delta</th><th className={pad}>Term Trend</th><th className={pad}>Action</th></tr>
              )}
              {horizon === 'long' && (
                <tr><th className={pad}>Teacher</th><th className={`${pad} text-right`}>Value-Add</th><th className={`${pad} text-right`}>PD Hrs / Yr</th><th className={pad}>TET Verified</th><th className={`${pad} text-right`}>Retention</th><th className={pad}>3-Yr Arc</th><th className={pad}>Action</th></tr>
              )}
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {TEACHER_KPI_DATA.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50">
                  <td className={pad}><strong className="text-slate-900">{t.name}</strong><div className="text-[10px] text-slate-500">{t.dept} · {t.expYrs} yrs</div></td>
                  {horizon === 'short' && (
                    <>
                      <td className={`${pad} text-right font-bold`}>{t.short.attOnTime}%</td>
                      <td className={`${pad} text-right`}>{t.short.marksSlaHrs} hrs</td>
                      <td className={`${pad} text-right`}>{t.short.hwFeedbackPct}%</td>
                      <td className={pad}>{t.short.subFairness}</td>
                      <td className={pad}><Sparkline values={t.short.trend} /></td>
                    </>
                  )}
                  {horizon === 'medium' && (
                    <>
                      <td className={`${pad} text-right font-bold`}>{t.medium.syllabusPct}%</td>
                      <td className={`${pad} text-right`}>{t.medium.ptmPct}%</td>
                      <td className={`${pad} text-right font-semibold`}>{t.medium.parentNps}</td>
                      <td className={`${pad} text-right font-bold ${t.medium.classDelta >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>{t.medium.classDelta > 0 ? '+' : ''}{t.medium.classDelta}%</td>
                      <td className={pad}><Sparkline values={t.medium.trend} color={t.medium.classDelta < 0 ? '#DC2626' : undefined} /></td>
                    </>
                  )}
                  {horizon === 'long' && (
                    <>
                      <td className={`${pad} text-right font-bold ${t.long.valueAddPts >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>{t.long.valueAddPts > 0 ? '+' : ''}{t.long.valueAddPts} pts</td>
                      <td className={`${pad} text-right`}>{t.long.pdHours} hrs</td>
                      <td className={pad}><span className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${t.long.tetVerified ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200'}`}>{t.long.tetVerified ? 'Verified ✓' : 'Pending'}</span></td>
                      <td className={`${pad} text-right font-semibold`}>{t.long.retentionProb}</td>
                      <td className={pad}><Sparkline values={t.long.years} color={t.long.valueAddPts < 0 ? '#DC2626' : '#059669'} /></td>
                    </>
                  )}
                  <td className={`${pad} whitespace-nowrap`}>
                    <button onClick={() => onAssignMentor(t)} className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-[10px] font-bold border ${tierBadge(t.tier)}`}>
                      <Award className="h-3 w-3" /> {t.tier === 'Exemplary' ? 'Peer Mentor' : 'Assign PD'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
