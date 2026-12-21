import React, { useState, useEffect } from 'react'
import { WifiOff, Wifi, CheckCircle2, Moon, Send, Clock, UserCheck, BookOpen } from 'lucide-react'
import { SUB_CANDIDATES } from '../data/mockData'

export default function TeacherView({ state, initialTab, onToggleAttendance, onSubmitAttendance, onAddDiary, onApproveLeave, onNotify }) {
  const [tab, setTab] = useState(initialTab || 'attendance')
  const [offlineMode, setOfflineMode] = useState(false)
  const [queuedCount, setQueuedCount] = useState(0)
  const [diaryTitle, setDiaryTitle] = useState('')
  const [marks, setMarks] = useState({ 'ADM-101': 88, 'ADM-102': 94, 'ADM-103': 79, 'ADM-104': 91, 'ADM-105': 83 })
  const [assignedSub, setAssignedSub] = useState(null)

  useEffect(() => { if (initialTab) setTab(initialTab) }, [initialTab])

  const grade7 = state.students.filter((s) => s.grade === '7')
  const absentCount = grade7.filter((s) => s.status === 'A').length

  const handleSubmitAttendance = () => {
    if (offlineMode) {
      setQueuedCount(grade7.length)
      onNotify(`Saved ${grade7.length} rows locally in SQLite (Offline Queue). Turn off Offline Mode to sync!`)
    } else {
      setQueuedCount(0)
      onSubmitAttendance(absentCount)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Teacher & Academic Portal</h1>
          <p className="text-xs text-slate-500">Grade 7A · 10-second offline attendance, Quiet Hours, NEP HPC & Auto-Substitution</p>
        </div>
        <div className="flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
          {[
            ['attendance', '10-Sec Attendance'],
            ['diary', 'Diary & Leaves'],
            ['marks', 'Marks & NEP HPC'],
            ['subs', 'Auto-Substitution'],
          ].map(([k, label]) => (
            <button key={k} onClick={() => setTab(k)} className={`rounded-md px-3 py-1.5 font-medium transition ${tab === k ? 'bg-indigo-700 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'attendance' && (
        <div className="max-w-2xl mx-auto rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-3">
            <div>
              <p className="text-sm font-bold text-slate-900">Grade 7A · Period 1 (Morning)</p>
              <p className="text-[11px] text-slate-500">All default to <strong>Present (P)</strong> — tap only absentees</p>
            </div>
            <button
              onClick={() => {
                const next = !offlineMode
                setOfflineMode(next)
                if (!next && queuedCount > 0) {
                  setQueuedCount(0)
                  onSubmitAttendance(absentCount)
                }
              }}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition ${offlineMode ? 'bg-amber-50 border-amber-300 text-amber-800' : 'bg-emerald-50 border-emerald-200 text-emerald-800'}`}
            >
              {offlineMode ? <><WifiOff className="h-3.5 w-3.5" /> Offline Sim ON</> : <><Wifi className="h-3.5 w-3.5" /> Online</>}
            </button>
          </div>

          {offlineMode && (
            <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-xs text-amber-900 font-medium">
              Zero classroom signal simulated — attendance writes to local SQLite queue {queuedCount > 0 ? `(${queuedCount} rows waiting)` : ''}.
            </div>
          )}

          <div className="divide-y divide-slate-100">
            {grade7.map((s) => (
              <div key={s.id} className="flex items-center justify-between px-4 py-2.5 min-h-[52px]">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{s.name}</p>
                  <p className="text-[11px] text-slate-500">{s.id}{s.leaveNote ? ` · ${s.leaveNote}` : ''}</p>
                </div>
                <div className="flex gap-1.5">
                  {[
                    ['P', 'bg-emerald-600 text-white border-emerald-600', 'Present'],
                    ['A', 'bg-rose-600 text-white border-rose-600', 'Absent'],
                    ['L', 'bg-amber-500 text-white border-amber-500', 'Leave'],
                  ].map(([code, activeCls]) => (
                    <button
                      key={code}
                      onClick={() => onToggleAttendance(s.id, code)}
                      className={`h-10 w-10 rounded-lg border text-xs font-bold transition ${s.status === code ? activeCls : 'border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100'}`}
                    >
                      {code}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-slate-200 bg-slate-50 p-3.5 flex items-center justify-between gap-3">
            <p className="text-xs text-slate-600">
              <strong className="text-rose-700">{absentCount} Absent</strong> · Push → WhatsApp alert in &lt;60s
            </p>
            <button onClick={handleSubmitAttendance} className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-800">
              <Send className="h-3.5 w-3.5" /> {offlineMode ? 'Save Offline' : 'Submit & Alert Parents'}
            </button>
          </div>
        </div>
      )}

      {tab === 'diary' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-100 px-3.5 py-2 text-xs text-slate-700">
              <Moon className="h-4 w-4 text-indigo-600 shrink-0" />
              <span><strong>Teacher Quiet Hours Active (6:00 PM – 8:00 AM):</strong> Your personal number is hidden. Parent replies are queued till morning.</span>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2"><BookOpen className="h-4 w-4 text-indigo-600" /> Post Homework / Circular</h2>
              <div className="flex gap-2">
                <input value={diaryTitle} onChange={(e) => setDiaryTitle(e.target.value)} placeholder="e.g. Science Chapter 5 worksheet (auto-compress photo <150 KB)" className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none focus:border-indigo-600" />
                <button
                  onClick={() => { if (!diaryTitle.trim()) return; onAddDiary(diaryTitle); setDiaryTitle('') }}
                  className="rounded-lg bg-indigo-700 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-800"
                >
                  Post
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              {state.diary.map((d) => (
                <div key={d.id} className="rounded-xl border border-slate-200 bg-white p-4 flex items-center justify-between">
                  <div>
                    <span className="rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">{d.subject}</span>
                    <p className="text-sm font-semibold text-slate-900 mt-1">{d.title}</p>
                    <p className="text-[11px] text-slate-500">{d.meta}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold tabular-nums text-emerald-700">{d.ack}/{d.total}</p>
                    <p className="text-[10px] text-slate-400">Read receipts</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-4 space-y-3 h-fit">
            <h2 className="text-sm font-bold text-slate-900">Parent Leave Requests</h2>
            {state.leaves.map((lv) => (
              <div key={lv.id} className="rounded-lg border border-slate-200 p-3 space-y-2 bg-slate-50/50">
                <div className="flex justify-between text-xs">
                  <strong className="text-slate-900">{lv.studentName}</strong>
                  <span className="text-slate-500">{lv.dates}</span>
                </div>
                <p className="text-xs text-slate-600">{lv.reason}</p>
                {lv.status === 'pending' ? (
                  <button onClick={() => onApproveLeave(lv.id)} className="w-full rounded-md bg-emerald-600 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700">1-Tap Approve (Auto-marks L)</button>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700"><CheckCircle2 className="h-3.5 w-3.5" /> Approved — synced to attendance</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'marks' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-4 py-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Excel-Style Marks Entry & NEP 2020 HPC Snippet</h2>
              <p className="text-[11px] text-slate-500">Half-Yearly Mathematics (Max: 100) · Supports paste from Excel</p>
            </div>
            <button onClick={() => onNotify('Report card PDFs queued for overnight Cloudflare R2 pre-render!')} className="rounded-lg bg-indigo-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-800">Lock & Pre-Render PDFs</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2">Student</th>
                  <th className="px-4 py-2">Score (/100)</th>
                  <th className="px-4 py-2">CBSE Grade</th>
                  <th className="px-4 py-2">NEP 360° Holistic Tag</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.students.slice(0, 5).map((s) => {
                  const sc = marks[s.id] ?? 80
                  const grade = sc >= 91 ? 'A1' : sc >= 81 ? 'A2' : sc >= 71 ? 'B1' : 'B2'
                  return (
                    <tr key={s.id}>
                      <td className="px-4 py-2 font-semibold text-slate-900">{s.name}</td>
                      <td className="px-4 py-2">
                        <input
                          type="number" min={0} max={100} value={sc}
                          onChange={(e) => setMarks({ ...marks, [s.id]: Math.min(100, Math.max(0, Number(e.target.value))) })}
                          className="w-20 rounded border border-slate-300 px-2 py-1 font-bold tabular-nums focus:border-indigo-600 outline-none"
                        />
                      </td>
                      <td className="px-4 py-2 font-bold text-indigo-700">{grade}</td>
                      <td className="px-4 py-2 text-slate-600">Strong problem-solver · Collaborative peer learner (EN Voice-Note ready)</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'subs' && (
        <div className="max-w-xl rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2"><Clock className="h-4 w-4 text-amber-600" /> Morning Auto-Substitution Engine</h2>
              <p className="text-xs text-slate-500">Mr. A. Sharma marked sick leave at 7:15 AM · Period 2 — Grade 7A Mathematics</p>
            </div>
          </div>
          <div className="space-y-2.5">
            {SUB_CANDIDATES.map((t) => (
              <div key={t.id} className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{t.name} <span className="text-xs font-normal text-slate-500">· {t.subject}</span></p>
                  <p className="text-[11px] text-slate-500">{t.load} · <span className={t.free ? 'text-emerald-700 font-semibold' : 'text-rose-700'}>{t.match}</span></p>
                </div>
                <button
                  disabled={!t.free}
                  onClick={() => { setAssignedSub(t.name); onNotify(`Assigned ${t.name} to Grade 7A Period 2 & sent push notification!`) }}
                  className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold ${assignedSub === t.name ? 'bg-emerald-600 text-white' : t.free ? 'bg-indigo-700 text-white hover:bg-indigo-800' : 'bg-slate-100 text-slate-400 cursor-not-allowed'}`}
                >
                  <UserCheck className="h-3.5 w-3.5" /> {assignedSub === t.name ? 'Assigned' : 'Assign'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
