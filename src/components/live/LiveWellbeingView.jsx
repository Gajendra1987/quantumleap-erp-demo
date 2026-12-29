import React, { useState, useEffect, useCallback } from 'react'
import { HeartHandshake, ShieldCheck, Plus } from 'lucide-react'
import { attendanceApi } from '../../api/client'
import { wellbeingFinanceApi } from '../../api/wellbeingFinanceApi'

const CASE_TYPES = ['COUNSELING', 'BEHAVIORAL', 'ACADEMIC_SUPPORT', 'SAFEGUARDING', 'MEDICAL']
const SEVERITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']
const STATUSES = ['OPEN', 'IN_PROGRESS', 'FOLLOW_UP', 'RESOLVED']

export default function LiveWellbeingView({ can, notify, fail }) {
  const [cases, setCases] = useState([])
  const [students, setStudents] = useState([])
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [form, setForm] = useState({
    studentId: '',
    caseType: 'COUNSELING',
    severity: 'MEDIUM',
    summary: '',
    confidentialNotes: '',
    actionPlan: '',
    followUpDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
  })

  const load = useCallback(async () => {
    try {
      const [list, mini] = await Promise.all([
        wellbeingFinanceApi.listWellbeingCases(),
        can('ATTENDANCE_READ') ? attendanceApi.listStudentsMini().catch(() => []) : Promise.resolve([]),
      ])
      setCases(list || [])
      setStudents(mini || [])
      setForm((prev) => ({ ...prev, studentId: prev.studentId || mini?.[0]?.id || '' }))
    } catch (err) {
      fail(err)
    }
  }, [can, fail])

  useEffect(() => { load() }, [])

  const shown = cases.filter((c) => statusFilter === 'ALL' || c.status === statusFilter)
  const openCount = cases.filter((c) => c.status !== 'RESOLVED').length

  const submitCase = async (e) => {
    e.preventDefault()
    if (!form.studentId || !form.summary.trim()) return fail(new Error('Select a student and enter a concise case summary.'))
    try {
      const res = await wellbeingFinanceApi.createWellbeingCase(form)
      notify(`Confidential wellbeing case ${res.caseCode} logged.`)
      setForm((p) => ({ ...p, summary: '', confidentialNotes: '', actionPlan: '' }))
      load()
    } catch (err) {
      fail(err)
    }
  }

  return (
    <div className="space-y-4 text-xs">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <HeartHandshake className="h-5 w-5 text-indigo-700" /> Student Wellbeing &amp; Discipline
          </h1>
          <p className="text-xs text-slate-500">
            Confidential student counseling, behavioral observations, safeguarding &amp; follow-up plans. Restricted strictly to authorized Wellbeing Counsellors, Principal &amp; Trustee.
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[10px] font-bold text-emerald-800">
          <ShieldCheck className="h-3.5 w-3.5" /> Confidential · Every View Audit-Logged
        </span>
      </div>

      <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 px-3.5 py-2 text-[11px] text-indigo-900 flex flex-wrap items-center justify-between gap-2">
        <span><strong>DPDP Act 2023 Retention:</strong> Records are retained 3 years post-exit under Sec. 8(7) and erased upon lawful expiry. Every read is recorded in the tamper-proof audit log.</span>
        <span className="font-semibold text-indigo-700">Parents may request Sec. 13 rectification via the DPO in DPDP Privacy.</span>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="rounded-xl border bg-white p-3.5"><p className="text-slate-500">Active Cases</p><p className="text-2xl font-bold tabular-nums text-indigo-800">{openCount}</p></div>
        <div className="rounded-xl border bg-white p-3.5"><p className="text-slate-500">High / Critical</p><p className="text-2xl font-bold tabular-nums text-rose-700">{cases.filter((c) => c.status !== 'RESOLVED' && (c.severity === 'HIGH' || c.severity === 'CRITICAL')).length}</p></div>
        <div className="rounded-xl border bg-white p-3.5"><p className="text-slate-500">Follow-up Scheduled</p><p className="text-2xl font-bold tabular-nums text-amber-700">{cases.filter((c) => c.status === 'FOLLOW_UP').length}</p></div>
        <div className="rounded-xl border bg-white p-3.5"><p className="text-slate-500">Resolved</p><p className="text-2xl font-bold tabular-nums text-emerald-700">{cases.filter((c) => c.status === 'RESOLVED').length}</p></div>
      </div>

      {can('WELLBEING_WRITE') && (
        <form onSubmit={submitCase} className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5"><Plus className="h-4 w-4 text-indigo-700" /> Log Confidential Case</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
            <select value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })} className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold">
              {students.length === 0 ? <option value="">Loading students…</option> : students.map((s) => <option key={s.id} value={s.id}>{s.fullName} ({s.admissionNo})</option>)}
            </select>
            <select value={form.caseType} onChange={(e) => setForm({ ...form, caseType: e.target.value })} className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5">
              {CASE_TYPES.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
            </select>
            <select value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })} className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5">
              {SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <input type="date" value={form.followUpDate} onChange={(e) => setForm({ ...form, followUpDate: e.target.value })} className="rounded-lg border border-slate-300 px-2.5 py-1.5" />
          </div>
          <input value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} placeholder="Concise case headline (no external PII)" className="w-full rounded-lg border border-slate-300 px-3 py-1.5" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <textarea rows={2} value={form.confidentialNotes} onChange={(e) => setForm({ ...form, confidentialNotes: e.target.value })} placeholder="Objective, factual counseling observation & justification notes (avoid subjective labels)…" className="rounded-lg border border-slate-300 p-2" />
            <textarea rows={2} value={form.actionPlan} onChange={(e) => setForm({ ...form, actionPlan: e.target.value })} placeholder="Agreed intervention / support action plan…" className="rounded-lg border border-slate-300 p-2" />
          </div>
          <button type="submit" className="rounded-lg bg-indigo-700 text-white px-4 py-1.5 font-bold hover:bg-indigo-800">Save Confidential Record</button>
        </form>
      )}

      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="p-3 border-b bg-slate-50 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold text-slate-900">Wellbeing Case Register ({shown.length})</h2>
          <div className="flex flex-wrap gap-1">
            {['ALL', ...STATUSES].map((st) => (
              <button key={st} type="button" onClick={() => setStatusFilter(st)} className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${statusFilter === st ? 'bg-indigo-700 text-white border-indigo-700' : 'bg-white text-slate-600 border-slate-200'}`}>{st.replace('_', ' ')}</button>
            ))}
          </div>
        </div>
        <div className="divide-y">
          {shown.length === 0 ? (
            <p className="p-6 text-center text-slate-400">No wellbeing cases in this filter yet.</p>
          ) : shown.map((c) => (
            <div key={c.id} className="p-4 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[10px] text-slate-500">{c.caseCode}</span>
                  <strong className="text-slate-900">{c.studentName}</strong>
                  <span className="text-slate-500">({c.sectionLabel})</span>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${c.severity === 'CRITICAL' || c.severity === 'HIGH' ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-amber-50 text-amber-800 border-amber-200'}`}>{c.severity}</span>
                  <span className="rounded-full bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[10px] font-bold text-indigo-800">{c.caseType.replace('_', ' ')}</span>
                </div>
                <div className="flex items-center gap-2">
                  {c.followUpDate && <span className="text-[10px] text-slate-500">Follow-up: <strong>{c.followUpDate}</strong></span>}
                  {can('WELLBEING_WRITE') ? (
                    <select
                      value={c.status}
                      onChange={async (e) => {
                        try {
                          await wellbeingFinanceApi.updateWellbeingStatus(c.id, e.target.value)
                          notify(`Updated ${c.caseCode} → ${e.target.value}`)
                          load()
                        } catch (err) { fail(err) }
                      }}
                      className="rounded border bg-white px-2 py-0.5 text-[10px] font-bold"
                    >
                      {STATUSES.map((st) => <option key={st} value={st}>{st.replace('_', ' ')}</option>)}
                    </select>
                  ) : (
                    <span className="rounded-full border px-2 py-0.5 text-[10px] font-bold">{c.status}</span>
                  )}
                </div>
              </div>
              <p className="font-semibold text-slate-800">{c.summary}</p>
              {c.confidentialNotes && <p className="text-slate-600"><strong>Notes:</strong> {c.confidentialNotes}</p>}
              {c.actionPlan && <p className="text-indigo-900"><strong>Action Plan:</strong> {c.actionPlan}</p>}
              <p className="text-[10px] text-slate-400">Logged by {c.createdByName || 'Authorized Staff'}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
