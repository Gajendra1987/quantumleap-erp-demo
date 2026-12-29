import React, { useState, useEffect, useCallback } from 'react'
import {
  CheckCircle2, Clock, AlertTriangle, CalendarDays, BookOpen, ArrowRight,
  Paperclip, Download, Edit3, Ban, History, Users, X, ArrowLeftRight, CheckSquare
} from 'lucide-react'
import { portalApi } from '../../api/portalApi'
import { FormattedText } from '../RichTextEditor'
import { formatSectionLabel, formatDateTimeWithTz, formatTimeRangeWithTz, DEFAULT_TZ_LABEL, getTodayIstIso } from '../../utils/formatters'

function statusBadgeClasses(status) {
  const s = String(status || 'PUBLISHED').toUpperCase()
  if (s === 'WITHDRAWN') return 'bg-slate-100 text-slate-600 border-slate-300'
  if (s === 'UPDATED') return 'bg-indigo-50 text-indigo-800 border-indigo-200'
  return 'bg-emerald-50 text-emerald-700 border-emerald-200'
}

function safeParseAttachments(jsonStr) {
  if (!jsonStr) return []
  try {
    const parsed = typeof jsonStr === 'string' ? JSON.parse(jsonStr) : jsonStr
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function fmtDateTime(iso) {
  return formatDateTimeWithTz(iso)
}

function safeOpenDownload(url) {
  if (!url) return
  try {
    const parsed = new URL(url, window.location.origin)
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      window.open(parsed.toString(), '_blank', 'noopener,noreferrer')
    }
  } catch {
    // ignore malformed URL
  }
}

/* ───────────────────── 1. TEACHER "MY DAY" (QLV2-162) ───────────────────── */
export function TeacherMyDayPanel({ onNavigate, fail }) {
  const [date, setDate] = useState(() => getTodayIstIso())
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async (d) => {
    setLoading(true)
    try {
      setData(await portalApi.getMyDay(d))
    } catch (e) {
      fail?.(e)
    } finally {
      setLoading(false)
    }
  }, [fail])

  useEffect(() => { load(date) }, [date, load])

  if (loading && !data) {
    return <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-400">Loading your day…</div>
  }
  if (!data) return null

  const pct = Number(data.completionPct ?? 0)
  const subCount = Number(data.schedule?.substitutionCount ?? 0)
  const pendingLeavesCount = data.pendingLeaves?.length || 0

  return (
    <div className="space-y-4 text-xs">
      {/* Top Banner + Date Switcher + Completion Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">{data.dayOfWeek} · {data.date}</p>
            <h2 className="text-base font-bold text-slate-900">Good day, {data.teacherName || 'Teacher'}</h2>
            <p className="text-[11px] text-slate-500">
              {data.tasksCompleted} of {data.tasksTotal} daily checklist items completed
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="date"
              aria-label="My Day date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800"
            />
            <span className="rounded-full bg-indigo-50 border border-indigo-200 px-3 py-1 text-xs font-extrabold text-indigo-800 tabular-nums">
              {pct}% Done
            </span>
          </div>
        </div>
        <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-emerald-500 transition-all duration-300"
            style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
          />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
          <button type="button" onClick={() => onNavigate?.('my-schedule')} className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3 text-left hover:bg-indigo-50 transition">
            <p className="text-[10px] font-bold uppercase text-indigo-700">Classes Today</p>
            <p className="text-xl font-extrabold text-indigo-900 tabular-nums">{data.schedule?.totalPeriods ?? 0}</p>
            <p className="text-[10px] text-indigo-600">{data.schedule?.regularCount ?? 0} regular · {subCount} sub</p>
          </button>
          <button type="button" onClick={() => onNavigate?.('my-schedule')} className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-left hover:bg-amber-50 transition">
            <p className="text-[10px] font-bold uppercase text-amber-800">Substitutions</p>
            <p className="text-xl font-extrabold text-amber-900 tabular-nums">{subCount}</p>
            <p className="text-[10px] text-amber-700">{subCount > 0 ? 'Cover assigned' : 'No cover duties'}</p>
          </button>
          <button type="button" onClick={() => onNavigate?.('diary')} className="rounded-xl border border-rose-200 bg-rose-50/50 p-3 text-left hover:bg-rose-50 transition">
            <p className="text-[10px] font-bold uppercase text-rose-700">Pending Leaves</p>
            <p className="text-xl font-extrabold text-rose-900 tabular-nums">{pendingLeavesCount}</p>
            <p className="text-[10px] text-rose-600">{pendingLeavesCount > 0 ? 'Needs review' : 'All caught up'}</p>
          </button>
          <button type="button" onClick={() => onNavigate?.('diary')} className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 text-left hover:bg-emerald-50 transition">
            <p className="text-[10px] font-bold uppercase text-emerald-700">Diary Posted Today</p>
            <p className="text-xl font-extrabold text-emerald-900 tabular-nums">{data.diaryPostedTodayCount ?? 0}</p>
            <p className="text-[10px] text-emerald-600">Active updates</p>
          </button>
        </div>
      </div>

      {/* Immediate Attention */}
      {(data.attentionItems || []).length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-2">
          <h3 className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
            <AlertTriangle className="h-4 w-4 text-amber-600" /> Needs Immediate Attention ({data.attentionItems.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {data.attentionItems.map((item, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onNavigate?.(item.targetTab)}
                className="flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-white px-3 py-2 text-left hover:border-amber-400 transition"
              >
                <div className="min-w-0">
                  <p className="font-bold text-slate-900 truncate">{item.title}</p>
                  <p className="text-[10.5px] text-slate-500 truncate">{item.detail}</p>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-amber-700 shrink-0" />
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Daily Checklist */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <CheckSquare className="h-4 w-4 text-indigo-700" /> Today&apos;s Checklist
            </h3>
            <span className="text-[10.5px] font-semibold text-slate-400">{data.tasksCompleted}/{data.tasksTotal} complete</span>
          </div>
          <div className="divide-y divide-slate-100">
            {(data.checklist || []).map((c) => {
              const done = c.status === 'DONE'
              return (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => onNavigate?.(c.targetTab)}
                  className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 rounded-lg px-2 transition"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {done
                      ? <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      : <Clock className="h-4 w-4 text-amber-500 shrink-0" />}
                    <div className="min-w-0">
                      <p className={`font-semibold truncate ${done ? 'text-slate-500 line-through' : 'text-slate-900'}`}>{c.label}</p>
                      <p className="text-[10.5px] text-slate-500 truncate">{c.detail}</p>
                    </div>
                  </div>
                  <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold shrink-0 ${done ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200'}`}>
                    {done ? 'DONE' : 'PENDING'}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Assigned Classes & Upcoming Homework */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
            <h3 className="text-sm font-bold text-slate-900">My Assigned Classes</h3>
            {(data.assignedSections || []).length === 0 ? (
              <p className="text-slate-400">No classes assigned yet.</p>
            ) : (
              <div className="space-y-2">
                {data.assignedSections.map((sec) => (
                  <div key={sec.sectionId} className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5 flex items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-slate-900">{formatSectionLabel(sec.label)}</p>
                      <p className="text-[10.5px] text-slate-500">
                        {sec.attendanceMarked
                          ? `${sec.presentCount}P · ${sec.absentCount}A · ${sec.leaveCount}L`
                          : `${sec.studentCount} students unmarked`}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate?.({ tab: 'attendance', sectionId: sec.sectionId })}
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${sec.attendanceMarked ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200'}`}
                    >
                      {sec.attendanceMarked ? 'Marked' : 'Take Roll →'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5"><BookOpen className="h-4 w-4 text-indigo-700" /> Active Homework</h3>
              <button type="button" onClick={() => onNavigate?.('diary')} className="text-[10.5px] font-bold text-indigo-700 hover:underline">Open Diary →</button>
            </div>
            {(data.upcomingHomework || []).length === 0 ? (
              <p className="text-slate-400">No active homework posted.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {data.upcomingHomework.map((hw) => (
                  <div key={hw.id} className="py-2 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate">{hw.title}</p>
                      <p className="text-[10px] text-slate-500">{hw.subject}{hw.sectionLabel ? ` · ${formatSectionLabel(hw.sectionLabel)}` : ''} · {hw.ackCount} ack</p>
                    </div>
                    {hw.dueDate && <span className="rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-800 shrink-0">Due {hw.dueDate}</span>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ───────────── 2. MY TEACHING SCHEDULE / MY CLASSES (QLV2-165) ───────────── */
export function TeacherMySchedulePanel({ onNavigate, fail }) {
  const [date, setDate] = useState(() => getTodayIstIso())
  const [sched, setSched] = useState(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async (d) => {
    setLoading(true)
    try {
      setSched(await portalApi.getMySchedule(d))
    } catch (e) {
      fail?.(e)
    } finally {
      setLoading(false)
    }
  }, [fail])

  useEffect(() => { load(date) }, [date, load])

  if (loading && !sched) {
    return <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-400">Loading teaching schedule…</div>
  }
  if (!sched) return null

  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
            <CalendarDays className="h-4 w-4 text-indigo-700" />
            {sched.dayOfWeek} · {sched.date} {sched.isSunday ? '(Sunday / Holiday)' : ''}
          </h2>
          <p className="text-[11px] text-slate-500">Consolidated regular timetable + assigned substitution classes · All timings in {DEFAULT_TZ_LABEL}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[10.5px] font-bold text-indigo-800">
            Regular: {sched.regularCount}
          </span>
          <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[10.5px] font-bold text-amber-800">
            Substitutions: {sched.substitutionCount}
          </span>
          <input
            type="date"
            aria-label="Teaching schedule date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800"
          />
        </div>
      </div>

      {(sched.classes || []).length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center space-y-1">
          <p className="font-bold text-slate-700">{sched.isSunday ? 'Sunday — No classes scheduled' : 'No regular or substitution classes scheduled on this date'}</p>
          <p className="text-[11px] text-slate-500">Pick another date to inspect your daily periods and cover duties.</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {sched.classes.map((item) => {
            const isSub = item.type === 'SUBSTITUTION'
            return (
              <div
                key={`${item.type}-${item.id}`}
                className={`rounded-xl border p-4 flex flex-wrap items-center justify-between gap-3 ${isSub ? 'border-amber-300 bg-amber-50/40' : 'border-slate-200 bg-white'}`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className={`rounded-lg px-2.5 py-1.5 text-center shrink-0 ${isSub ? 'bg-amber-100 text-amber-900' : 'bg-indigo-50 text-indigo-900'}`}>
                    <p className="text-[11px] font-extrabold">P{item.periodNo}</p>
                    <p className="text-[9.5px] tabular-nums">{formatTimeRangeWithTz(item.timing)}</p>
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-bold text-sm text-slate-900">{formatSectionLabel(item.sectionLabel)}</span>
                      <span className="text-slate-400">·</span>
                      <span className="font-semibold text-indigo-800">{item.subjectName}</span>
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${isSub ? 'bg-amber-100 text-amber-900 border-amber-300' : 'bg-indigo-50 text-indigo-700 border-indigo-200'}`}>
                        {isSub ? 'SUBSTITUTION' : 'REGULAR'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {item.campusName || 'Campus'}
                      {isSub && item.absentTeacherName ? ` · Covering for ${item.absentTeacherName}` : ''}
                      {item.homeworkCount > 0 ? ` · ${item.homeworkCount} homework item(s)` : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${item.attendanceMarked ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200'}`}>
                    {item.attendanceMarked ? 'Attendance Marked' : 'Attendance Pending'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate?.({ tab: 'attendance', sectionId: item.sectionId })}
                    className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[10.5px] font-bold text-indigo-800 hover:bg-indigo-100"
                  >
                    Roll Call
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate?.('diary')}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[10.5px] font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Diary
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {(sched.coveredAbsences || []).length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
          <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <ArrowLeftRight className="h-4 w-4 text-slate-500" /> Periods Covered by Substitutes ({sched.coveredAbsences.length})
          </h3>
          <div className="divide-y divide-slate-100">
            {sched.coveredAbsences.map((ca, i) => (
              <div key={i} className="py-2 flex items-center justify-between gap-2">
                <span><strong>P{ca.periodNo}</strong> ({formatTimeRangeWithTz(ca.timing)}) · {formatSectionLabel(ca.sectionLabel)}</span>
                <span className="text-slate-600">{ca.substituteName ? `Covered by ${ca.substituteName}` : 'Pending assignment'}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

/* ──── 3. DIARY DETAIL DRAWER, EDIT, WITHDRAW & AUDIT LOG (QLV2-163/166) ──── */
export function DiaryDetailDrawer({ diaryId, onClose, onMutated, notify, fail }) {
  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(true)
  const [editMode, setEditMode] = useState(false)
  const [withdrawOpen, setWithdrawOpen] = useState(false)
  const [withdrawReason, setWithdrawReason] = useState('')
  const [editForm, setEditForm] = useState({ subject: '', title: '', bodyMarkdown: '', dueDate: '', reason: '' })
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await portalApi.getDiaryDetail(diaryId)
      setDetail(res)
      const e = res?.entry
      if (e) {
        setEditForm({
          subject: e.subject || 'Mathematics',
          title: e.title || '',
          bodyMarkdown: e.bodyMarkdown || '',
          dueDate: e.dueDate || '',
          reason: '',
        })
      }
    } catch (e) {
      fail?.(e)
    } finally {
      setLoading(false)
    }
  }, [diaryId, fail])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose?.() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const entry = detail?.entry
  const attachments = safeParseAttachments(entry?.attachmentsJson)
  const revisions = detail?.revisions || []
  const acks = detail?.acks || []
  const audienceTotal = Number(detail?.audienceTotal ?? 0)
  const ackPct = audienceTotal > 0 ? Math.min(100, Math.round(((entry?.ackCount || 0) * 100) / audienceTotal)) : 0
  const todayIso = getTodayIstIso()

  const handleDownload = async (att) => {
    if (!att.attachmentId) {
      notify?.(`Sample attachment "${att.name}" has no uploaded binary yet.`)
      return
    }
    try {
      const res = await portalApi.presignDownload(att.attachmentId)
      safeOpenDownload(res.downloadUrl)
    } catch (e) {
      fail?.(e)
    }
  }

  const handleSaveEdit = async () => {
    if (!editForm.title.trim()) return fail?.(new Error('Title is required.'))
    if (editForm.dueDate && editForm.dueDate < todayIso) {
      return fail?.(new Error(`Due date cannot be in the past (earliest allowed: ${todayIso}).`))
    }
    setBusy(true)
    try {
      await portalApi.updateDiary(diaryId, {
        subject: editForm.subject,
        title: editForm.title.trim(),
        bodyMarkdown: editForm.bodyMarkdown,
        attachmentsJson: entry?.attachmentsJson || '[]',
        dueDate: editForm.dueDate || null,
        reason: editForm.reason.trim() || 'Content updated',
      })
      notify?.('Homework/Diary updated — revision recorded!')
      setEditMode(false)
      await load()
      onMutated?.()
    } catch (e) {
      fail?.(e)
    } finally {
      setBusy(false)
    }
  }

  const handleWithdraw = async () => {
    if (!withdrawReason.trim()) return fail?.(new Error('Please enter a withdrawal reason.'))
    setBusy(true)
    try {
      await portalApi.withdrawDiary(diaryId, withdrawReason.trim())
      notify?.('Entry withdrawn — hidden from parents with audit trail preserved.')
      setWithdrawOpen(false)
      setWithdrawReason('')
      await load()
      onMutated?.()
    } catch (e) {
      fail?.(e)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex justify-end" onClick={onClose}>
      <div
        role="dialog"
        aria-label="Diary entry details"
        className="w-full max-w-lg bg-white h-full shadow-2xl flex flex-col text-xs overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-b border-slate-200 px-5 py-3.5 flex items-start justify-between gap-3 bg-slate-50">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${statusBadgeClasses(entry?.status)}`}>
                {entry?.status || 'PUBLISHED'}
              </span>
              <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                v{entry?.revisionNo ?? 1}
              </span>
              {entry?.dueDate && (
                <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                  Due: {entry.dueDate}
                </span>
              )}
            </div>
            <h2 className="text-sm font-bold text-slate-900 break-words">{entry?.title || 'Loading…'}</h2>
            {entry && (
              <p className="text-[10.5px] text-slate-500">
                {entry.subject} · {entry.sectionLabel ? formatSectionLabel(entry.sectionLabel) : entry.audience}
                {entry.updatedAt ? ` · Updated ${fmtDateTime(entry.updatedAt)}` : ''}
              </p>
            )}
          </div>
          <button type="button" aria-label="Close diary details" onClick={onClose} className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-slate-100">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {loading && !entry ? (
            <p className="text-center text-slate-400 py-8">Loading diary details…</p>
          ) : !entry ? (
            <p className="text-center text-rose-600 py-8">Unable to load this diary entry.</p>
          ) : (
            <>
              {entry.status === 'WITHDRAWN' && (
                <div className="rounded-lg border border-slate-300 bg-slate-100 px-3.5 py-2.5 text-slate-700 space-y-0.5">
                  <p className="font-bold flex items-center gap-1.5"><Ban className="h-3.5 w-3.5 text-slate-500" /> Entry Withdrawn</p>
                  <p className="text-[11px]">{entry.withdrawReason || 'Retracted by staff.'} Hidden from parent feeds.</p>
                </div>
              )}

              {/* Actions for owner / Principal / Trustee */}
              {detail?.canModify && !editMode && !withdrawOpen && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setEditMode(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 font-bold text-indigo-800 hover:bg-indigo-100"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> Edit Entry
                  </button>
                  <button
                    type="button"
                    onClick={() => setWithdrawOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 font-bold text-rose-700 hover:bg-rose-100"
                  >
                    <Ban className="h-3.5 w-3.5" /> Withdraw
                  </button>
                </div>
              )}

              {/* Edit Form */}
              {editMode && (
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-3.5 space-y-2.5">
                  <p className="font-bold text-indigo-900">Edit Published Entry (creates v{(entry.revisionNo || 1) + 1})</p>
                  <div className="flex flex-wrap gap-2">
                    <input maxLength={160} value={editForm.title} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} placeholder="Title" className="flex-1 min-w-[160px] rounded border bg-white px-2.5 py-1.5" />
                    <input type="date" min={todayIso} value={editForm.dueDate} onChange={(e) => setEditForm({ ...editForm, dueDate: e.target.value })} className="rounded border bg-white px-2 py-1.5" />
                  </div>
                  <textarea rows={4} maxLength={5000} value={editForm.bodyMarkdown} onChange={(e) => setEditForm({ ...editForm, bodyMarkdown: e.target.value })} className="w-full rounded border bg-white p-2" />
                  <input maxLength={300} value={editForm.reason} onChange={(e) => setEditForm({ ...editForm, reason: e.target.value })} placeholder="Reason for update (audit note, optional)" className="w-full rounded border bg-white px-2.5 py-1.5" />
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setEditMode(false)} className="rounded border bg-white px-3 py-1 font-semibold">Cancel</button>
                    <button type="button" disabled={busy} onClick={handleSaveEdit} className="rounded bg-indigo-700 text-white px-3.5 py-1 font-bold disabled:opacity-50">Save Revision</button>
                  </div>
                </div>
              )}

              {/* Withdraw Form */}
              {withdrawOpen && (
                <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-3.5 space-y-2.5">
                  <p className="font-bold text-rose-900">Withdraw Entry (Audit Trail Preserved)</p>
                  <p className="text-[11px] text-rose-800">Parents will no longer see this item, while staff retain full revision history.</p>
                  <input maxLength={300} value={withdrawReason} onChange={(e) => setWithdrawReason(e.target.value)} placeholder="Required reason (e.g. Moved to next week)" className="w-full rounded border border-rose-200 bg-white px-2.5 py-1.5" />
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setWithdrawOpen(false)} className="rounded border bg-white px-3 py-1 font-semibold">Cancel</button>
                    <button type="button" disabled={busy || !withdrawReason.trim()} onClick={handleWithdraw} className="rounded bg-rose-700 text-white px-3.5 py-1 font-bold disabled:opacity-50">Confirm Withdraw</button>
                  </div>
                </div>
              )}

              {/* Full Body */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">Instructions / Message</p>
                <FormattedText text={entry.bodyMarkdown || ''} />
              </div>

              {/* Attachments */}
              {attachments.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <Paperclip className="h-3.5 w-3.5" /> Attachments ({attachments.length})
                  </p>
                  <div className="space-y-1.5">
                    {attachments.map((att, i) => (
                      <button
                        key={att.attachmentId || att.name || i}
                        type="button"
                        onClick={() => handleDownload(att)}
                        className="w-full flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 hover:bg-indigo-50 hover:border-indigo-200 transition text-left"
                      >
                        <span className="font-medium text-slate-800 truncate">{att.name}</span>
                        <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-indigo-700 shrink-0">
                          {att.sizeKB ? `${att.sizeKB} KB` : ''} <Download className="h-3.5 w-3.5" />
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Parent Acknowledgements */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" /> Parent Acknowledgements
                  </p>
                  <span className="font-bold text-slate-800 tabular-nums">
                    {entry.ackCount || 0}{audienceTotal > 0 ? ` / ${audienceTotal}` : ''}
                  </span>
                </div>
                {audienceTotal > 0 && (
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full rounded-full bg-emerald-500" style={{ width: `${ackPct}%` }} />
                  </div>
                )}
                {acks.length === 0 ? (
                  <p className="text-slate-400 text-[11px]">No parent acknowledgements recorded yet.</p>
                ) : (
                  <div className="divide-y divide-slate-100 max-h-40 overflow-y-auto">
                    {acks.map((a) => (
                      <div key={a.studentId} className="py-1.5 flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-800">{a.studentName} {a.sectionLabel ? <span className="text-slate-400 font-normal">({formatSectionLabel(a.sectionLabel)})</span> : null}</span>
                        <span className="text-[10px] text-slate-400">{fmtDateTime(a.ackedAt)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Revision Audit History */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <History className="h-3.5 w-3.5" /> Revision Audit History ({revisions.length})
                </p>
                {revisions.length === 0 ? (
                  <p className="text-slate-400 text-[11px]">Initial version published (no edits yet).</p>
                ) : (
                  <div className="space-y-2">
                    {revisions.map((r) => (
                      <div key={r.id} className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 space-y-0.5">
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <span className="inline-flex items-center gap-1.5">
                            <span className={`rounded-full border px-2 py-0.5 text-[9.5px] font-bold ${statusBadgeClasses(r.action)}`}>{r.action}</span>
                            <strong className="text-slate-800">v{r.revisionNo}</strong>
                          </span>
                          <span className="text-[10px] text-slate-400">{r.changedByName || 'Staff'} · {fmtDateTime(r.changedAt)}</span>
                        </div>
                        <p className="text-[11px] font-medium text-slate-800 truncate">{r.title}</p>
                        {r.reason && <p className="text-[10.5px] text-slate-500">Note: {r.reason}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
