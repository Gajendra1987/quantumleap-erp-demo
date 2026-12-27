import React, { useState } from 'react'
import {
  AlertTriangle, Clock, CheckCircle2, Users, BookOpen, Bus, ShieldCheck,
  ArrowRight, Megaphone, Send, ClipboardCheck, ListChecks, Plus, Calendar
} from 'lucide-react'
import { TEACHER_KPI_DATA, formatINR } from '../data/mockData'
import RichTextEditor, { FormattedText } from './RichTextEditor'
import AttachmentPicker, { AttachmentChips } from './AttachmentPicker'

export default function PrincipalView({
  state, activeTab = 'pulse',
  onNavigate, onApproveWaiver, onRejectWaiver, onApproveLeave, onDeclineLeave,
  onPostCircular, onAddObservation, onAddAction, onToggleAction, onAddCalendarEvent,
}) {
  const [rejectWaiverId, setRejectWaiverId] = useState(null)
  const [rejectWaiverNote, setRejectWaiverNote] = useState('')
  // Broadcast Circular state
  const [circAudience, setCircAudience] = useState('All Parents & Staff')
  const [circTitle, setCircTitle] = useState('')
  const [circBody, setCircBody] = useState('')
  const [circFiles, setCircFiles] = useState([])
  const [circConsent, setCircConsent] = useState(false)

  // Walkthrough Observation state
  const [obsTeacherId, setObsTeacherId] = useState(TEACHER_KPI_DATA[0].id)
  const [obsClass, setObsClass] = useState('7A · Mathematics')
  const [obsRating, setObsRating] = useState('Good')
  const [obsNote, setObsNote] = useState('')
  const [obsFiles, setObsFiles] = useState([])

  // Action Item & Calendar state
  const [actTitle, setActTitle] = useState('')
  const [actOwner, setActOwner] = useState('Academic Coordinator')
  const [actDue, setActDue] = useState('2027-01-05')
  const [actPriority, setActPriority] = useState('Medium')
  const [calDate, setCalDate] = useState('2027-01-14')
  const [calTitle, setCalTitle] = useState('')
  const [calType, setCalType] = useState('Event')

  const pendingWaivers = state.waivers.filter((w) => w.status === 'pending')
  const pendingLeaves = state.leaves.filter((l) => l.status === 'pending')
  const openSubs = state.substitutions.filter((s) => !s.assignedTo)
  const overdueLeads = state.leads.filter((l) => l.slaOverdue && l.stage !== 'Lost' && l.stage !== 'Enrolled')
  const safetyAlerts = state.routes.filter((r) => r.safetyAlert)
  const fcExpiringSoon = state.routes.filter((r) => {
    const d = Math.ceil((new Date(r.fcExpiry) - new Date(`${state.workingDate}T00:00:00`)) / 86400000)
    return !Number.isNaN(d) && d <= 30
  })

  const activeStudents = state.students.filter((s) => s.active !== false)
  const presentToday = activeStudents.filter((s) => s.status !== 'A').length
  const liveAttPct = activeStudents.length ? ((presentToday / activeStudents.length) * 100).toFixed(1) : '93.4'
  const classCodes = [...new Set(activeStudents.map((s) => `${s.grade}${s.sec}`))]
  const classStats = classCodes.map((cls) => {
    const kids = activeStudents.filter((s) => `${s.grade}${s.sec}` === cls)
    const absent = kids.filter((s) => s.status === 'A').length
    const avg30 = kids.reduce((a, s) => a + (s.attendancePct || 93), 0) / Math.max(1, kids.length)
    const isAvg30 = absent === 0
    const pct = isAvg30 ? Number(avg30.toFixed(1)) : Number((((kids.length - absent) / kids.length) * 100).toFixed(1))
    return { cls, pct, isAvg30, teacher: cls === '7A' ? 'Mrs. Sunita Verma' : cls === '3B' ? 'Ms. Kavita Rao' : 'Class Teacher', absent }
  }).sort((a, b) => a.pct - b.pct)
  const below90 = classStats.filter((c) => c.pct < 90).length

  return (
    <div className="space-y-5">
      {/* DAILY COCKPIT */}
      {activeTab === 'pulse' && (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900">Principal Daily Cockpit</h1>
              <p className="text-xs text-slate-500">Morning exceptions, approvals &amp; campus health — use left menu to broadcast circulars, log walkthroughs &amp; assign tasks</p>
            </div>
            <button onClick={() => onNavigate('principal', 'broadcast')} className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-800 shrink-0">
              <Megaphone className="h-3.5 w-3.5" /> New School Circular
            </button>
          </div>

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
            <button onClick={() => onNavigate('crm', 'kanban')} className="text-left rounded-xl border border-slate-200 border-l-4 border-l-rose-600 bg-white p-4 hover:border-rose-400 transition">
              <p className="text-[11px] font-medium text-slate-500">Overdue CRM SLAs</p>
              <p className="text-2xl font-bold tabular-nums mt-1 text-rose-700">{overdueLeads.length}</p>
              <p className="text-[11px] text-rose-700 font-semibold">Escalate counsellors →</p>
            </button>
            <button onClick={() => onNavigate('ops', 'transport')} className={`text-left rounded-xl border border-slate-200 border-l-4 ${safetyAlerts.length > 0 ? 'border-l-rose-600' : fcExpiringSoon.length > 0 ? 'border-l-amber-500' : 'border-l-emerald-600'} bg-white p-4 hover:border-amber-400 transition`}>
              <p className="text-[11px] font-medium text-slate-500">Bus Safety Status</p>
              <p className="text-2xl font-bold tabular-nums mt-1">{safetyAlerts.length > 0 ? `${safetyAlerts.length} Alert` : fcExpiringSoon.length > 0 ? `${fcExpiringSoon.length} FC Soon` : 'All Clear'}</p>
              <p className="text-[11px] text-slate-500">{fcExpiringSoon.length > 0 ? `${fcExpiringSoon.map((x) => x.id).join(', ')} FC ≤30d` : `${state.routes.length} active routes`}</p>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-4 space-y-3">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-amber-600" /> Needs Your Decision Today</h2>

              {pendingWaivers.map((w) => {
                const limit = state.feeConfig?.waiverApprovalLimit ?? 200
                const overLimit = w.amount > limit
                return (
                  <div key={w.id} className="rounded-lg border border-amber-200 bg-amber-50/50 p-3 text-xs space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <strong className="text-slate-900">Waiver: {w.studentName} ({formatINR(w.amount)})</strong>
                        <p className="text-[11px] text-slate-600">{w.reason}{overLimit ? ` · Exceeds ${formatINR(limit)} limit — Trustee approval required` : ''}</p>
                      </div>
                      <div className="flex gap-1.5 shrink-0">
                        <button
                          disabled={overLimit}
                          onClick={() => onApproveWaiver(w.id)}
                          title={overLimit ? `Exceeds Principal limit (${formatINR(limit)})` : 'Approve waiver'}
                          className={`rounded-md px-3 py-1.5 font-semibold text-white ${overLimit ? 'bg-slate-400 cursor-not-allowed' : 'bg-emerald-600 hover:bg-emerald-700'}`}
                        >
                          {overLimit ? 'Escalate → Trustee' : 'Approve'}
                        </button>
                        {onRejectWaiver && <button onClick={() => { setRejectWaiverId(w.id); setRejectWaiverNote('') }} className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-semibold text-slate-700">Decline</button>}
                      </div>
                    </div>
                    {rejectWaiverId === w.id && (
                      <div className="flex gap-2 pt-1 border-t border-amber-200">
                        <input value={rejectWaiverNote} onChange={(e) => setRejectWaiverNote(e.target.value)} placeholder="Mandatory decline reason..." className="flex-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs" />
                        <button disabled={!rejectWaiverNote.trim()} onClick={() => { onRejectWaiver(w.id, rejectWaiverNote.trim()); setRejectWaiverId(null) }} className="rounded bg-rose-700 px-3 py-1 font-bold text-white disabled:opacity-40">Confirm</button>
                      </div>
                    )}
                  </div>
                )
              })}

              {pendingLeaves.map((lv) => (
                <div key={lv.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                  <div><strong>Leave: {lv.studentName} ({lv.dates})</strong><p className="text-[11px] text-slate-600">{lv.reason}</p></div>
                  <div className="flex gap-1.5 shrink-0">
                    <button onClick={() => onApproveLeave(lv.id)} className="rounded-md bg-indigo-700 px-3 py-1.5 font-semibold text-white">Approve</button>
                    {onDeclineLeave && <button onClick={() => onDeclineLeave(lv.id)} className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-semibold text-slate-700">Decline</button>}
                  </div>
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

            <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-4 space-y-3 h-fit">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2"><Clock className="h-4 w-4 text-indigo-600" /> Lowest Attendance Watchlist</h2>
              <div className="space-y-2.5">
                {classStats.map((c) => (
                  <div key={c.cls} className="rounded-lg border border-slate-200 p-3 text-xs space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div><strong className="text-slate-900">Grade {c.cls}</strong><p className="text-[11px] text-slate-500">{c.teacher} · {c.absent} absent today{c.isAvg30 ? ' · showing 30d avg' : ''}</p></div>
                      <span className={`shrink-0 whitespace-nowrap tabular-nums font-bold px-2 py-0.5 rounded-full border ${c.pct < 85 ? 'bg-rose-50 text-rose-700 border-rose-200' : c.pct < 90 ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}>{c.pct}%{c.isAvg30 ? ' (30d avg)' : ''}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div className={`h-full rounded-full ${c.pct < 85 ? 'bg-rose-600' : c.pct < 90 ? 'bg-amber-500' : 'bg-emerald-600'}`} style={{ width: `${Math.min(100, c.pct)}%` }} />
                    </div>
                  </div>
                ))}
              </div>
              <p className="pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                Use the left menu to open <strong>Marksheets</strong>, <strong>KPI Hub</strong>, <strong>UDISE+</strong>, or <strong>Fleet Safety</strong>.
              </p>
            </div>
          </div>
        </>
      )}

      {/* SCHOOL-WIDE CIRCULARS (Principal Data Entry!) */}
      {activeTab === 'broadcast' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 space-y-3">
            <div>
              <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2"><Megaphone className="h-5 w-5 text-indigo-700" /> Broadcast School Circular</h1>
              <p className="text-xs text-slate-500">Publishes live into Diary, Parent App &amp; WhatsApp Outbox (holiday alerts, PTM notices, exam dates)</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <select value={circAudience} onChange={(e) => setCircAudience(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold">
                <option>All Parents &amp; Staff</option><option>Parents Only</option><option>Teaching Faculty</option><option>Senior Wing (9–12)</option>
              </select>
              <input value={circTitle} onChange={(e) => setCircTitle(e.target.value)} placeholder="Circular headline (e.g. Saturday PTM Schedule — Term 1)" className="flex-1 min-w-[220px] rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none focus:border-indigo-600" />
            </div>
            <RichTextEditor
              value={circBody}
              onChange={setCircBody}
              rows={5}
              placeholder={'## Schedule & Notes\n- Parents are requested to arrive **10 min early**\n- Report cards available on the Parent App\n1. Bring signed consent slip if applicable'}
            />
            <AttachmentPicker files={circFiles} onChange={setCircFiles} label="Attach circular PDF / flyer" sampleLabel="ptm-schedule-dec2026.pdf" />
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                <input type="checkbox" checked={circConsent} onChange={(e) => setCircConsent(e.target.checked)} className="accent-indigo-700" /> Require digital acknowledgement
              </label>
              <button
                onClick={() => {
                  if (!circTitle.trim()) return
                  onPostCircular({ audience: circAudience, title: circTitle.trim(), body: circBody.trim(), attachments: circFiles, consentRequired: circConsent })
                  setCircTitle(''); setCircBody(''); setCircFiles([]); setCircConsent(false)
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 px-5 py-2 text-xs font-bold text-white hover:bg-indigo-800"
              >
                <Send className="h-3.5 w-3.5" /> Publish Circular
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-2.5">
            <h2 className="text-sm font-bold text-slate-900">Published Notices &amp; Read Receipts</h2>
            {state.diary.filter((d) => !/Board Directive/i.test(d.subject || '')).map((d) => (
              <div key={d.id} className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-1.5 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">{d.subject}</span>
                    <p className="font-bold text-slate-900 mt-1">{d.title}</p>
                  </div>
                  <span className="tabular-nums font-bold text-emerald-700 shrink-0">{d.ack}/{d.total}</span>
                </div>
                {d.body && <div className="rounded bg-slate-50 p-2 border border-slate-100"><FormattedText text={d.body} /></div>}
                {d.attachments && d.attachments.length > 0 && <AttachmentChips files={d.attachments} compact />}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CLASSROOM WALKTHROUGH / OBSERVATION NOTES (Principal Data Entry!) */}
      {activeTab === 'observations' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5 space-y-3 h-fit">
            <div>
              <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2"><ClipboardCheck className="h-5 w-5 text-indigo-700" /> Log Walkthrough Note</h1>
              <p className="text-xs text-slate-500">Private coaching record for teacher appraisals &amp; NEP 50-hr PD planning</p>
            </div>
            <div className="space-y-2.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Teacher</label>
                <select value={obsTeacherId} onChange={(e) => setObsTeacherId(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2">
                  {TEACHER_KPI_DATA.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.dept})</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Class &amp; Subject</label>
                  <input value={obsClass} onChange={(e) => setObsClass(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Observation Tag</label>
                  <select value={obsRating} onChange={(e) => setObsRating(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2">
                    <option>Exemplary</option><option>Good</option><option>Needs Coaching</option>
                  </select>
                </div>
              </div>
              <textarea rows={4} value={obsNote} onChange={(e) => setObsNote(e.target.value)} placeholder="What went well, student engagement cues & 1 actionable coaching suggestion..." className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-indigo-600" />
              <AttachmentPicker compact files={obsFiles} onChange={setObsFiles} label="Attach rubric / photo evidence" sampleLabel="walkthrough-rubric.pdf" />
              <button
                onClick={() => {
                  if (!obsNote.trim()) return
                  const t = TEACHER_KPI_DATA.find((x) => x.id === obsTeacherId)
                  onAddObservation({ teacherId: obsTeacherId, teacherName: t?.name || 'Teacher', cls: obsClass, rating: obsRating, note: obsNote.trim(), attachments: obsFiles })
                  setObsNote(''); setObsFiles([])
                }}
                className="w-full rounded-lg bg-indigo-700 py-2.5 font-bold text-white hover:bg-indigo-800"
              >
                Save Observation &amp; Notify Teacher
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-3">
            <h2 className="text-sm font-bold text-slate-900">Observation Log ({(state.observations || []).length})</h2>
            {(state.observations || []).map((o) => (
              <div key={o.id} className="rounded-xl border border-slate-200 bg-white p-4 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-slate-900 text-sm">{o.teacherName} <span className="font-normal text-slate-500">· {o.cls}</span></p>
                    <p className="text-[11px] text-slate-400">{o.ts}</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${o.rating === 'Exemplary' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : o.rating === 'Good' ? 'bg-indigo-50 text-indigo-800 border-indigo-200' : 'bg-amber-50 text-amber-800 border-amber-200'}`}>{o.rating}</span>
                </div>
                <p className="text-slate-700 leading-relaxed">{o.note}</p>
                {o.attachments && o.attachments.length > 0 && <AttachmentChips files={o.attachments} compact />}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CAMPUS ACTIONS & ACADEMIC CALENDAR (Principal Data Entry!) */}
      {activeTab === 'actions' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
              <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2"><ListChecks className="h-5 w-5 text-indigo-700" /> Campus Action Items</h1>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs">
                <input value={actTitle} onChange={(e) => setActTitle(e.target.value)} placeholder="Assign task (e.g. Inspect chemistry lab safety kit)" className="sm:col-span-5 rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-indigo-600" />
                <input value={actOwner} onChange={(e) => setActOwner(e.target.value)} placeholder="Owner" className="sm:col-span-3 rounded-lg border border-slate-300 px-2.5 py-2" />
                <input type="date" value={actDue} onChange={(e) => setActDue(e.target.value)} className="sm:col-span-2 rounded-lg border border-slate-300 px-2 py-2" />
                <select value={actPriority} onChange={(e) => setActPriority(e.target.value)} className="sm:col-span-2 rounded-lg border border-slate-300 bg-white px-2 py-2">
                  <option>High</option><option>Medium</option><option>Low</option>
                </select>
              </div>
              <button
                onClick={() => {
                  if (!actTitle.trim()) return
                  onAddAction({ title: actTitle.trim(), owner: actOwner.trim() || 'Admin', due: actDue, priority: actPriority })
                  setActTitle('')
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-indigo-700 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-800"
              >
                <Plus className="h-3.5 w-3.5" /> Assign Action
              </button>
              <div className="space-y-2 pt-2">
                {(state.principalActions || []).map((a) => (
                  <label key={a.id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 text-xs cursor-pointer hover:bg-slate-50">
                    <span className="flex items-center gap-2.5 min-w-0">
                      <input type="checkbox" checked={a.done} onChange={() => onToggleAction(a.id)} className="accent-indigo-700 h-4 w-4 shrink-0" />
                      <span className={a.done ? 'line-through text-slate-400' : 'font-semibold text-slate-900'}>{a.title}<span className="block font-normal text-[11px] text-slate-500">{a.owner} · Due {a.due}</span></span>
                    </span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold border shrink-0 ${a.priority === 'High' ? 'bg-rose-50 text-rose-700 border-rose-200' : a.priority === 'Medium' ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>{a.priority}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5 space-y-3 h-fit">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2"><Calendar className="h-4 w-4 text-indigo-700" /> Academic Calendar</h2>
            <div className="space-y-2 text-xs">
              <input value={calTitle} onChange={(e) => setCalTitle(e.target.value)} placeholder="Event / Exam / Holiday name" className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-indigo-600" />
              <div className="flex gap-2">
                <input type="date" value={calDate} onChange={(e) => setCalDate(e.target.value)} className="flex-1 rounded-lg border border-slate-300 px-2.5 py-2" />
                <select value={calType} onChange={(e) => setCalType(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2.5 py-2">
                  <option>Event</option><option>Exam</option><option>Holiday</option><option>PTM</option>
                </select>
                <button
                  onClick={() => {
                    if (!calTitle.trim()) return
                    onAddCalendarEvent({ date: calDate, title: calTitle.trim(), type: calType, scope: 'All Campuses' })
                    setCalTitle('')
                  }}
                  className="rounded-lg bg-slate-900 px-3 py-2 font-bold text-white"
                >
                  Add
                </button>
              </div>
            </div>
            <div className="space-y-2 pt-2">
              {(state.calendarEvents || []).map((ev) => (
                <div key={ev.id} className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2.5 text-xs">
                  <div><p className="font-semibold text-slate-900">{ev.title}</p><p className="text-[10px] text-slate-500">{ev.date} · {ev.scope}</p></div>
                  <span className="rounded-full bg-indigo-50 border border-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-700">{ev.type}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
