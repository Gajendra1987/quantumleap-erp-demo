import React, { useState, useEffect, useCallback } from 'react'
import {
  CheckSquare, BookOpen, FileText, CalendarDays, ArrowLeftRight, Target, UserCheck,
  Send, Sparkles, Undo2, Wifi, ClipboardList, Lock
} from 'lucide-react'
import { attendanceApi } from '../../api/client'
import { setupApi } from '../../api/setupApi'
import { portalApi } from '../../api/portalApi'
import { academicsApi } from '../../api/academicsApi'
import { sprint9Api } from '../../api/sprint9Api'
import { enterpriseAiApi } from '../../api/enterpriseAiApi'

function KpiHorizonCards({ data }) {
  if (!data) return <p className="text-slate-400">KPI aggregation ready once attendance &amp; marks accumulate.</p>
  const cards = [
    { key: 'shortTerm', title: 'Short-Term', accent: 'border-l-emerald-600' },
    { key: 'mediumTerm', title: 'Medium-Term', accent: 'border-l-indigo-600' },
    { key: 'longTerm', title: 'Long-Term', accent: 'border-l-amber-500' },
  ]
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold text-slate-900">{data.teacherName || 'Faculty Member'}</p>
        <span className="rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 text-[10px] font-bold text-indigo-800">
          {data.assignedSections ?? 0} assigned section{data.assignedSections === 1 ? '' : 's'}
        </span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {cards.map(({ key, title, accent }) => {
          const item = data[key] || {}
          const score = Number(item.score ?? 0)
          return (
            <div key={key} className={`rounded-xl border border-slate-200 border-l-4 ${accent} bg-white p-4 space-y-2`}>
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{title}</p>
                <span className="text-xl font-extrabold tabular-nums text-slate-900">{score}%</span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full rounded-full bg-indigo-600" style={{ width: `${Math.min(100, Math.max(0, score))}%` }} />
              </div>
              <p className="text-[11px] text-slate-600">{item.label || item.summary || 'Live database metric'}</p>
            </div>
          )
        })}
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
        <p className="font-bold text-slate-900">Coaching Goals ({data.goals?.length || 0})</p>
        {!data.goals?.length ? (
          <p className="text-slate-400">No coaching goals assigned yet.</p>
        ) : (
          <div className="divide-y">{data.goals.map((g, i) => <div key={g.id || i} className="py-1.5 flex justify-between"><span>{g.title}</span><span className="font-semibold text-indigo-700">{g.status || (g.completed ? 'Done' : 'Active')}</span></div>)}</div>
        )}
      </div>
    </div>
  )
}

export { KpiHorizonCards }

export default function LiveAcademicsViews({ activeTab = 'attendance', user, campusId, can, notify, fail }) {
  const [classes, setClasses] = useState([])
  const [sectionId, setSectionId] = useState('')
  const [roster, setRoster] = useState([])
  const [attFilter, setAttFilter] = useState('All')
  const [subjects, setSubjects] = useState([])
  const [terms, setTerms] = useState([])
  const [termId, setTermId] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const [marksGrid, setMarksGrid] = useState(null)
  const [lastDraft, setLastDraft] = useState(null)
  const [diary, setDiary] = useState([])
  const [leaves, setLeaves] = useState([])
  const [diaryForm, setDiaryForm] = useState({ subject: 'Mathematics', title: '', body: '', consentRequired: false })
  const [timetable, setTimetable] = useState([])
  const [freeSubs, setFreeSubs] = useState([])
  const [myKpi, setMyKpi] = useState(null)
  const [classKpis, setClassKpis] = useState([])
  const [blueprint, setBlueprint] = useState(null)
  const [bpMarks, setBpMarks] = useState(80)

  const loadBase = useCallback(async () => {
    try {
      if (can('ATTENDANCE_READ')) {
        const rawCls = (await attendanceApi.listClasses()) || []
        // Sort Grade 7A first (matching Demo default)
        const cls = [...rawCls].sort((a, b) => (b.label?.includes('7A') ? 1 : 0) - (a.label?.includes('7A') ? 1 : 0))
        setClasses(cls)
        const sid = sectionId || cls[0]?.id || ''
        if (sid && !sectionId) setSectionId(sid)
        if (sid) {
          const r = await attendanceApi.getRoster(sid)
          setRoster(r?.students || [])
        }
      }
      if (can('MARKS_READ')) {
        const [subList, tResp] = await Promise.all([
          setupApi.listSubjects().catch(() => []),
          setupApi.listExamTerms().catch(() => []),
        ])
        const tList = Array.isArray(tResp) ? tResp : (tResp?.terms || [])
        setSubjects(subList || [])
        setTerms(tList)
        if (!subjectId && subList?.[0]?.id) setSubjectId(subList[0].id)
        if (!termId && tList?.[0]?.id) setTermId(tList[0].id)
      }
    } catch (err) { fail(err) }
  }, [can, fail, sectionId, subjectId, termId])

  useEffect(() => { loadBase() }, [])

  useEffect(() => {
    if (activeTab === 'diary') {
      if (can('DIARY_READ')) portalApi.listDiary().then((d) => setDiary(d || [])).catch(() => {})
      if (can('LEAVE_DECIDE')) portalApi.listLeaves().then((l) => setLeaves(l || [])).catch(() => {})
    }
    if (activeTab === 'timetable' && sectionId && can('TIMETABLE_READ')) {
      sprint9Api.listSectionTimetable(sectionId).then((r) => setTimetable(r || [])).catch(() => {})
    }
    if (activeTab === 'subs' && can('TIMETABLE_READ')) {
      const today = new Date().toISOString().slice(0, 10)
      sprint9Api.findFreeSubstitutes(today, 'MON', 1, user?.id || '').then((r) => setFreeSubs(r || [])).catch(() => setFreeSubs([]))
    }
    if (activeTab === 'my-kpi' && user?.id && can('KPI_READ')) {
      sprint9Api.getTeacherKpi(user.id).then(setMyKpi).catch(() => setMyKpi(null))
    }
    if (activeTab === 'class-kpi' && sectionId && can('KPI_READ')) {
      sprint9Api.getSectionStudentKpis(sectionId).then((r) => setClassKpis(r || [])).catch(() => setClassKpis([]))
    }
  }, [activeTab, sectionId])

  const presentCount = roster.filter((s) => (s.status || 'P') === 'P').length
  const absentCount = roster.filter((s) => s.status === 'A').length
  const leaveCount = roster.filter((s) => s.status === 'L').length
  const livePct = roster.length ? Math.round(((presentCount + leaveCount) / roster.length) * 100) : 0
  const shownRoster = roster.filter((s) => attFilter === 'All' || (s.status || 'P') === attFilter)
  const selectedTermObj = terms.find((t) => t.id === termId)
  const isTermLocked = !!selectedTermObj?.locked

  const headerMap = {
    attendance: ['10-Sec Attendance', CheckSquare],
    diary: ['Diary & Leave Requests', BookOpen],
    marks: ['Marks Grid & NEP 2020 HPC', FileText],
    timetable: ['Weekly Period Timetable', CalendarDays],
    subs: ['Auto-Substitution', ArrowLeftRight],
    'my-kpi': ['My KPIs & Trend Coaching', Target],
    'class-kpi': ['My Classes Student KPIs', UserCheck],
  }
  const [title, Icon] = headerMap[activeTab] || headerMap.attendance

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2"><Icon className="h-5 w-5 text-indigo-700" /> {title}</h1>
        <p className="text-xs text-slate-500">Academics · Live PostgreSQL 16 + RLS · Switch sub-views from the collapsible left navigation</p>
      </div>

      {/* 1. ATTENDANCE */}
      {activeTab === 'attendance' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <div className="xl:col-span-8 rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <select value={sectionId} onChange={async (e) => { setSectionId(e.target.value); const r = await attendanceApi.getRoster(e.target.value); setRoster(r?.students || []) }} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-900">
                  {classes.map((c) => <option key={c.id} value={c.id}>{c.label} ({c.studentCount})</option>)}
                </select>
                {can('ATTENDANCE_WRITE') && (
                  <button
                    onClick={() => {
                      const kept = roster.filter((s) => s.status === 'L').length
                      setRoster((prev) => prev.map((s) => s.status === 'L' ? s : { ...s, status: 'P' }))
                      notify(kept > 0 ? `Marked Present — kept ${kept} on pre-approved leave (L).` : 'Marked all Present!')
                    }}
                    className="text-xs font-semibold text-indigo-700 hover:underline"
                  >
                    Mark All Present
                  </button>
                )}
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-800">
                <Wifi className="h-3.5 w-3.5" /> Live PG16
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 px-4 py-2.5 border-b border-slate-100 bg-white text-[11px]">
              {[['All', `All (${roster.length})`], ['P', `Present (${presentCount})`], ['A', `Absent (${absentCount})`], ['L', `On Leave (${leaveCount})`]].map(([k, lbl]) => (
                <button key={k} onClick={() => setAttFilter(k)} className={`rounded-full px-3 py-1 font-semibold border transition ${attFilter === k ? 'bg-indigo-700 text-white border-indigo-700' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'}`}>{lbl}</button>
              ))}
            </div>

            <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
              {shownRoster.map((s) => {
                const st = s.status || 'P'
                return (
                  <div key={s.id} className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 transition ${st === 'A' ? 'border-rose-200 bg-rose-50/40' : st === 'L' ? 'border-amber-200 bg-amber-50/40' : 'border-slate-200 bg-white hover:border-indigo-200'}`}>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{s.fullName}</p>
                      <p className="text-[11px] text-slate-500 truncate">{s.admissionNo}{s.guardianPhone ? ` · ${s.guardianPhone}` : ''}</p>
                    </div>
                    <div className="flex gap-1.5 shrink-0">
                      {[['P', 'bg-emerald-600 text-white border-emerald-600'], ['A', 'bg-rose-600 text-white border-rose-600'], ['L', 'bg-amber-500 text-white border-amber-500']].map(([code, cls]) => (
                        <button
                          key={code}
                          disabled={!can('ATTENDANCE_WRITE')}
                          onClick={() => setRoster((prev) => prev.map((x) => x.id === s.id ? { ...x, status: code } : x))}
                          className={`h-9 w-9 rounded-lg border text-xs font-bold transition disabled:opacity-60 ${st === code ? cls : 'border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100'}`}
                        >
                          {code}
                        </button>
                      ))}
                    </div>
                  </div>
                )
              })}
              {shownRoster.length === 0 && (
                <p className="col-span-2 py-6 text-center text-xs text-slate-400">No students in this filter right now.</p>
              )}
            </div>

            <div className="border-t border-slate-200 bg-slate-50 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-600"><strong className="text-rose-700">{absentCount} Absent</strong> · <strong className="text-amber-700">{leaveCount} On Leave</strong> · Live DB Outbox</p>
              {can('ATTENDANCE_WRITE') && (
                <button
                  onClick={async () => {
                    try {
                      const today = new Date().toISOString().slice(0, 10)
                      const res = await attendanceApi.submitRollCall(sectionId, today, roster.map((s) => ({ studentId: s.id, status: s.status || 'P' })))
                      notify(`Saved live: ${res.present} Present, ${res.absent} Absent, ${res.onLeave} Leave`)
                    } catch (e) { fail(e) }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-indigo-800 shadow-xs"
                >
                  <Send className="h-3.5 w-3.5" /> Submit &amp; Alert Parents
                </button>
              )}
            </div>
          </div>

          <div className="xl:col-span-4 space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 shadow-xs">
              <h2 className="text-sm font-bold text-slate-900">Today&apos;s Roll Summary</h2>
              <div className="grid grid-cols-2 gap-2.5 text-center">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3"><p className="text-2xl font-extrabold tabular-nums text-emerald-700">{presentCount}</p><p className="text-[10px] font-bold uppercase text-emerald-800">Present</p></div>
                <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-3"><p className="text-2xl font-extrabold tabular-nums text-rose-700">{absentCount}</p><p className="text-[10px] font-bold uppercase text-rose-800">Absent</p></div>
                <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3"><p className="text-2xl font-extrabold tabular-nums text-amber-700">{leaveCount}</p><p className="text-[10px] font-bold uppercase text-amber-800">On Leave</p></div>
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-3"><p className="text-2xl font-extrabold tabular-nums text-indigo-800">{roster.length ? `${livePct}%` : '—'}</p><p className="text-[10px] font-bold uppercase text-indigo-900">Accounted</p></div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. DIARY & LEAVE APPROVALS */}
      {activeTab === 'diary' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
          <div className="lg:col-span-7 space-y-4">
            {can('DIARY_WRITE') && (
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
                <h2 className="text-sm font-bold">Post Homework / Class Diary</h2>
                <div className="flex flex-wrap gap-2">
                  <select value={diaryForm.subject} onChange={(e) => setDiaryForm({ ...diaryForm, subject: e.target.value })} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold">
                    {['Mathematics', 'Science', 'English', 'Social Studies', 'Hindi', 'Notice'].map((s) => <option key={s}>{s}</option>)}
                  </select>
                  <input value={diaryForm.title} onChange={(e) => setDiaryForm({ ...diaryForm, title: e.target.value })} placeholder="Title" className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 min-w-[160px]" />
                </div>
                <textarea rows={3} value={diaryForm.body} onChange={(e) => setDiaryForm({ ...diaryForm, body: e.target.value })} placeholder="Detailed homework instructions (supports up to 5,000 chars)..." className="w-full rounded-lg border border-slate-300 p-2.5" />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-1.5 text-slate-600"><input type="checkbox" checked={diaryForm.consentRequired} onChange={(e) => setDiaryForm({ ...diaryForm, consentRequired: e.target.checked })} /> Require parent acknowledgement</label>
                  <button
                    onClick={async () => {
                      if (!diaryForm.title.trim()) return fail(new Error('Diary title is required.'))
                      try {
                        await portalApi.createDiary({ campusId: classes[0]?.campusId || campusId, audience: 'ALL_PARENTS', ...diaryForm, attachmentsJson: '[]' })
                        setDiaryForm({ ...diaryForm, title: '', body: '' })
                        notify('Diary published live!')
                        setDiary((await portalApi.listDiary()) || [])
                      } catch (e) { fail(e) }
                    }}
                    className="rounded-lg bg-indigo-700 text-white px-4 py-1.5 font-bold"
                  >
                    Publish Diary
                  </button>
                </div>
              </div>
            )}
            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
              <h3 className="font-bold">Recent Diary Entries ({diary.length})</h3>
              {diary.length === 0 ? <p className="text-slate-400">No diary entries posted yet.</p> : (
                <div className="divide-y">{diary.map((d) => <div key={d.id} className="py-2"><strong>{d.title}</strong> <span className="text-slate-400">· {d.subject}</span><p className="text-slate-600">{d.body}</p></div>)}</div>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-4 space-y-2.5 h-fit">
            <h2 className="text-sm font-bold">Student Leave Requests ({leaves.length})</h2>
            {leaves.length === 0 ? <p className="text-slate-400">No leave requests right now.</p> : (
              <div className="divide-y">{leaves.map((lv) => (
                <div key={lv.id} className="py-2 flex items-center justify-between gap-2">
                  <div><strong>{lv.studentName}</strong> <span className="text-slate-500">({lv.fromDate} → {lv.toDate})</span><p className="text-[11px] text-slate-600">{lv.reason} · <strong>{lv.status}</strong></p></div>
                  {can('LEAVE_DECIDE') && lv.status === 'PENDING' && (
                    <div className="flex gap-1 shrink-0">
                      <button onClick={async () => { try { await portalApi.decideLeave(lv.id, true); notify('Leave approved & synced as L!'); setLeaves(await portalApi.listLeaves()) } catch (e) { fail(e) } }} className="rounded bg-indigo-700 text-white px-2.5 py-1 font-bold">Approve</button>
                      <button onClick={async () => { try { await portalApi.decideLeave(lv.id, false); notify('Leave declined.'); setLeaves(await portalApi.listLeaves()) } catch (e) { fail(e) } }} className="rounded border px-2 py-1 font-semibold">Decline</button>
                    </div>
                  )}
                </div>
              ))}</div>
            )}
          </div>
        </div>
      )}

      {/* 3. MARKS GRID, AI DRAFT/UNDO & PAPER BLUEPRINT (MOCK-011) */}
      {activeTab === 'marks' && (
        <div className="space-y-4 text-xs">
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                <select value={sectionId} onChange={(e) => setSectionId(e.target.value)} className="rounded-lg border px-2.5 py-1.5 font-semibold">{classes.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select>
                <select value={termId} onChange={(e) => { setTermId(e.target.value); setMarksGrid(null) }} className="rounded-lg border px-2.5 py-1.5 font-semibold">{terms.map((t) => <option key={t.id} value={t.id}>{t.name}{t.locked ? ' (LOCKED)' : ''}</option>)}</select>
                <select value={subjectId} onChange={(e) => { setSubjectId(e.target.value); setMarksGrid(null) }} className="rounded-lg border px-2.5 py-1.5 font-semibold">{subjects.map((s) => <option key={s.id} value={s.id}>{s.name} (/{s.maxMarks})</option>)}</select>
                <button disabled={!termId || !subjectId || !sectionId} onClick={async () => { try { setMarksGrid(await academicsApi.getMarksGrid(termId, subjectId, sectionId)) } catch (e) { fail(e) } }} className="rounded-lg bg-slate-900 text-white px-3 py-1.5 font-bold disabled:bg-slate-300 disabled:cursor-not-allowed">Load Grid</button>
                {can('MARKS_WRITE') && marksGrid && !isTermLocked && (
                  <button onClick={async () => { try { const r = await academicsApi.upsertMarks({ examTermId: termId, subjectId, entries: marksGrid.rows.map((x) => ({ studentId: x.studentId, score: Number(x.score ?? 0), remark: x.remark || '', attachmentsJson: '[]' })) }); notify(`Saved ${r.savedCount} mark(s)!`); setMarksGrid(await academicsApi.getMarksGrid(termId, subjectId, sectionId)) } catch (e) { fail(e) } }} className="rounded-lg bg-emerald-700 text-white px-3 py-1.5 font-bold">Save Marks</button>
                )}
                {isTermLocked && (
                  <span className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 font-bold text-amber-900"><Lock className="h-3.5 w-3.5" /> {selectedTermObj?.name} Locked</span>
                )}
              </div>
            </div>
            {lastDraft && (
              <div className="rounded-lg border border-indigo-200 bg-indigo-50 p-3 space-y-2">
                <p><strong>AI Draft ({lastDraft.providerName}, Zero-PII):</strong> {lastDraft.draftText}</p>
                <div className="flex gap-2">
                  <button onClick={async () => { try { await academicsApi.applyAiRemark(lastDraft.id); notify('Applied & signed off!'); setMarksGrid(await academicsApi.getMarksGrid(termId, subjectId, sectionId)) } catch (e) { fail(e) } }} className="rounded bg-indigo-700 text-white px-3 py-1 font-bold">Apply &amp; Sign Off</button>
                  <button onClick={async () => { try { await academicsApi.undoAiRemark(lastDraft.id); notify('Undone!'); setLastDraft(null); setMarksGrid(await academicsApi.getMarksGrid(termId, subjectId, sectionId)) } catch (e) { fail(e) } }} className="rounded border bg-white px-3 py-1 font-semibold inline-flex items-center gap-1"><Undo2 className="h-3 w-3" /> Undo</button>
                </div>
              </div>
            )}
            {marksGrid && (
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-y text-[10.5px] uppercase text-slate-500"><tr><th className="p-2">Student</th><th className="p-2">Score /{marksGrid.maxMarks}</th><th className="p-2">Grade</th><th className="p-2">Remark</th><th className="p-2">AI</th></tr></thead>
                <tbody className="divide-y">
                  {marksGrid.rows.map((r) => (
                    <tr key={r.studentId}>
                      <td className="p-2 font-semibold">{r.studentName}</td>
                      <td className="p-2"><input type="number" disabled={isTermLocked || !can('MARKS_WRITE')} value={r.score ?? ''} onChange={(e) => setMarksGrid((g) => ({ ...g, rows: g.rows.map((x) => x.studentId === r.studentId ? { ...x, score: e.target.value } : x) }))} className="w-20 rounded border px-2 py-1 disabled:bg-slate-100 disabled:text-slate-500" /></td>
                      <td className="p-2 font-bold text-indigo-700">{r.grade || '—'}</td>
                      <td className="p-2"><input disabled={isTermLocked || !can('MARKS_WRITE')} value={r.remark || ''} onChange={(e) => setMarksGrid((g) => ({ ...g, rows: g.rows.map((x) => x.studentId === r.studentId ? { ...x, remark: e.target.value } : x) }))} className="w-full rounded border px-2 py-1 disabled:bg-slate-100 disabled:text-slate-500" /></td>
                      <td className="p-2">{can('AI_REMARK_DRAFT') && !isTermLocked && <button onClick={async () => { try { setLastDraft(await academicsApi.draftAiRemark({ examTermId: termId, subjectId, studentId: r.studentId })); notify('Zero-PII draft ready!') } catch (e) { fail(e) } }} className="rounded bg-indigo-50 border border-indigo-200 px-2 py-1 font-bold text-indigo-800 inline-flex items-center gap-1"><Sparkles className="h-3 w-3" /> Draft</button>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {can('AI_INSIGHTS') && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold flex items-center gap-1.5"><ClipboardList className="h-4 w-4 text-indigo-700" /> AI Question-Paper Blueprint (MOCK-011)</h2>
                <div className="flex gap-2">
                  <input type="number" min="20" max="100" value={bpMarks} onChange={(e) => setBpMarks(Number(e.target.value))} className="w-20 rounded border bg-white px-2 py-1" />
                  <button
                    onClick={async () => {
                      try {
                        const res = await enterpriseAiApi.generateQuestionPaper({ board: 'CBSE', grade: '7', subject: 'Mathematics', totalMarks: bpMarks })
                        setBlueprint(res)
                        notify(`Generated ${res.totalMarks}-mark blueprint (${res.provider})`)
                      } catch (e) { fail(e) }
                    }}
                    className="rounded bg-indigo-700 text-white px-3 py-1 font-bold"
                  >
                    Generate Blueprint
                  </button>
                </div>
              </div>
              {blueprint && Array.isArray(blueprint.sections) && (
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold text-indigo-900">{blueprint.board} · Grade {blueprint.grade} · {blueprint.subject} · Total <strong>{blueprint.totalMarks} marks</strong></p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                    {blueprint.sections.map((sec) => (
                      <div key={sec.title} className="rounded-lg border bg-white p-2.5"><p className="font-bold text-slate-900">{sec.title}</p><p className="text-lg font-extrabold text-indigo-700 tabular-nums">{sec.marks} marks</p><p className="text-[10px] text-slate-500">{sec.bloomFocus}</p></div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 4. TIMETABLE */}
      {activeTab === 'timetable' && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <p className="font-bold">Weekly Period Slots ({timetable.length})</p>
            <select value={sectionId} onChange={(e) => setSectionId(e.target.value)} className="rounded border px-2.5 py-1 font-semibold">{classes.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select>
          </div>
          {timetable.length === 0 ? <p className="text-slate-400">No clash-free timetable slots assigned yet for this class.</p> : (
            <div className="divide-y">{timetable.map((s, i) => <div key={s.id || i} className="py-1.5 flex justify-between"><span><strong>{s.dayOfWeek} P{s.periodNo}</strong> · {s.subjectName || s.subjectCode}</span><span className="text-slate-500">{s.teacherName || ''}</span></div>)}</div>
          )}
        </div>
      )}

      {/* 5. AUTO-SUBSTITUTION */}
      {activeTab === 'subs' && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2 text-xs">
          <p className="font-bold">Available Free Substitutes Today ({freeSubs.length})</p>
          {freeSubs.length === 0 ? <p className="text-slate-400">No substitution conflicts pending for Period 1 today.</p> : (
            <div className="divide-y">{freeSubs.map((t, i) => <div key={t.id || i} className="py-1.5">{t.fullName || t.name}</div>)}</div>
          )}
        </div>
      )}

      {/* 6. MY KPIs (Visual 3-Horizon Cards — zero raw JSON!) */}
      {activeTab === 'my-kpi' && (
        <KpiHorizonCards data={myKpi} />
      )}

      {/* 7. CLASS STUDENT KPIs */}
      {activeTab === 'class-kpi' && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs space-y-2">
          <div className="flex items-center justify-between">
            <p className="font-bold">Class Student KPIs ({classKpis.length})</p>
            <select value={sectionId} onChange={(e) => setSectionId(e.target.value)} className="rounded border px-2.5 py-1 font-semibold">{classes.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select>
          </div>
          {classKpis.length === 0 ? <p className="text-slate-400">No class KPI records yet.</p> : (
            <div className="divide-y">{classKpis.map((k, i) => <div key={k.studentId || i} className="py-1.5 flex justify-between"><strong>{k.studentName}</strong><span>Att {k.attendancePct ?? '—'}% · Avg {k.avgScorePct ?? '—'}%</span></div>)}</div>
          )}
        </div>
      )}
    </div>
  )
}
