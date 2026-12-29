import React, { useState, useEffect, useCallback } from 'react'
import {
  CheckSquare, BookOpen, FileText, CalendarDays, ArrowLeftRight, Target, UserCheck,
  Send, Sparkles, Undo2, Wifi, WifiOff, ClipboardList, Lock, Moon, CheckCircle2, Plus, LayoutDashboard, Paperclip
} from 'lucide-react'
import { attendanceApi } from '../../api/client'
import { saveQueuedRollCall, listQueuedRollCalls, clearQueuedRollCall } from '../../api/offlineQueue'
import { setupApi } from '../../api/setupApi'
import { portalApi } from '../../api/portalApi'
import { academicsApi } from '../../api/academicsApi'
import { sprint9Api } from '../../api/sprint9Api'
import { enterpriseAiApi } from '../../api/enterpriseAiApi'
import RichTextEditor, { FormattedText } from '../RichTextEditor'
import AttachmentPicker, { AttachmentChips, DEFAULT_ACCEPT_EXT } from '../AttachmentPicker'
import DirectMessagesPanel from './DirectMessagesPanel'
import { TeacherMyDayPanel, TeacherMySchedulePanel, DiaryDetailDrawer } from './TeacherWorkspacePanels'
import LiveTeacherKpiPanel from './LiveTeacherKpiPanel'
import { maskPhone, sortSectionsNaturally, formatSectionLabel, DEFAULT_TZ_LABEL, getTodayIstIso } from '../../utils/formatters'

const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']
const PERIODS = [1, 2, 3, 4, 5]
const PERIOD_TIMINGS = {
  1: '08:30–09:15',
  2: '09:15–10:00',
  3: '10:15–11:00',
  4: '11:00–11:45',
  5: '11:45–12:30',
}
const previewGrade = (score, max = 100) => {
  if (score === '' || score == null) return '—'
  const pct = (Number(score) / Math.max(1, Number(max))) * 100
  if (pct >= 91) return 'A1'
  if (pct >= 81) return 'A2'
  if (pct >= 71) return 'B1'
  if (pct >= 61) return 'B2'
  if (pct >= 51) return 'C1'
  if (pct >= 41) return 'C2'
  if (pct >= 33) return 'D'
  return 'E'
}
const dayCodeForDate = (dateStr) => {
  const idx = new Date(`${dateStr}T00:00:00`).getDay()
  return ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'][idx] || 'MON'
}
const getMondayIso = (dateStr) => {
  const d = new Date(`${dateStr}T00:00:00Z`)
  const day = d.getUTCDay()
  const diff = day === 0 ? -6 : 1 - day
  d.setUTCDate(d.getUTCDate() + diff)
  return d.toISOString().slice(0, 10)
}
const shiftIsoDays = (dateStr, delta) => {
  const d = new Date(`${dateStr}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + delta)
  return d.toISOString().slice(0, 10)
}

export function KpiHorizonCards({ data, campusId, notify, fail, onGoalsChanged }) {
  return (
    <LiveTeacherKpiPanel
      mode="self"
      data={data}
      campusId={campusId}
      notify={notify}
      fail={fail}
      onGoalsChanged={onGoalsChanged}
    />
  )
}

export default function LiveAcademicsViews({ activeTab = 'attendance', user, campusId, can, notify, fail, onNavigate, initialSectionId }) {
  const [classes, setClasses] = useState([])
  const [sectionId, setSectionId] = useState('')
  const [attDate, setAttDate] = useState(() => getTodayIstIso())
  const [attBusy, setAttBusy] = useState(false)
  const [diaryBusy, setDiaryBusy] = useState(false)
  const [roster, setRoster] = useState([])
  const [attFilter, setAttFilter] = useState('All')
  const [offlineMode, setOfflineMode] = useState(false)
  const [queuedCount, setQueuedCount] = useState(0)

  useEffect(() => {
    if (initialSectionId) setSectionId(initialSectionId)
  }, [initialSectionId])

  useEffect(() => {
    listQueuedRollCalls().then((items) => setQueuedCount(items.length)).catch(() => {})
  }, [])
  const [subjects, setSubjects] = useState([])
  const [terms, setTerms] = useState([])
  const [termId, setTermId] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const [marksGrid, setMarksGrid] = useState(null)
  const [lastDraft, setLastDraft] = useState(null)
  const [diary, setDiary] = useState([])
  const [diaryLimit, setDiaryLimit] = useState(10)
  const [expandedDiaryIds, setExpandedDiaryIds] = useState({})
  const [selectedDiaryId, setSelectedDiaryId] = useState(null)
  const [revokeTargetId, setRevokeTargetId] = useState(null)
  const [revokeReason, setRevokeReason] = useState('')
  const [leaves, setLeaves] = useState([])
  const [diaryForm, setDiaryForm] = useState({ grade: 'All', subject: 'Mathematics', title: '', body: '', dueDate: '', consentRequired: false })
  const [diaryFiles, setDiaryFiles] = useState([])
  const [timetable, setTimetable] = useState([])
  const [weekStart, setWeekStart] = useState(() => getMondayIso(getTodayIstIso()))
  const [useBaselineTt, setUseBaselineTt] = useState(false)
  const [myOnlyTimetable, setMyOnlyTimetable] = useState(false)
  const [marksPasteOpen, setMarksPasteOpen] = useState(false)
  const [marksPasteText, setMarksPasteText] = useState('')
  const [teachers, setTeachers] = useState([])
  const [subQuery, setSubQuery] = useState(() => {
    const today = getTodayIstIso()
    const d = dayCodeForDate(today)
    return { date: today, day: d === 'SUN' ? 'MON' : d, periodNo: 1, absentTeacherId: user?.id || '' }
  })
  const [freeSubs, setFreeSubs] = useState([])
  const [myKpi, setMyKpi] = useState(null)
  const [classKpis, setClassKpis] = useState([])
  const [kpiSectionFilter, setKpiSectionFilter] = useState('ALL')
  const [blueprint, setBlueprint] = useState(null)
  const [bpMarks, setBpMarks] = useState(80)
  const [student360, setStudent360] = useState(null)
  const [kpiError, setKpiError] = useState('')

  useEffect(() => {
    if (!student360) return undefined
    const onKey = (e) => { if (e.key === 'Escape') setStudent360(null) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [student360])

  const loadBase = useCallback(async () => {
    try {
      if (can('ATTENDANCE_READ')) {
        const rawCls = (await attendanceApi.listClasses()) || []
        const cls = sortSectionsNaturally(rawCls)
        const preferredCls = [...cls].sort((a, b) => (b.label?.includes('7A') ? 1 : 0) - (a.label?.includes('7A') ? 1 : 0))
        setClasses(cls)
        const sid = sectionId || preferredCls[0]?.id || ''
        if (sid && !sectionId) setSectionId(sid)
        if (sid) {
          const r = await attendanceApi.getRoster(sid, attDate)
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
      if (can('LEAVE_DECIDE')) {
        portalApi.listLeaves().then((l) => setLeaves(l || [])).catch(() => {})
      }
      if (can('TIMETABLE_READ')) {
        sprint9Api.listTeachers().then((t) => {
          setTeachers(t || [])
          if (!subQuery.absentTeacherId && t?.[0]?.id) setSubQuery((p) => ({ ...p, absentTeacherId: t[0].id }))
        }).catch(() => {})
      }
    } catch (err) { fail(err) }
  }, [can, fail, sectionId, subjectId, termId])

  useEffect(() => { loadBase() }, [])

  useEffect(() => {
    if (activeTab === 'attendance' && sectionId && can('ATTENDANCE_READ')) {
      let cancelled = false
      setRoster([])
      attendanceApi.getRoster(sectionId, attDate)
        .then((r) => { if (!cancelled) setRoster(r?.students || []) })
        .catch((err) => { if (!cancelled) fail(err) })
      return () => { cancelled = true }
    }
    if (activeTab === 'diary' && can('DIARY_READ')) portalApi.listDiary(diaryLimit, 0).then((d) => setDiary(d || [])).catch(() => {})
    if (activeTab === 'timetable' && sectionId && can('TIMETABLE_READ')) {
      sprint9Api.listSectionTimetable(sectionId, useBaselineTt ? '' : weekStart).then((r) => setTimetable(r || [])).catch(() => {})
    }
    if (activeTab === 'subs' && can('TIMETABLE_READ') && subQuery.absentTeacherId) {
      sprint9Api.findFreeSubstitutes(subQuery.date, subQuery.day, subQuery.periodNo, subQuery.absentTeacherId, sectionId, subjectId)
        .then((r) => setFreeSubs(r || [])).catch(() => setFreeSubs([]))
    }
    if (activeTab === 'my-kpi' && user?.id && can('KPI_READ')) {
      sprint9Api.getTeacherKpi(user.id).then(setMyKpi).catch(() => setMyKpi(null))
    }
    if (activeTab === 'class-kpi' && can('KPI_READ')) {
      setKpiError('')
      sprint9Api.getMyClassesStudentKpis()
        .then((r) => setClassKpis(r || []))
        .catch((err) => { setClassKpis([]); setKpiError(err?.message || 'Access restricted to your assigned class sections.') })
      if (user?.id) sprint9Api.getTeacherKpi(user.id).then(setMyKpi).catch(() => {})
    }
  }, [activeTab, sectionId, attDate, weekStart, useBaselineTt])

  const presentCount = roster.filter((s) => (s.status || 'P') === 'P').length
  const absentCount = roster.filter((s) => s.status === 'A').length
  const leaveCount = roster.filter((s) => s.status === 'L').length
  const absentStudents = roster.filter((s) => s.status === 'A')
  const pendingLeaves = leaves.filter((l) => l.status === 'PENDING')
  const livePct = roster.length ? Math.round(((presentCount + leaveCount) / roster.length) * 100) : 0
  const shownRoster = roster.filter((s) => attFilter === 'All' || (s.status || 'P') === attFilter)
  const selectedTermObj = terms.find((t) => t.id === termId)
  const isTermLocked = !!selectedTermObj?.locked

  const headerMap = {
    'my-day': ['My Day', LayoutDashboard],
    'my-schedule': ['My Teaching Schedule', CalendarDays],
    attendance: ['10-Sec Attendance', CheckSquare],
    diary: ['Diary & Leave Requests', BookOpen],
    marks: ['Marks Grid & NEP 2020 HPC', FileText],
    timetable: ['Weekly Period Timetable', CalendarDays],
    subs: ['Auto-Substitution', ArrowLeftRight],
    'my-kpi': ['My KPIs & Trend Coaching', Target],
    'class-kpi': ['My Classes Student KPIs', UserCheck],
  }
  const [title, Icon] = headerMap[activeTab] || headerMap.attendance

  const handleSubmitAtt = async () => {
    if (attBusy) return
    const items = roster.map((s) => ({ studentId: s.id, status: s.status || 'P' }))
    setAttBusy(true)
    try {
      if (offlineMode) {
        await saveQueuedRollCall(`${user?.tenantId || 'live'}:${sectionId}:${attDate}`, attDate, { sectionId, items })
        const all = await listQueuedRollCalls()
        setQueuedCount(all.length)
        notify(`Saved offline (${all.length} batch waiting). Reconnect to sync.`)
        return
      }
      const res = await attendanceApi.submitRollCall(sectionId, attDate, items)
      notify(`Saved for ${attDate}: ${res.present} Present, ${res.absent} Absent, ${res.onLeave} Leave`)
    } catch (e) { fail(e) } finally { setAttBusy(false) }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2"><Icon className="h-5 w-5 text-indigo-700" /> {title}</h1>
        <p className="text-xs text-slate-500">Academics · Daily classroom workspace · Switch sub-views from the left menu</p>
      </div>

      {/* 0. MY DAY & MY TEACHING SCHEDULE (Sprint Fix 2: QLV2-162, QLV2-165) */}
      {activeTab === 'my-day' && (
        <TeacherMyDayPanel onNavigate={onNavigate} fail={fail} />
      )}
      {activeTab === 'my-schedule' && (
        <TeacherMySchedulePanel onNavigate={onNavigate} fail={fail} />
      )}

      {/* 1. ATTENDANCE */}
      {activeTab === 'attendance' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <div className="xl:col-span-8 rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <select value={sectionId} onChange={(e) => { setSectionId(e.target.value) }} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-900">
                  {classes.map((c) => <option key={c.id} value={c.id}>{formatSectionLabel(c.label)} ({c.studentCount})</option>)}
                </select>
                <input
                  type="date"
                  aria-label="Attendance date"
                  value={attDate}
                  onChange={async (e) => {
                    const nextDate = e.target.value
                    setAttDate(nextDate)
                    if (sectionId) {
                      try { const r = await attendanceApi.getRoster(sectionId, nextDate); setRoster(r?.students || []) } catch (err) { fail(err) }
                    }
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                />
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
              <button
                onClick={async () => {
                  const next = !offlineMode
                  setOfflineMode(next)
                  if (!next && queuedCount > 0) {
                    try {
                      const queued = await listQueuedRollCalls()
                      for (const batch of queued) {
                        const sec = batch.items?.sectionId || sectionId
                        const rows = batch.items?.items || batch.items || []
                        await attendanceApi.submitRollCall(sec, batch.date, rows)
                        await clearQueuedRollCall(batch.sectionKey)
                      }
                      const rem = await listQueuedRollCalls()
                      setQueuedCount(rem.length)
                      notify(`Synced ${queued.length} queued offline roll-call batch(es)!`)
                    } catch (e) { fail(e) }
                  }
                }}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition ${offlineMode ? 'bg-amber-50 border-amber-300 text-amber-800' : 'bg-emerald-50 border-emerald-200 text-emerald-800'}`}
              >
                {offlineMode ? <><WifiOff className="h-3.5 w-3.5" /> Offline Sim ON{queuedCount ? ` (${queuedCount})` : ''}</> : <><Wifi className="h-3.5 w-3.5" /> Online · Synced</>}
              </button>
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
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="h-8 w-8 shrink-0 rounded-full bg-indigo-100 text-indigo-800 flex items-center justify-center text-[11px] font-bold">
                        {(s.fullName || '?').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <button type="button" onClick={() => setStudent360({ ...s, sectionLabel: classes.find((c) => c.id === sectionId)?.label })} className="text-sm font-semibold text-slate-900 hover:text-indigo-700 hover:underline truncate block text-left">{s.fullName}</button>
                        <p className="text-[11px] text-slate-500 truncate">{s.admissionNo}{s.guardianPhone ? ` · ${maskPhone(s.guardianPhone)}` : ''}</p>
                      </div>
                    </div>
                    <div className="flex gap-1.5 shrink-0">
                      {[['P', 'bg-emerald-600 text-white border-emerald-600'], ['A', 'bg-rose-600 text-white border-rose-600'], ['L', 'bg-amber-500 text-white border-amber-500']].map(([code, cls]) => (
                        <button
                          key={code}
                          disabled={!can('ATTENDANCE_WRITE')}
                          onClick={() => setRoster((prev) => prev.map((x) => x.id === s.id ? { ...x, status: code } : x))}
                          className={`h-9 w-9 rounded-lg border text-xs font-bold transition disabled:opacity-60 ${st === code ? cls : code === 'A' ? 'border-rose-200 bg-rose-50/40 text-rose-600 hover:bg-rose-50' : 'border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100'}`}
                        >
                          {code}
                        </button>
                      ))}
                    </div>
                  </div>
                )
              })}
              {shownRoster.length === 0 && <p className="col-span-2 py-6 text-center text-xs text-slate-400">No students in this filter right now.</p>}
            </div>

            <div className="border-t border-slate-200 bg-slate-50 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-600"><strong className="text-rose-700">{absentCount} Absent</strong> · <strong className="text-amber-700">{leaveCount} On Leave</strong> · Parent alerts queued on save</p>
              {can('ATTENDANCE_WRITE') && (
                <button disabled={attBusy} onClick={handleSubmitAtt} className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-indigo-800 shadow-xs disabled:opacity-50">
                  <Send className="h-3.5 w-3.5" /> {attBusy ? 'Saving…' : (offlineMode ? 'Save Offline' : 'Submit & Alert Parents')}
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

            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2 shadow-xs text-xs">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">WhatsApp Absent Alerts Queue</h3>
              {absentStudents.length === 0 ? (
                <div className="rounded-xl border border-dashed border-emerald-200 bg-emerald-50/50 p-3 text-center text-emerald-800 font-medium">
                  <CheckCircle2 className="h-4 w-4 mx-auto mb-1 text-emerald-600" />
                  Zero absentees marked — no alerts queued!
                </div>
              ) : absentStudents.map((s) => (
                <div key={s.id} className="flex justify-between gap-2 rounded-lg border border-rose-200 bg-rose-50/50 px-3 py-1.5">
                  <span className="font-semibold text-rose-900">{s.fullName}</span>
                  <span className="font-mono text-[10px] text-rose-700">{s.guardianPhone ? maskPhone(s.guardianPhone) : 'WA Outbox Ready'}</span>
                </div>
              ))}
            </div>

            {can('LEAVE_DECIDE') && (
              <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2 shadow-xs text-xs">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Leave Requests Pending ({pendingLeaves.length})</h3>
                {pendingLeaves.length === 0 ? (
                  <p className="text-slate-500">No pending parent leave requests for today.</p>
                ) : pendingLeaves.map((lv) => (
                  <div key={lv.id} className="rounded-lg border border-amber-200 bg-amber-50/50 p-2.5 space-y-1.5">
                    <p className="font-semibold text-slate-900">{lv.studentName} · {lv.fromDate}</p>
                    <p className="text-[11px] text-slate-600">{lv.reason}</p>
                    <div className="flex gap-1.5">
                      <button onClick={async () => { try { await portalApi.decideLeave(lv.id, true); notify('Approved & synced as L!'); setLeaves(await portalApi.listLeaves()) } catch (e) { fail(e) } }} className="flex-1 rounded bg-emerald-600 py-1 text-[10px] font-bold text-white">Approve (L)</button>
                      <button onClick={async () => { try { await portalApi.decideLeave(lv.id, false); notify('Declined.'); setLeaves(await portalApi.listLeaves()) } catch (e) { fail(e) } }} className="flex-1 rounded border bg-white py-1 text-[10px] font-semibold">Decline</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. DIARY & LEAVE APPROVALS (with RichTextEditor + AttachmentPicker + Quiet Hours!) */}
      {activeTab === 'diary' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-100 px-3.5 py-2 text-slate-700">
              <Moon className="h-4 w-4 text-indigo-600 shrink-0" />
              <span><strong>Teacher Quiet Hours Active (6:00 PM – 8:00 AM {DEFAULT_TZ_LABEL}):</strong> Personal number hidden; parent replies queued till morning.</span>
            </div>
            {can('DIARY_WRITE') && (
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold flex items-center gap-2"><BookOpen className="h-4 w-4 text-indigo-600" /> Post Homework / Class Diary</h2>
                  <span className="text-[10px] font-semibold text-slate-400">Rich Formatting + 10 MB Attachments</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <select value={diaryForm.grade} onChange={(e) => setDiaryForm({ ...diaryForm, grade: e.target.value })} className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold">
                    <option value="All">All My Classes</option>
                    {classes.map((c) => <option key={c.id} value={c.label}>{formatSectionLabel(c.label)}</option>)}
                  </select>
                  <select value={diaryForm.subject} onChange={(e) => setDiaryForm({ ...diaryForm, subject: e.target.value })} className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold">
                    {['Mathematics', 'Science', 'English', 'Social Studies', 'Hindi', 'Notice'].map((s) => <option key={s}>{s}</option>)}
                  </select>
                  <input maxLength={160} value={diaryForm.title} onChange={(e) => setDiaryForm({ ...diaryForm, title: e.target.value })} placeholder="Title (e.g. Ch.5 Worksheet)" className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 min-w-[180px]" />
                  <input type="date" min={getTodayIstIso()} aria-label="Due date" value={diaryForm.dueDate} onChange={(e) => setDiaryForm({ ...diaryForm, dueDate: e.target.value })} title="Homework due date (today or future)" className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5" />
                </div>
                <div className="flex justify-end text-[10px] text-slate-400">
                  <span>Title: {diaryForm.title.length}/160 · Body: {diaryForm.body.length}/5000</span>
                </div>
                <RichTextEditor value={diaryForm.body} onChange={(v) => setDiaryForm({ ...diaryForm, body: v.slice(0, 5000) })} rows={4} placeholder={'## Instructions\n- Solve **Q1 to Q5** in your fair notebook'} />
                <AttachmentPicker files={diaryFiles} onChange={setDiaryFiles} label="Attach Worksheet / Notes" sampleLabel="worksheet.pdf" accept={DEFAULT_ACCEPT_EXT} />
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
                  <label className="inline-flex items-center gap-1.5 text-slate-600"><input type="checkbox" checked={diaryForm.consentRequired} onChange={(e) => setDiaryForm({ ...diaryForm, consentRequired: e.target.checked })} /> Require parent acknowledgement</label>
                  <button
                    disabled={diaryBusy}
                    onClick={async () => {
                      if (diaryBusy) return
                      if (!diaryForm.title.trim()) return fail(new Error('Diary title is required.'))
                      const todayIso = getTodayIstIso()
                      if (diaryForm.dueDate && diaryForm.dueDate < todayIso) {
                        return fail(new Error(`Homework due date cannot be in the past (earliest allowed: ${todayIso}).`))
                      }
                      const selectedCls = diaryForm.grade !== 'All'
                        ? classes.find((c) => c.label === diaryForm.grade)
                        : null
                      if (diaryForm.grade !== 'All' && !selectedCls) {
                        return fail(new Error('Selected class section could not be resolved.'))
                      }
                      setDiaryBusy(true)
                      try {
                        const targetCampus = selectedCls?.campusId || classes[0]?.campusId || campusId
                        const ownerRef = `diary-${Date.now()}`
                        const uploadedMeta = []
                        for (const f of diaryFiles) {
                          if (f._rawFile) {
                            const pre = await portalApi.presignUpload({
                              module: 'DIARY',
                              ownerRef,
                              campusId: targetCampus,
                              fileName: f.name,
                              sizeBytes: f._rawFile.size,
                            })
                            const putRes = await fetch(pre.uploadUrl, {
                              method: 'PUT',
                              headers: { 'Content-Type': pre.contentType || f.type || 'application/octet-stream' },
                              body: f._rawFile,
                            })
                            if (!putRes.ok) throw new Error(`Upload failed for ${f.name} (HTTP ${putRes.status})`)
                            await portalApi.completeUpload(pre.attachmentId)
                            uploadedMeta.push({ attachmentId: pre.attachmentId, name: f.name, sizeKB: f.sizeKB, sizeBytes: f.sizeBytes, type: f.type })
                          } else {
                            uploadedMeta.push({ name: f.name, sizeKB: f.sizeKB, sizeBytes: f.sizeBytes || f.sizeKB * 1024, type: f.type })
                          }
                        }
                        await portalApi.createDiary({
                          campusId: targetCampus,
                          audience: selectedCls ? 'GRADE_SECTION' : 'ALL_PARENTS',
                          classSectionId: selectedCls ? selectedCls.id : null,
                          subject: diaryForm.subject,
                          title: diaryForm.title.trim(),
                          bodyMarkdown: diaryForm.body,
                          attachmentsJson: JSON.stringify(uploadedMeta),
                          consentRequired: diaryForm.consentRequired,
                          dueDate: diaryForm.dueDate || null,
                        })
                        setDiaryForm({ ...diaryForm, title: '', body: '', dueDate: '' }); setDiaryFiles([])
                        notify(selectedCls ? `Diary published to ${formatSectionLabel(selectedCls.label)}!` : 'Diary published live!')
                        setDiary((await portalApi.listDiary(diaryLimit, 0)) || [])
                      } catch (e) { fail(e) } finally { setDiaryBusy(false) }
                    }}
                    className="rounded-lg bg-indigo-700 text-white px-4 py-1.5 font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" /> {diaryBusy ? 'Publishing…' : 'Publish Diary'}
                  </button>
                </div>
              </div>
            )}
            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="font-bold">Recent Diary Entries ({diary.length})</h3>
                <span className="text-[10px] text-slate-400">Showing up to {diaryLimit} latest</span>
              </div>
              {diary.length === 0 ? <p className="text-slate-400">No diary entries posted yet.</p> : (
                <div className="divide-y">{diary.map((d) => {
                  const expanded = !!expandedDiaryIds[d.id]
                  const rawBody = d.bodyMarkdown || d.body || ''
                  const isLong = rawBody.length > 220
                  const dStatus = String(d.status || 'PUBLISHED').toUpperCase()
                  const dBadge = dStatus === 'WITHDRAWN'
                    ? 'bg-slate-100 text-slate-600 border-slate-300'
                    : dStatus === 'UPDATED'
                      ? 'bg-indigo-50 text-indigo-800 border-indigo-200'
                      : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  let attCount = 0
                  try { attCount = JSON.parse(d.attachmentsJson || '[]').length } catch { attCount = 0 }
                  return (
                    <div
                      key={d.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setSelectedDiaryId(d.id)}
                      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedDiaryId(d.id) } }}
                      className="py-2.5 px-2 -mx-2 rounded-lg space-y-1 cursor-pointer hover:bg-indigo-50/40 transition"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <strong className={`truncate max-w-[260px] ${dStatus === 'WITHDRAWN' ? 'line-through text-slate-500' : 'text-slate-900'}`} title={d.title}>{d.title}</strong>
                          <span className={`rounded-full border px-1.5 py-0.5 text-[9.5px] font-bold shrink-0 ${dBadge}`}>{dStatus}</span>
                          {(d.revisionNo || 1) > 1 && <span className="text-[9.5px] font-semibold text-slate-400">v{d.revisionNo}</span>}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {d.dueDate && <span className="rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-800">Due: {d.dueDate}</span>}
                          <span className="text-[10px] text-slate-400">{d.subject}</span>
                        </div>
                      </div>
                      <div className={expanded ? '' : 'line-clamp-3'}>
                        <FormattedText text={rawBody} />
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[10px] text-slate-500">
                        <div className="flex items-center gap-2">
                          {attCount > 0 && <span className="inline-flex items-center gap-0.5 font-medium text-indigo-700"><Paperclip className="h-3 w-3" /> {attCount}</span>}
                          <span>{d.ackCount || 0} ack</span>
                          {isLong && (
                            <button type="button" onClick={(e) => { e.stopPropagation(); setExpandedDiaryIds((p) => ({ ...p, [d.id]: !expanded })) }} className="font-bold text-indigo-700 hover:underline">
                              {expanded ? 'Show less' : 'Read more'}
                            </button>
                          )}
                        </div>
                        <span className="font-bold text-indigo-700">View details →</span>
                      </div>
                    </div>
                  )
                })}</div>
              )}
              {diary.length >= diaryLimit && diaryLimit < 100 && (
                <div className="pt-2 flex justify-center gap-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={async () => {
                      const next = Math.min(100, diaryLimit + 15)
                      setDiaryLimit(next)
                      try { setDiary((await portalApi.listDiary(next, 0)) || []) } catch (e) { fail(e) }
                    }}
                    className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1 text-[11px] font-bold text-indigo-800 hover:bg-indigo-100"
                  >
                    Load More / View All
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4 h-fit">
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
            <h2 className="text-sm font-bold">Student Leave Requests ({leaves.length})</h2>
            {leaves.length === 0 ? <p className="text-slate-400">No leave requests right now.</p> : (
              <div className="divide-y">{leaves.map((lv) => {
                const st = String(lv.status || 'PENDING').toUpperCase()
                const badgeCls = st === 'APPROVED'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : st === 'DECLINED' || st === 'REJECTED'
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : st === 'WITHDRAWN' || st === 'CANCELLED' || st === 'REVOKED'
                      ? 'bg-slate-100 text-slate-600 border-slate-300'
                      : 'bg-amber-50 text-amber-800 border-amber-200'
                return (
                <div key={lv.id} className="py-2 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <strong className="truncate max-w-[160px]" title={lv.studentName}>{lv.studentName}</strong>
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${badgeCls}`}>{st}</span>
                      </div>
                      <p className="text-[10.5px] text-slate-500">{lv.fromDate} → {lv.toDate}</p>
                      <p className="text-[11px] text-slate-600 truncate max-w-[240px]" title={lv.reason}>{lv.reason}</p>
                      {lv.revokeReason && <p className="text-[10px] text-slate-500 italic">Revoked: {lv.revokeReason}</p>}
                    </div>
                    {can('LEAVE_DECIDE') && lv.status === 'PENDING' && (
                      <div className="flex gap-1 shrink-0">
                        <button onClick={async () => { try { await portalApi.decideLeave(lv.id, true); notify('Leave approved & synced as L!'); setLeaves(await portalApi.listLeaves()) } catch (e) { fail(e) } }} className="rounded bg-indigo-700 text-white px-2.5 py-1 font-bold">Approve</button>
                        <button onClick={async () => { try { await portalApi.decideLeave(lv.id, false); notify('Leave declined.'); setLeaves(await portalApi.listLeaves()) } catch (e) { fail(e) } }} className="rounded border px-2 py-1 font-semibold">Decline</button>
                      </div>
                    )}
                    {can('LEAVE_DECIDE') && st === 'APPROVED' && revokeTargetId !== lv.id && (
                      <button type="button" onClick={() => { setRevokeTargetId(lv.id); setRevokeReason('') }} className="rounded border border-slate-300 bg-white px-2 py-1 text-[10px] font-semibold text-slate-700 hover:bg-rose-50 hover:border-rose-300 hover:text-rose-700 shrink-0">
                        Revoke
                      </button>
                    )}
                  </div>
                  {revokeTargetId === lv.id && (
                    <div className="rounded-lg border border-rose-200 bg-rose-50/70 p-2 flex flex-wrap gap-1.5 items-center">
                      <input value={revokeReason} onChange={(e) => setRevokeReason(e.target.value)} maxLength={300} placeholder="Reason for revoking approval…" className="flex-1 min-w-[140px] rounded border border-rose-200 bg-white px-2 py-1 text-[10.5px]" />
                      <button type="button" onClick={async () => {
                        if (!revokeReason.trim()) return fail(new Error('Please provide a reason for revocation.'))
                        try {
                          await portalApi.revokeLeave(lv.id, revokeReason.trim())
                          notify('Leave revoked — auto-synced L rows restored to P.')
                          setRevokeTargetId(null); setRevokeReason('')
                          setLeaves(await portalApi.listLeaves())
                        } catch (e) { fail(e) }
                      }} className="rounded bg-rose-700 text-white px-2.5 py-1 text-[10px] font-bold">Confirm</button>
                      <button type="button" onClick={() => setRevokeTargetId(null)} className="rounded border bg-white px-2 py-1 text-[10px]">Cancel</button>
                    </div>
                  )}
                </div>
                )
              })}</div>
            )}
          </div>
          <DirectMessagesPanel isParent={false} notify={notify} fail={fail} />
          </div>
        </div>
      )}

      {/* 3. MARKS GRID, AI DRAFT/UNDO & PAPER BLUEPRINT */}
      {activeTab === 'marks' && (
        <div className="space-y-4 text-xs">
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                <select value={sectionId} onChange={(e) => setSectionId(e.target.value)} className="rounded-lg border px-2.5 py-1.5 font-semibold">{classes.map((c) => <option key={c.id} value={c.id}>{formatSectionLabel(c.label)}</option>)}</select>
                <select value={termId} onChange={(e) => {
                  const nextId = e.target.value
                  setTermId(nextId)
                  setMarksGrid(null)
                  const nextTerm = terms.find((t) => t.id === nextId)
                  const matchingSubjs = subjects.filter((s) => !nextTerm?.board || !s.board || s.board === nextTerm.board)
                  if (matchingSubjs.length > 0 && !matchingSubjs.some((s) => s.id === subjectId)) {
                    setSubjectId(matchingSubjs[0].id)
                  }
                }} className="rounded-lg border px-2.5 py-1.5 font-semibold">{terms.map((t) => <option key={t.id} value={t.id}>{t.name}{t.board ? ` · ${t.board}` : ''}{t.locked && !String(t.name).toUpperCase().includes('LOCKED') ? ' (LOCKED)' : ''}</option>)}</select>
                <select value={subjectId} onChange={(e) => { setSubjectId(e.target.value); setMarksGrid(null) }} className="rounded-lg border px-2.5 py-1.5 font-semibold">{subjects.filter((s, idx, arr) => (!selectedTermObj?.board || !s.board || s.board === selectedTermObj.board) && arr.findIndex((x) => x.name === s.name) === idx).map((s) => <option key={s.id} value={s.id}>{s.name} (/{s.maxMarks})</option>)}</select>
                <button disabled={!termId || !subjectId || !sectionId} onClick={async () => { try { setMarksGrid(await academicsApi.getMarksGrid(termId, subjectId, sectionId)) } catch (e) { fail(e) } }} className="rounded-lg bg-slate-900 text-white px-3 py-1.5 font-bold disabled:bg-slate-300 disabled:cursor-not-allowed">Load Grid</button>
                {can('MARKS_WRITE') && marksGrid && !isTermLocked && (
                  <>
                    <button type="button" onClick={() => setMarksPasteOpen((v) => !v)} className="rounded-lg border border-indigo-300 bg-indigo-50 text-indigo-800 px-3 py-1.5 font-bold">Bulk CSV / Paste</button>
                    <button onClick={async () => { try { const r = await academicsApi.upsertMarks({ examTermId: termId, subjectId, entries: marksGrid.rows.map((x) => ({ studentId: x.studentId, score: Number(x.score ?? 0), remark: x.remark || '', attachmentsJson: '[]' })) }); notify(`Saved ${r.savedCount} mark(s)!`); setMarksGrid(await academicsApi.getMarksGrid(termId, subjectId, sectionId)) } catch (e) { fail(e) } }} className="rounded-lg bg-emerald-700 text-white px-3 py-1.5 font-bold">Save Marks</button>
                  </>
                )}
                {isTermLocked && (
                  <span className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 font-bold text-amber-900"><Lock className="h-3.5 w-3.5" /> {String(selectedTermObj?.name || '').replace(/\s*\(locked\)\s*/i, '')} Locked</span>
                )}
              </div>
            </div>
            {marksPasteOpen && marksGrid && !isTermLocked && (
              <div className="rounded-lg border border-indigo-200 bg-indigo-50/50 p-3 space-y-2">
                <p className="font-semibold text-indigo-900">Paste CSV / Excel columns (<code>ADM-101, 82</code> or tab-separated) to preview before saving:</p>
                <textarea rows={3} value={marksPasteText} onChange={(e) => setMarksPasteText(e.target.value)} placeholder={'ADM-101, 78\nADM-102, 85'} className="w-full rounded border bg-white font-mono text-[11px] p-2" />
                <button
                  type="button"
                  onClick={() => {
                    const maxM = Number(marksGrid.maxMarks || 100)
                    const map = {}
                    marksPasteText.split(/\r?\n/).forEach((line) => {
                      const [adm, sc] = line.split(/[,\t]/).map((s) => (s || '').trim())
                      if (adm && sc !== undefined && sc !== '' && !Number.isNaN(Number(sc))) {
                        map[adm.toUpperCase()] = Math.max(0, Math.min(maxM, Number(sc)))
                      }
                    })
                    let applied = 0
                    setMarksGrid((g) => ({
                      ...g,
                      rows: g.rows.map((row) => {
                        const hit = map[String(row.admissionNo || '').toUpperCase()]
                        if (hit !== undefined) { applied++; return { ...row, score: hit } }
                        return row
                      }),
                    }))
                    notify(`Imported ${applied} score(s) into preview — click Save Marks to commit.`)
                    setMarksPasteOpen(false)
                  }}
                  className="rounded bg-indigo-700 text-white px-3 py-1 font-bold"
                >
                  Apply to Grid
                </button>
              </div>
            )}
            {lastDraft && (
              <div className="rounded-lg border border-indigo-200 bg-indigo-50 p-3 space-y-2">
                <p><strong>AI Remark Draft:</strong> {lastDraft.draftText}</p>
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
                      <td className="p-2"><input type="number" min={0} max={marksGrid.maxMarks || 100} disabled={isTermLocked || !can('MARKS_WRITE')} value={r.score ?? ''} onChange={(e) => {
                        const val = e.target.value === '' ? '' : Math.max(0, Math.min(Number(marksGrid.maxMarks || 100), Number(e.target.value)))
                        setMarksGrid((g) => ({ ...g, rows: g.rows.map((x) => x.studentId === r.studentId ? { ...x, score: val } : x) }))
                      }} className="w-20 rounded border px-2 py-1 disabled:bg-slate-100 disabled:text-slate-500" /></td>
                      <td className="p-2 font-bold text-indigo-700">{r.score !== '' && r.score != null ? previewGrade(r.score, marksGrid.maxMarks) : (r.grade || '—')}</td>
                      <td className="p-2"><input disabled={isTermLocked || !can('MARKS_WRITE')} value={r.remark || ''} onChange={(e) => setMarksGrid((g) => ({ ...g, rows: g.rows.map((x) => x.studentId === r.studentId ? { ...x, remark: e.target.value } : x) }))} className="w-full rounded border px-2 py-1 disabled:bg-slate-100 disabled:text-slate-500" /></td>
                      <td className="p-2">{can('AI_REMARK_DRAFT') && !isTermLocked && <button disabled={r.score === '' || r.score == null} title={r.score === '' || r.score == null ? 'Enter a score first' : 'Generate remark draft'} onClick={async () => { try { setLastDraft(await academicsApi.draftAiRemark({ examTermId: termId, subjectId, studentId: r.studentId })); notify('Remark draft ready!') } catch (e) { fail(e) } }} className="rounded bg-indigo-50 border border-indigo-200 px-2 py-1 font-bold text-indigo-800 inline-flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed"><Sparkles className="h-3 w-3" /> Draft</button>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {can('AI_INSIGHTS') && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold flex items-center gap-1.5"><ClipboardList className="h-4 w-4 text-indigo-700" /> Exam Paper Blueprint <span className="rounded-full border border-indigo-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-indigo-700">Template</span></h2>
                  <p className="text-[11px] text-slate-500">Starter Bloom&apos;s mark-split preview for the selected class, board &amp; subject · Chapter weightage, PDF export &amp; AI drafting planned for Phase 2/3</p>
                </div>
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1 text-[11px] text-slate-600">
                    <span>Marks</span>
                    <input type="number" min="20" max="100" value={bpMarks} onChange={(e) => setBpMarks(Number(e.target.value))} className="w-16 rounded border bg-white px-2 py-1 font-semibold tabular-nums" />
                  </label>
                  <button
                    onClick={async () => {
                      const activeSec = classes.find((c) => c.id === sectionId)
                      const activeSubj = subjects.find((s) => s.id === subjectId)
                      const activeBoard = selectedTermObj?.board || activeSubj?.board || 'CBSE'
                      const activeGrade = activeSec ? formatSectionLabel(activeSec.label).replace(/^Grade\s+/i, '') : '7A'
                      const activeSubjectName = activeSubj?.name || 'Mathematics'
                      try {
                        const res = await enterpriseAiApi.generateQuestionPaper({
                          board: activeBoard,
                          grade: activeGrade,
                          subject: activeSubjectName,
                          totalMarks: bpMarks,
                        })
                        setBlueprint(res)
                        notify(`Generated ${res.totalMarks}-mark blueprint template for ${res.subject} (${res.board} · ${res.grade})!`)
                      } catch (e) { fail(e) }
                    }}
                    className="rounded bg-indigo-700 text-white px-3 py-1 font-bold hover:bg-indigo-800"
                  >
                    Generate Template
                  </button>
                </div>
              </div>
              {blueprint && Array.isArray(blueprint.sections) && (
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold text-indigo-900">{blueprint.board} · {blueprint.grade} · {blueprint.subject} · Total <strong>{blueprint.totalMarks} marks</strong></p>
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

      {/* 4. TIMETABLE (Full Mon–Sat × P1–P5 Weekly Matrix w/ Rotating Week Selector — QLV2-170!) */}
      {activeTab === 'timetable' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden text-xs">
          <div className="border-b border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                Weekly Period Grid (Mon–Sat)
                <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${useBaselineTt ? 'bg-slate-100 text-slate-600 border-slate-200' : timetable.some((s) => s.isOverride) ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-indigo-50 text-indigo-800 border-indigo-200'}`}>
                  {useBaselineTt ? 'Baseline Template' : timetable.some((s) => s.isOverride) ? 'Custom Week Overrides' : 'Following Baseline'}
                </span>
              </h2>
              <p className="text-[11px] text-slate-500">Zero teacher clashes automatically checked · All timings in {DEFAULT_TZ_LABEL}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center rounded-lg border border-slate-300 bg-slate-50 overflow-hidden">
                <button type="button" onClick={() => { setUseBaselineTt(false); setWeekStart((w) => shiftIsoDays(w, -7)) }} className="px-2 py-1.5 font-bold hover:bg-white">‹ Prev</button>
                <span className="px-2.5 py-1.5 font-semibold text-slate-800 border-x border-slate-200 bg-white tabular-nums">
                  {useBaselineTt ? 'Baseline' : `Wk of ${weekStart}`}
                </span>
                <button type="button" onClick={() => { setUseBaselineTt(false); setWeekStart((w) => shiftIsoDays(w, 7)) }} className="px-2 py-1.5 font-bold hover:bg-white">Next ›</button>
              </div>
              <button type="button" onClick={() => setUseBaselineTt((v) => !v)} className={`rounded-lg border px-2.5 py-1.5 font-semibold ${useBaselineTt ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-300'}`}>
                {useBaselineTt ? 'Show Week View' : 'Baseline'}
              </button>
              {can('TIMETABLE_WRITE') && !useBaselineTt && sectionId && (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const prev = shiftIsoDays(weekStart, -7)
                      const res = await sprint9Api.copyWeekTimetable({ sectionId, sourceWeekStart: prev, targetWeekStart: weekStart })
                      notify(`Copied ${res.copiedCount} slot(s) from week of ${prev}!`)
                      setTimetable((await sprint9Api.listSectionTimetable(sectionId, weekStart)) || [])
                    } catch (e) { fail(e) }
                  }}
                  className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 font-bold text-indigo-800 hover:bg-indigo-100"
                >
                  Copy Prev Week
                </button>
              )}
              <button type="button" onClick={() => setMyOnlyTimetable((v) => !v)} className={`rounded-lg border px-2.5 py-1.5 font-bold ${myOnlyTimetable ? 'bg-indigo-700 text-white border-indigo-700' : 'bg-white text-slate-600 border-slate-300'}`}>{myOnlyTimetable ? 'My Timetable: ON' : 'My Timetable'}</button>
              <select value={sectionId} onChange={(e) => setSectionId(e.target.value)} className="rounded-lg border px-2.5 py-1.5 font-semibold">{classes.map((c) => <option key={c.id} value={c.id}>{formatSectionLabel(c.label)}</option>)}</select>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-[10.5px] font-semibold uppercase text-slate-500 border-b">
                <tr><th className="px-3 py-2">Period &amp; Timing ({DEFAULT_TZ_LABEL})</th>{DAYS.map((d) => <th key={d} className="px-3 py-2">{d}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[1, 2, 'BREAK', 3, 4, 5].map((p) => {
                  if (p === 'BREAK') {
                    return (
                      <tr key="break" className="bg-amber-50/70">
                        <td colSpan={7} className="px-3 py-1.5 text-center text-[10px] font-bold uppercase tracking-wider text-amber-800">Short Break · 10:00–10:15 {DEFAULT_TZ_LABEL}</td>
                      </tr>
                    )
                  }
                  return (
                  <tr key={p}>
                    <td className="px-3 py-2.5 font-bold text-slate-700 whitespace-nowrap">P{p} <span className="block text-[9.5px] font-normal text-slate-400">{PERIOD_TIMINGS[p]}</span></td>
                    {DAYS.map((d) => {
                      const slot = timetable.find((s) => s.dayOfWeek === d && Number(s.periodNo) === p && (!myOnlyTimetable || s.teacherUserId === user?.id))
                      const subjName = slot ? (slot.subjectName || slot.subjectCode || subjects.find((x) => x.id === slot.subjectId)?.name || 'Subject') : ''
                      const tchName = slot ? (slot.teacherName || teachers.find((x) => x.id === slot.teacherUserId)?.fullName || '') : ''
                      return (
                        <td key={d} className="px-3 py-2.5">
                          {slot ? (
                            <div className={`rounded border px-2 py-1 ${slot.isOverride ? 'bg-amber-50 border-amber-300' : 'bg-indigo-50 border-indigo-100'}`}>
                              <p className="font-semibold text-indigo-900 flex items-center justify-between gap-1">
                                <span>{subjName}</span>
                                {slot.isOverride && <span className="rounded bg-amber-200 px-1 text-[8.5px] font-bold text-amber-900">Wk</span>}
                              </p>
                              <p className="text-[10px] text-indigo-700">{tchName}</p>
                            </div>
                          ) : <span className="text-slate-300">—</span>}
                        </td>
                      )
                    })}
                  </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. AUTO-SUBSTITUTION (Log Absence & Find Free Substitutes!) */}
      {activeTab === 'subs' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
          <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-4 space-y-3 h-fit">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5"><Plus className="h-4 w-4 text-indigo-600" /> Find Free Substitutes</h2>
            <select value={subQuery.absentTeacherId} onChange={(e) => setSubQuery({ ...subQuery, absentTeacherId: e.target.value })} className="w-full rounded-lg border px-2.5 py-2 bg-white">
              {teachers.map((t) => <option key={t.id} value={t.id}>{t.fullName} ({t.role})</option>)}
            </select>
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <input type="date" value={subQuery.date} onChange={(e) => {
                  const nextDate = e.target.value
                  const d = dayCodeForDate(nextDate)
                  setSubQuery({ ...subQuery, date: nextDate, day: d === 'SUN' ? 'MON' : d })
                }} className="rounded border px-2 py-1.5" />
                <select value={subQuery.day} onChange={(e) => setSubQuery({ ...subQuery, day: e.target.value })} className="rounded border px-2 py-1.5 bg-white">{DAYS.map((d) => <option key={d}>{d}</option>)}</select>
              </div>
              <select value={subQuery.periodNo} onChange={(e) => setSubQuery({ ...subQuery, periodNo: Number(e.target.value) })} className="w-full rounded border px-2 py-1.5 bg-white">{PERIODS.map((p) => <option key={p} value={p}>Period {p} ({PERIOD_TIMINGS[p]} {DEFAULT_TZ_LABEL})</option>)}</select>
            </div>
            <button
              onClick={async () => {
                try {
                  const res = await sprint9Api.findFreeSubstitutes(subQuery.date, subQuery.day, subQuery.periodNo, subQuery.absentTeacherId, sectionId, subjectId)
                  setFreeSubs(res || [])
                  notify(`Found ${res?.length || 0} free substitute(s) ranked by qualification!`)
                } catch (e) { fail(e) }
              }}
              className="w-full rounded-lg bg-indigo-700 text-white py-2 font-bold"
            >
              Search Available Teachers
            </button>
          </div>
          <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold">Available Free Substitutes ({freeSubs.length})</h2>
              <div className="flex flex-wrap items-center gap-1.5">
                <select aria-label="Target class for qualification match" value={sectionId} onChange={(e) => setSectionId(e.target.value)} className="rounded border bg-white px-2 py-1 text-[11px]">
                  {classes.map((c) => <option key={c.id} value={c.id}>{formatSectionLabel(c.label)}</option>)}
                </select>
                {subjects.length > 0 && (
                  <select aria-label="Target subject for qualification match" value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="rounded border bg-white px-2 py-1 text-[11px]">
                    <option value="">Any Subject</option>
                    {subjects.filter((s, idx, arr) => arr.findIndex((x) => x.name === s.name) === idx).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                )}
              </div>
            </div>
            {freeSubs.length === 0 ? <p className="text-slate-400">No free substitutes loaded yet — click Search Available Teachers.</p> : (
              <div className="divide-y">{freeSubs.map((t, i) => {
                const bands = t.gradeBands || []
                const subjs = t.subjectsTaught || []
                const clss = t.classesTaught || []
                const isStrong = Number(t.matchScore || 0) >= 30
                return (
                <div key={t.teacherId || t.id || i} className="py-2.5 flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-bold text-slate-900">{t.fullName || t.name}</span>
                      {t.designation && <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[9.5px] font-bold text-slate-700">{t.designation}</span>}
                      <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[9.5px] font-bold text-emerald-700">Free · P{subQuery.periodNo} ({DEFAULT_TZ_LABEL})</span>
                      {isStrong && <span className="rounded-full bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[9.5px] font-bold text-indigo-800">Best Match</span>}
                    </div>
                    <p className="text-[10.5px] text-slate-600">
                      {t.matchReason || 'Available faculty'}
                      {subjs.length > 0 ? ` · Subjects: ${subjs.slice(0, 3).join(', ')}` : ''}
                    </p>
                    <div className="flex flex-wrap gap-1 items-center">
                      {bands.map((b) => <span key={b} className="rounded bg-amber-50 border border-amber-200 px-1.5 py-0.5 text-[9.5px] font-semibold text-amber-800">{b}</span>)}
                      {clss.length > 0
                        ? <span className="text-[10px] text-slate-500">Classes: {clss.slice(0, 4).map((c) => formatSectionLabel(c)).join(', ')}{clss.length > 4 ? ` +${clss.length - 4}` : ''}</span>
                        : <span className="text-[10px] text-slate-400">No regular classes assigned in timetable</span>}
                    </div>
                  </div>
                  {can('TIMETABLE_WRITE') && sectionId && (
                    <button
                      onClick={async () => {
                        try {
                          await sprint9Api.autoAssignSubstitution({
                            campusId,
                            subDate: subQuery.date,
                            dayOfWeek: subQuery.day,
                            periodNo: subQuery.periodNo,
                            classSectionId: sectionId,
                            absentTeacherId: subQuery.absentTeacherId,
                            substituteTeacherId: t.teacherId || t.id,
                          })
                          notify(`Assigned ${t.fullName || t.name} for P${subQuery.periodNo}!`)
                        } catch (e) { fail(e) }
                      }}
                      className="rounded bg-indigo-700 text-white px-2.5 py-1 text-[11px] font-bold hover:bg-indigo-800 shrink-0"
                    >
                      Assign
                    </button>
                  )}
                </div>
                )
              })}</div>
            )}
          </div>
        </div>
      )}

      {/* 6. MY KPIs (Demo-faithful 3-Horizon Self-Coaching View — QLV2-171) */}
      {activeTab === 'my-kpi' && (
        <LiveTeacherKpiPanel
          mode="self"
          data={myKpi}
          classes={classes}
          campusId={classes[0]?.campusId || campusId}
          notify={notify}
          fail={fail}
          onGoalsChanged={async () => {
            if (user?.id) setMyKpi(await sprint9Api.getTeacherKpi(user.id))
          }}
          onSwitchToMyClasses={(secId) => {
            setKpiSectionFilter(secId || 'ALL')
            onNavigate?.({ tab: 'class-kpi', sectionId: secId })
          }}
        />
      )}

      {/* 7. CLASS STUDENT KPIs (Demo-faithful Cohort Strip + Sparkline Table — QLV2-172) */}
      {activeTab === 'class-kpi' && (
        kpiError ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-center text-xs text-rose-800">{kpiError}</div>
        ) : (
          <LiveTeacherKpiPanel
            mode="students"
            data={myKpi}
            studentRows={classKpis}
            classes={classes}
            campusId={classes[0]?.campusId || campusId}
            selectedClassId={kpiSectionFilter}
            onChangeClass={setKpiSectionFilter}
            notify={notify}
            fail={fail}
            onOpenStudent360={(k) => setStudent360({
              id: k.studentId,
              fullName: k.studentName,
              admissionNo: k.admissionNo || 'Active',
              attendancePct: k.shortAttendancePct,
              avgScorePct: k.mediumScorePct,
              sectionLabel: k.sectionLabel,
            })}
            onOpenHpc={(k) => {
              if (k.classSectionId) setSectionId(k.classSectionId)
              onNavigate?.({ tab: 'marks', sectionId: k.classSectionId })
            }}
          />
        )
      )}

      {selectedDiaryId && (
        <DiaryDetailDrawer
          diaryId={selectedDiaryId}
          onClose={() => setSelectedDiaryId(null)}
          onMutated={async () => {
            try { setDiary((await portalApi.listDiary(diaryLimit, 0)) || []) } catch (e) { fail(e) }
          }}
          notify={notify}
          fail={fail}
        />
      )}

      {student360 && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex justify-end" onClick={() => setStudent360(null)} onKeyDown={(e) => { if (e.key === 'Escape') setStudent360(null) }}>
          <div className="w-full max-w-sm bg-white h-full shadow-2xl p-5 space-y-4 overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between border-b pb-3">
              <div className="flex items-center gap-3">
                <span className="h-10 w-10 rounded-full bg-indigo-100 text-indigo-800 flex items-center justify-center font-bold">
                  {(student360.fullName || '?').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()}
                </span>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{student360.fullName}</h3>
                  <p className="text-[11px] text-slate-500">{student360.admissionNo}{student360.sectionLabel ? ` · ${student360.sectionLabel}` : ''}</p>
                </div>
              </div>
              <button type="button" onClick={() => setStudent360(null)} className="rounded border px-2 py-0.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50">Close</button>
            </div>
            <div className="grid grid-cols-2 gap-2.5 text-center text-xs">
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                <p className="text-[10px] font-semibold text-emerald-700">Attendance</p>
                <p className="text-lg font-extrabold text-emerald-900 tabular-nums">{student360.attendancePct != null ? `${student360.attendancePct}%` : (student360.status || 'Active')}</p>
              </div>
              <div className="rounded-lg border border-indigo-200 bg-indigo-50 p-3">
                <p className="text-[10px] font-semibold text-indigo-700">Marks Avg</p>
                <p className="text-lg font-extrabold text-indigo-900 tabular-nums">{student360.avgScorePct != null ? `${student360.avgScorePct}%` : '—'}</p>
              </div>
            </div>
            <div className="rounded-lg border bg-slate-50 p-3 text-xs space-y-1">
              <p><strong>Guardian Phone:</strong> {student360.guardianPhone ? maskPhone(student360.guardianPhone) : 'Protected'}</p>
              <p><strong>Fee Details:</strong> <span className="text-slate-500">Hidden per Need-to-Know SoD</span></p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
