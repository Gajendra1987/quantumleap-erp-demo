import React, { useState, useEffect } from 'react'
import { WifiOff, Wifi, CheckCircle2, Moon, Send, Clock, UserCheck, BookOpen, Plus, Sparkles } from 'lucide-react'
import { SUB_CANDIDATES, STUDENT_KPI_META, computeStudentSubjects, maskPhone } from '../data/mockData'
import TeacherKpiPanel from './TeacherKpiPanel'
import StudentAvatar, { draftAiRemark } from './StudentAvatar'
import RichTextEditor, { FormattedText } from './RichTextEditor'
import AttachmentPicker, { AttachmentChips } from './AttachmentPicker'

export default function TeacherView({
  state, role = 'teacher', initialTab, onChangeTab,
  onToggleAttendance, onMarkAllPresent, onSubmitAttendance,
  onAddDiary, onApproveLeave, onDeclineLeave,
  onUpdateMark, onUpdateSubjectMark, onAddAbsenceSub, onAssignSub,
  onLockExamTerm, onOpenStudent360, onOpenHpc, onSendCheckIn, onToggleGoal, onAddCustomGoal,
  onNotify
}) {
  const [localTab, setLocalTab] = useState(initialTab || 'attendance')
  const tab = initialTab || localTab
  const setTab = (t) => { setLocalTab(t); if (onChangeTab) onChangeTab(t) }
  const [classFilter, setClassFilter] = useState('7A')
  const [attFilter, setAttFilter] = useState('All')
  const [activeTeacherId, setActiveTeacherId] = useState('TK-1')
  const [kpiClassFilter, setKpiClassFilter] = useState('All')
  const [offlineMode, setOfflineMode] = useState(false)
  const [queuedMap, setQueuedMap] = useState(() => {
    try {
      const raw = localStorage.getItem('ql_offline_queue')
      return raw ? JSON.parse(raw) : {}
    } catch { return {} }
  })
  const queuedCount = Object.values(queuedMap).reduce((s, n) => s + Number(n || 0), 0)
  const teacherAllowedClasses = ['7A', '3B']
  const isTeacherScoped = role === 'teacher'
  const [diaryGrade, setDiaryGrade] = useState('7A')
  const [diaryTitle, setDiaryTitle] = useState('')
  const [diaryBody, setDiaryBody] = useState('')
  const [diaryFiles, setDiaryFiles] = useState([])
  const [diarySubject, setDiarySubject] = useState('Mathematics')
  const [diaryConsent, setDiaryConsent] = useState(false)

  const [examTerm, setExamTerm] = useState('Half-Yearly')
  const [marksSubject, setMarksSubject] = useState('Mathematics')
  const [marksClass, setMarksClass] = useState('All')
  const [ttClass, setTtClass] = useState('7A')
  const [newAbsentTeacher, setNewAbsentTeacher] = useState('')
  const [newAbsentPeriod, setNewAbsentPeriod] = useState('Period 3')
  const [newAbsentGrade, setNewAbsentGrade] = useState('3B')
  const [newAbsentSubject, setNewAbsentSubject] = useState('Mathematics')

  const classStudents = state.students.filter((s) => {
    if (s.active === false) return false
    const code = `${s.grade}${s.sec}`
    if (isTeacherScoped && !teacherAllowedClasses.includes(code)) return false
    return classFilter === 'All' || code === classFilter
  })
  const allowedStudentIds = new Set(state.students.filter((s) => !isTeacherScoped || teacherAllowedClasses.includes(`${s.grade}${s.sec}`)).map((s) => s.id))
  const visibleLeaves = state.leaves.filter((lv) => !isTeacherScoped || allowedStudentIds.has(lv.studentId))
  const visibleDiary = state.diary.filter((d) => {
    if (!isTeacherScoped) return true
    if (d.audience === 'internal' && /board directive/i.test(d.subject || '')) return false
    if (d.audience === 'wing_9_12') return false
    return !d.grade || d.grade === 'All' || d.grade === 'Internal' || teacherAllowedClasses.includes(d.grade)
  })
  const activeExamMeta = (state.examTermsMaster || []).find((ex) => ex.name === examTerm)
  const isTermLocked = !!activeExamMeta?.locked
  const absentCount = classStudents.filter((s) => s.status === 'A').length
  const leaveCount = classStudents.filter((s) => s.status === 'L').length
  const shownAttStudents = classStudents.filter((s) => attFilter === 'All' || s.status === attFilter)

  const handleSubmitAttendance = () => {
    if (offlineMode) {
      const next = { ...queuedMap, [classFilter]: classStudents.length }
      setQueuedMap(next)
      try { localStorage.setItem('ql_offline_queue', JSON.stringify(next)) } catch {}
      onNotify(`Saved ${classStudents.length} ${classFilter} rows locally in Offline Queue (persisted across reloads). Turn off Offline Mode to sync!`)
    } else {
      setQueuedMap({})
      try { localStorage.removeItem('ql_offline_queue') } catch {}
      onSubmitAttendance(absentCount, classFilter)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            {{
              attendance: '10-Sec Attendance',
              diary: 'Diary & Leave Requests',
              marks: 'Marks Grid & NEP 2020 HPC',
              timetable: 'Weekly Period Timetable',
              subs: 'Auto-Substitution',
              'my-kpi': 'My KPIs & Trend Coaching',
              'class-kpi': 'My Classes Student KPIs',
            }[tab] || 'Teacher & Academic Portal'}
          </h1>
          <p className="text-xs text-slate-500">Academics · Switch sub-views from the collapsible left navigation</p>
        </div>
      </div>

      {/* ATTENDANCE (Full-Width 2-Column Classroom Cockpit) */}
      {tab === 'attendance' && (() => {
        const presentCount = classStudents.length - absentCount - leaveCount
        const livePct = classStudents.length ? Math.round(((presentCount + leaveCount) / classStudents.length) * 100) : 100
        const absentStudents = classStudents.filter((s) => s.status === 'A')
        const leaveStudents = classStudents.filter((s) => s.status === 'L')
        const pendingLeavesCount = visibleLeaves.filter((l) => l.status === 'pending').length

        return (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            {/* Left Main Roll-Call Grid */}
            <div className="xl:col-span-8 rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <select value={classFilter} onChange={(e) => setClassFilter(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-900">
                    <option value="7A">Grade 7A</option>
                    <option value="3B">Grade 3B</option>
                    <option value="All">All Classes</option>
                  </select>
                  <button onClick={() => onMarkAllPresent(classFilter)} className="text-xs font-semibold text-indigo-700 hover:underline">Mark All Present</button>
                </div>
                <button
                  onClick={() => {
                    const next = !offlineMode
                    setOfflineMode(next)
                    if (!next && queuedCount > 0) {
                      const syncedClasses = Object.keys(queuedMap)
                      setQueuedMap({})
                      try { localStorage.removeItem('ql_offline_queue') } catch {}
                      onSubmitAttendance(absentCount, syncedClasses.join(', ') || classFilter)
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition ${offlineMode ? 'bg-amber-50 border-amber-300 text-amber-800' : 'bg-emerald-50 border-emerald-200 text-emerald-800'}`}
                >
                  {offlineMode ? <><WifiOff className="h-3.5 w-3.5" /> Offline Sim ON</> : <><Wifi className="h-3.5 w-3.5" /> Online</>}
                </button>
              </div>

              {offlineMode && (
                <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-xs text-amber-900 font-medium">
                  Zero classroom signal simulated — attendance writes to local SQLite queue {queuedCount > 0 ? `(${queuedCount} waiting)` : ''}.
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-100 bg-white text-[11px]">
                <div className="flex flex-wrap items-center gap-1.5">
                  {[['All', `All (${classStudents.length})`], ['P', `Present (${presentCount})`], ['A', `Absent (${absentCount})`], ['L', `On Leave (${leaveCount})`]].map(([k, lbl]) => (
                    <button key={k} onClick={() => setAttFilter(k)} className={`rounded-full px-3 py-1 font-semibold border transition ${attFilter === k ? 'bg-indigo-700 text-white border-indigo-700' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'}`}>{lbl}</button>
                  ))}
                </div>
                <span className="text-[11px] text-slate-400 hidden sm:inline">Tap P / A / L · instant WhatsApp preview on right</span>
              </div>

              {shownAttStudents.length === 0 ? (
                <div className="py-12 px-4 text-center space-y-2">
                  <UserCheck className="h-8 w-8 mx-auto text-emerald-500" />
                  <p className="text-sm font-semibold text-slate-800">Nobody marked {attFilter === 'A' ? 'Absent' : attFilter === 'L' ? 'On Leave' : 'here'} right now!</p>
                  <button onClick={() => setAttFilter('All')} className="text-xs font-semibold text-indigo-700 hover:underline">Show all students</button>
                </div>
              ) : (
                <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                  {shownAttStudents.map((s) => (
                    <div
                      key={s.id}
                      className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 transition ${
                        s.status === 'A'
                          ? 'border-rose-200 bg-rose-50/40'
                          : s.status === 'L'
                            ? 'border-amber-200 bg-amber-50/40'
                            : 'border-slate-200 bg-white hover:border-indigo-200'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <StudentAvatar name={s.name} id={s.id} />
                        <div className="min-w-0">
                          <button onClick={() => onOpenStudent360(s)} className="text-sm font-semibold text-slate-900 hover:text-indigo-700 truncate block text-left">
                            {s.name} <span className="text-[11px] font-normal text-slate-400">· {s.grade}{s.sec}</span>
                          </button>
                          <p className="text-[11px] text-slate-500 truncate">{s.id}{s.leaveNote ? ` · ${s.leaveNote}` : ''}</p>
                        </div>
                      </div>
                      <div className="flex gap-1.5 shrink-0">
                        {[['P', 'bg-emerald-600 text-white border-emerald-600'], ['A', 'bg-rose-600 text-white border-rose-600'], ['L', 'bg-amber-500 text-white border-amber-500']].map(([code, cls]) => (
                          <button key={code} onClick={() => onToggleAttendance(s.id, code)} className={`h-9 w-9 rounded-lg border text-xs font-bold transition ${s.status === code ? cls : 'border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100'}`}>{code}</button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="border-t border-slate-200 bg-slate-50 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-600"><strong className="text-rose-700">{absentCount} Absent</strong> · <strong className="text-amber-700">{leaveCount} On Leave</strong> · Push → WA alert in &lt;60s</p>
                <button onClick={handleSubmitAttendance} className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-indigo-800 shadow-xs">
                  <Send className="h-3.5 w-3.5" /> {offlineMode ? 'Save Offline' : 'Submit & Alert Parents'}
                </button>
              </div>
            </div>

            {/* Right Live Session Summary & Quick Actions */}
            <div className="xl:col-span-4 space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3.5 shadow-xs">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-900">Today&apos;s Roll Summary</h2>
                  <span className="rounded-full bg-indigo-50 border border-indigo-100 px-2.5 py-0.5 text-[10px] font-bold text-indigo-800">{classFilter === 'All' ? 'All Classes' : `Grade ${classFilter}`}</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5 text-center">
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3">
                    <p className="text-2xl font-extrabold tabular-nums text-emerald-700">{presentCount}</p>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">Present</p>
                  </div>
                  <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-3">
                    <p className="text-2xl font-extrabold tabular-nums text-rose-700">{absentCount}</p>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-rose-800">Absent</p>
                  </div>
                  <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3">
                    <p className="text-2xl font-extrabold tabular-nums text-amber-700">{leaveCount}</p>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-amber-800">On Leave</p>
                  </div>
                  <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-3">
                    <p className="text-2xl font-extrabold tabular-nums text-indigo-800">{livePct}%</p>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-900">Accounted</p>
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden flex">
                    <div className="bg-emerald-600 h-full transition-all" style={{ width: `${(presentCount / Math.max(1, classStudents.length)) * 100}%` }} />
                    <div className="bg-amber-500 h-full transition-all" style={{ width: `${(leaveCount / Math.max(1, classStudents.length)) * 100}%` }} />
                    <div className="bg-rose-600 h-full transition-all" style={{ width: `${(absentCount / Math.max(1, classStudents.length)) * 100}%` }} />
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5 shadow-xs">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">WhatsApp Absent Alerts Queue</h3>
                {absentStudents.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-emerald-200 bg-emerald-50/50 p-4 text-center text-xs text-emerald-800 font-medium">
                    <CheckCircle2 className="h-5 w-5 mx-auto mb-1 text-emerald-600" />
                    Zero absentees marked — no parent alerts queued!
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {absentStudents.map((s) => (
                      <div key={s.id} className="flex items-center justify-between rounded-lg border border-rose-200 bg-rose-50/50 px-3 py-2 text-xs">
                        <span className="font-semibold text-rose-900">{s.name}</span>
                        <span className="text-[10px] text-rose-700 font-mono">{isTeacherScoped ? maskPhone(s.phone) : s.phone}</span>
                      </div>
                    ))}
                  </div>
                )}
                {leaveStudents.length > 0 && (
                  <p className="text-[11px] text-slate-500 pt-1">
                    <strong>Pre-approved leave:</strong> {leaveStudents.map((s) => s.name.split(' ')[0]).join(', ')} (auto-skipped from absent alerts)
                  </p>
                )}
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2 shadow-xs">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Leave Requests Pending Review</h3>
                {pendingLeavesCount === 0 ? (
                  <p className="text-xs text-slate-500">No pending parent leave requests for today.</p>
                ) : (
                  <div className="space-y-1.5">
                    {visibleLeaves.filter((l) => l.status === 'pending').map((lv) => (
                      <div key={lv.id} className="rounded-lg border border-amber-200 bg-amber-50/50 p-2.5 text-xs space-y-2">
                        <div>
                          <strong className="text-slate-900">{lv.studentName}</strong>
                          <p className="text-[11px] text-slate-600">{lv.dates} · {lv.reason}</p>
                        </div>
                        <div className="flex gap-1.5">
                          <button onClick={() => onApproveLeave(lv.id)} className="flex-1 rounded bg-emerald-600 py-1 text-[10px] font-bold text-white hover:bg-emerald-700">Approve (L)</button>
                          <button onClick={() => onDeclineLeave(lv.id)} className="flex-1 rounded border border-slate-300 bg-white py-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-100">Decline</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <p className="text-[11px] text-slate-400 pt-1">
                  All other screens (Diary &amp; Leaves, Marks, Timetable, My KPIs, My Classes) live in the left menu.
                </p>
              </div>
            </div>
          </div>
        )
      })()}

      {/* DIARY & LEAVES */}
      {tab === 'diary' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-100 px-3.5 py-2 text-xs text-slate-700">
              <Moon className="h-4 w-4 text-indigo-600 shrink-0" />
              <span><strong>Teacher Quiet Hours Active (6:00 PM – 8:00 AM):</strong> Personal number hidden; parent replies queued till morning.</span>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold flex items-center gap-2"><BookOpen className="h-4 w-4 text-indigo-600" /> Post Homework / Circular</h2>
                <span className="text-[10px] font-semibold text-slate-400">Rich Formatting + File Attachments</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <select value={diaryGrade} onChange={(e) => setDiaryGrade(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold">
                  <option value="7A">Grade 7A</option><option value="3B">Grade 3B</option><option value="All">All My Classes</option>
                </select>
                <select value={diarySubject} onChange={(e) => setDiarySubject(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold">
                  {['Mathematics', 'Science', 'English', 'Social Studies', 'Notice'].map((s) => <option key={s}>{s}</option>)}
                </select>
                <input value={diaryTitle} onChange={(e) => setDiaryTitle(e.target.value)} placeholder="Short title (e.g. Science Ch.5 — Force & Motion Worksheet)" className="flex-1 min-w-[220px] rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none focus:border-indigo-600" />
              </div>
              <RichTextEditor
                value={diaryBody}
                onChange={setDiaryBody}
                rows={4}
                placeholder={'## Instructions\n- Solve **Q1 to Q5** in your fair notebook\n- Bring *colored pencils* for the labeled diagram\n1. Submit before Friday 9:00 AM'}
              />
              <AttachmentPicker
                files={diaryFiles}
                onChange={setDiaryFiles}
                label="Attach Worksheet / Notes"
                sampleLabel="science-ch5-worksheet.pdf"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
                <label className="inline-flex items-center gap-2 text-[11px] text-slate-600 cursor-pointer">
                  <input type="checkbox" checked={diaryConsent} onChange={(e) => setDiaryConsent(e.target.checked)} className="accent-indigo-700" /> Require parent acknowledgement / consent checkbox
                </label>
                <button
                  onClick={() => {
                    if (!diaryTitle.trim()) return
                    onAddDiary({ grade: diaryGrade, subject: diarySubject, title: diaryTitle.trim(), body: diaryBody.trim(), attachments: diaryFiles, consentRequired: diaryConsent })
                    setDiaryTitle(''); setDiaryBody(''); setDiaryFiles([]); setDiaryConsent(false)
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-800"
                >
                  <Send className="h-3.5 w-3.5" /> Post to Class Diary
                </button>
              </div>
            </div>
            <div className="space-y-2.5">
              {visibleDiary.map((d) => (
                <div key={d.id} className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <span className="rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">{d.subject}</span>
                      {d.consentRequired && <span className="ml-1.5 rounded bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-semibold text-amber-800">Consent Req.</span>}
                      <p className="text-sm font-semibold text-slate-900 mt-1">{d.title}</p>
                      {d.body && <div className="mt-1.5 rounded-lg bg-slate-50 border border-slate-100 p-2.5 text-xs"><FormattedText text={d.body} /></div>}
                      {d.attachments && d.attachments.length > 0 && <div className="mt-2"><AttachmentChips files={d.attachments} compact /></div>}
                      <p className="text-[11px] text-slate-500 mt-1.5">{d.meta}</p>
                    </div>
                    <div className="text-right shrink-0"><p className="text-sm font-bold tabular-nums text-emerald-700">{d.ack}/{d.total}</p><p className="text-[10px] text-slate-400">Read receipts</p></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-4 space-y-3 h-fit">
            <h2 className="text-sm font-bold text-slate-900">Parent Leave Requests</h2>
            {visibleLeaves.map((lv) => (
              <div key={lv.id} className="rounded-lg border border-slate-200 p-3 space-y-2 bg-slate-50/50">
                <div className="flex justify-between text-xs"><strong>{lv.studentName}</strong><span className="text-slate-500">{lv.dates}</span></div>
                <p className="text-xs text-slate-600">{lv.reason}</p>
                {lv.attachments && lv.attachments.length > 0 && <AttachmentChips files={lv.attachments} compact />}
                {lv.status === 'pending' ? (
                  <div className="flex gap-2">
                    <button onClick={() => onApproveLeave(lv.id)} className="flex-1 rounded-md bg-emerald-600 py-1.5 text-xs font-semibold text-white">Approve (Marks L)</button>
                    <button onClick={() => onDeclineLeave(lv.id)} className="flex-1 rounded-md border border-slate-300 bg-white py-1.5 text-xs font-semibold text-slate-700">Decline</button>
                  </div>
                ) : (
                  <span className={`inline-flex items-center gap-1 text-[11px] font-semibold ${lv.status === 'approved' ? 'text-emerald-700' : 'text-rose-700'}`}>
                    <CheckCircle2 className="h-3.5 w-3.5" /> {lv.status === 'approved' ? 'Approved — synced as L' : 'Declined'}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MARKS & NEP HPC */}
      {tab === 'marks' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  Marks Grid &amp; NEP 2020 HPC Remarks
                  <span className="rounded-full bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[10px] font-bold text-indigo-800">{examTerm} · {marksSubject}</span>
                </h2>
                <p className="text-[11px] text-slate-500">Pick Subject, Term &amp; Class — edits sync live with Marksheet Register &amp; printable HPC</p>
              </div>
              <select aria-label="Select exam term" value={examTerm} onChange={(e) => setExamTerm(e.target.value)} className="rounded border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold">
                <option>PT-1</option><option>Half-Yearly</option><option>Pre-Board</option><option>Annual</option>
              </select>
              <select aria-label="Select subject" value={marksSubject} onChange={(e) => setMarksSubject(e.target.value)} className="rounded border border-indigo-300 bg-indigo-50/70 px-2.5 py-1.5 text-xs font-bold text-indigo-900">
                {(state.subjectsMaster?.length ? state.subjectsMaster.map((x) => x.name) : ['Mathematics', 'Science', 'English', 'Social Studies', '2nd Language']).map((sub) => (
                  <option key={sub} value={sub}>{sub}</option>
                ))}
              </select>
              <select aria-label="Filter class" value={marksClass} onChange={(e) => setMarksClass(e.target.value)} className="rounded border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold">
                <option value="All">All Classes</option><option value="7A">Grade 7A</option><option value="3B">Grade 3B</option>
              </select>
            </div>
            <button
              disabled={isTermLocked}
              onClick={() => onLockExamTerm ? onLockExamTerm(examTerm) : onNotify(`${examTerm} · ${marksSubject} marks locked & queued for PDF pre-render!`)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold text-white ${isTermLocked ? 'bg-emerald-700 cursor-default' : 'bg-indigo-700 hover:bg-indigo-800'}`}
            >
              {isTermLocked ? `🔒 ${examTerm} Locked` : 'Lock & Pre-Render PDFs'}
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2">Student</th>
                  <th className="px-4 py-2">Class</th>
                  <th className="px-4 py-2">{marksSubject} (/100)</th>
                  <th className="px-4 py-2">Grade</th>
                  <th className="px-4 py-2">NEP 360° Remark ({marksSubject})</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.students.filter((s) => {
                  if (s.active === false) return false
                  const code = `${s.grade}${s.sec}`
                  if (isTeacherScoped && !teacherAllowedClasses.includes(code)) return false
                  return marksClass === 'All' || code === marksClass
                }).map((s) => {
                  const key = `${examTerm}::${marksSubject}::${s.id}`
                  const savedCell = state.subjectMarks?.[key]
                  const baseRecord = state.marks[s.id] || { score: 80, remark: '' }
                  const computed = computeStudentSubjects(s, baseRecord, 'CBSE', examTerm, state.subjectMarks, state.subjectsMaster)
                  const subjEntry = computed.subjects.find((x) => x.name === marksSubject)
                  const m = savedCell || {
                    score: examTerm === 'Half-Yearly' && marksSubject === 'Mathematics' ? baseRecord.score : (subjEntry?.total ?? baseRecord.score),
                    remark: examTerm === 'Half-Yearly' && marksSubject === 'Mathematics' ? (baseRecord.remark || '') : '',
                    attachments: examTerm === 'Half-Yearly' && marksSubject === 'Mathematics' ? (baseRecord.attachments || []) : [],
                  }
                  const g = m.score >= 91 ? 'A1' : m.score >= 81 ? 'A2' : m.score >= 71 ? 'B1' : m.score >= 61 ? 'B2' : m.score >= 51 ? 'C1' : 'C2'
                  const updateCell = (next) => {
                    if (onUpdateSubjectMark) onUpdateSubjectMark(examTerm, marksSubject, s.id, next)
                    else onUpdateMark(s.id, next)
                  }
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2">
                        <div className="flex items-center gap-2.5">
                          <StudentAvatar name={s.name} id={s.id} />
                          <span className="font-semibold text-slate-900">{s.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-2 text-slate-500">{s.grade}{s.sec}</td>
                      <td className="px-4 py-2"><input type="number" disabled={isTermLocked} min={0} max={100} value={m.score} onChange={(e) => updateCell({ ...m, score: Math.min(100, Math.max(0, Number(e.target.value))) })} className="w-20 rounded border border-slate-300 px-2 py-1 font-bold tabular-nums disabled:bg-slate-100 disabled:text-slate-500" /></td>
                      <td className="px-4 py-2 font-bold text-indigo-700">{g}</td>
                      <td className="px-4 py-2">
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-1.5">
                            <textarea rows={2} disabled={isTermLocked} placeholder={`Add ${marksSubject} observation / feedback...`} value={m.remark} onChange={(e) => updateCell({ ...m, remark: e.target.value })} className="flex-1 min-w-[220px] rounded border border-slate-200 px-2.5 py-1 text-slate-700 focus:border-indigo-500 outline-none disabled:bg-slate-100" />
                            <button
                              disabled={isTermLocked}
                              title={`AI Draft ${marksSubject} remark from score & attendance`}
                              onClick={() => {
                                const d = draftAiRemark(s, m, STUDENT_KPI_META[s.id])
                                updateCell({ ...m, remark: d.text })
                                onNotify(`AI drafted ${marksSubject} remark (${d.evidence})`)
                              }}
                              className="inline-flex items-center gap-1 shrink-0 rounded-md bg-indigo-50 border border-indigo-200 px-2 py-1 text-[10px] font-bold text-indigo-800 hover:bg-indigo-100 disabled:opacity-40"
                            >
                              <Sparkles className="h-3 w-3" /> Draft
                            </button>
                          </div>
                          {!isTermLocked && (
                          <AttachmentPicker
                            compact
                            files={m.attachments || []}
                            onChange={(files) => updateCell({ ...m, attachments: files })}
                            label={`Attach ${marksSubject} sheet / rubric`}
                          />
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* WEEKLY TIMETABLE */}
      {tab === 'timetable' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Weekly Period Timetable (Grade {ttClass})</h2>
              <p className="text-[11px] text-slate-500">Live substitution overlays highlighted in amber · Zero period clashes</p>
            </div>
            <div className="flex gap-1 rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs">
              {['7A', '3B'].map((cls) => (
                <button key={cls} onClick={() => setTtClass(cls)} className={`rounded px-3 py-1 font-semibold ${ttClass === cls ? 'bg-indigo-700 text-white' : 'text-slate-600'}`}>Grade {cls}</button>
              ))}
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase text-slate-500 border-b border-slate-200">
                <tr><th className="px-3 py-2">Period</th><th className="px-3 py-2">Mon</th><th className="px-3 py-2">Tue</th><th className="px-3 py-2">Wed</th><th className="px-3 py-2">Thu</th><th className="px-3 py-2">Fri</th><th className="px-3 py-2">Sat</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(ttClass === '7A'
                  ? [
                      ['P1 (8:25)', 'Math · SV', 'Sci · SJ', 'Math · SV', 'Eng · PS', 'Math · SV', 'Sports'],
                      ['P2 (9:10)', 'Eng · PS', 'Math · SV', 'SST · RK', 'Sci · SJ', 'Hindi · MG', 'Club'],
                      ['P3 (9:55)', 'Sci · SJ', 'SST · RK', 'Eng · PS', 'Math · SV', 'Lab · SJ', 'Art'],
                      ['P4 (11:00)', 'SST · RK', 'Hindi · MG', 'Sci · SJ', 'Coding', 'Eng · PS', 'PTM / Act.'],
                      ['P5 (11:45)', 'Hindi · MG', 'Eng · PS', 'Coding', 'SST · RK', 'Library', '—'],
                    ]
                  : [
                      ['P1 (8:25)', 'Math · KR', 'Eng · PS', 'Math · KR', 'EVS · SJ', 'Math · KR', 'Art'],
                      ['P2 (9:10)', 'Eng · PS', 'Math · KR', 'Hindi · MG', 'Math · KR', 'EVS · SJ', 'Sports'],
                      ['P3 (9:55)', 'EVS · SJ', 'Hindi · MG', 'Eng · PS', 'Coding', 'Eng · PS', 'Story'],
                      ['P4 (11:00)', 'Music', 'EVS · SJ', 'Math · SV', 'Hindi · MG', 'Library', '—'],
                    ]
                ).map((row) => {
                  const pNum = row[0].split(' ')[0].replace('P', 'Period ')
                  const activeSub = state.substitutions.find((x) => x.grade === ttClass && x.period === pNum)
                  return (
                    <tr key={row[0]}>
                      <td className="px-3 py-2.5 font-bold text-slate-700 whitespace-nowrap">{row[0]}</td>
                      {row.slice(1).map((cell, idx) => {
                        const isSub = idx === 0 && activeSub
                        return (
                          <td key={idx} className={`px-3 py-2.5 ${isSub ? 'bg-amber-50 border border-amber-200' : ''}`}>
                            <span className="font-medium text-slate-800">{cell}</span>
                            {isSub && (
                              <div className="text-[10px] font-bold text-amber-800 mt-0.5">
                                {activeSub.assignedTo ? `Sub: ${activeSub.assignedTo}` : 'Needs Sub →'}
                              </div>
                            )}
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

      {/* AUTO-SUBSTITUTION */}
      {tab === 'subs' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-4 space-y-3 h-fit">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2"><Plus className="h-4 w-4 text-indigo-600" /> Log Teacher Absence</h2>
            <input value={newAbsentTeacher} onChange={(e) => setNewAbsentTeacher(e.target.value)} placeholder="Teacher name (e.g. Mrs. Meena Joshi)" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" />
            <div className="grid grid-cols-3 gap-2 text-xs">
              <select value={newAbsentPeriod} onChange={(e) => setNewAbsentPeriod(e.target.value)} className="rounded border border-slate-300 px-2 py-2 bg-white">{['Period 1','Period 2','Period 3','Period 4','Period 5'].map((p) => <option key={p}>{p}</option>)}</select>
              <select value={newAbsentGrade} onChange={(e) => setNewAbsentGrade(e.target.value)} className="rounded border border-slate-300 px-2 py-2 bg-white">{['7A','3B','8A','5C'].map((g) => <option key={g}>{g}</option>)}</select>
              <select value={newAbsentSubject} onChange={(e) => setNewAbsentSubject(e.target.value)} className="rounded border border-slate-300 px-2 py-2 bg-white">{['Mathematics','Science','English','SST','Hindi'].map((s) => <option key={s}>{s}</option>)}</select>
            </div>
            <button onClick={() => { if (!newAbsentTeacher.trim()) return; onAddAbsenceSub({ absentTeacher: newAbsentTeacher.trim(), period: newAbsentPeriod, grade: newAbsentGrade, subject: newAbsentSubject }); setNewAbsentTeacher('') }} className="w-full rounded-lg bg-indigo-700 py-2 text-xs font-bold text-white">Find Free Substitutes</button>
          </div>

          <div className="lg:col-span-7 space-y-3">
            {state.substitutions.map((sub) => (
              <div key={sub.id} className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-slate-900 flex items-center gap-2"><Clock className="h-4 w-4 text-amber-600" /> {sub.absentTeacher} — {sub.period} ({sub.grade} {sub.subject})</p>
                    <p className="text-[11px] text-slate-500">{sub.assignedTo ? `Covered by ${sub.assignedTo}` : 'Unassigned — auto-ranked free teachers below'}</p>
                  </div>
                  {sub.assignedTo && <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">Assigned ✓</span>}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {SUB_CANDIDATES.map((t) => (
                    <button key={t.id} disabled={!t.free} onClick={() => onAssignSub(sub.id, t.name)} className={`rounded-lg border p-2.5 text-left text-xs transition ${sub.assignedTo === t.name ? 'border-emerald-600 bg-emerald-50' : t.free ? 'border-slate-200 hover:border-indigo-400' : 'border-slate-100 bg-slate-50 opacity-50 cursor-not-allowed'}`}>
                      <p className="font-bold text-slate-900">{t.name}</p>
                      <p className="text-[10px] text-slate-500">{t.match}</p>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      {/* TEACHER SELF KPI VIEW */}
      {tab === 'my-kpi' && (
        <TeacherKpiPanel
          mode="self"
          role={role}
          state={state}
          teacherId={activeTeacherId}
          onChangeTeacher={(id) => { setActiveTeacherId(id); setKpiClassFilter('All') }}
          selectedClass={kpiClassFilter}
          onChangeClass={setKpiClassFilter}
          onSwitchToMyClasses={(cls) => { setKpiClassFilter(cls); setTab('class-kpi') }}
          onOpenStudent360={onOpenStudent360}
          onOpenHpc={onOpenHpc}
          onSendCheckIn={onSendCheckIn}
          onToggleGoal={onToggleGoal}
          onAddCustomGoal={onAddCustomGoal}
        />
      )}

      {/* MY CLASSES STUDENT KPI VIEW */}
      {tab === 'class-kpi' && (
        <TeacherKpiPanel
          mode="students"
          role={role}
          state={state}
          teacherId={activeTeacherId}
          onChangeTeacher={(id) => { setActiveTeacherId(id); setKpiClassFilter('All') }}
          selectedClass={kpiClassFilter}
          onChangeClass={setKpiClassFilter}
          onSwitchToMyClasses={(cls) => setKpiClassFilter(cls)}
          onOpenStudent360={onOpenStudent360}
          onOpenHpc={onOpenHpc}
          onSendCheckIn={onSendCheckIn}
          onToggleGoal={onToggleGoal}
          onAddCustomGoal={onAddCustomGoal}
        />
      )}
    </div>
  )
}
