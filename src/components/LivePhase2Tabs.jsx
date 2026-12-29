import React, { useState, useEffect, useCallback } from 'react'
import { Download, Lock, CheckCircle2, RotateCcw, Upload, Plus } from 'lucide-react'
import { apiDownloadFile, attendanceApi } from '../api/client'
import { sprint9Api } from '../api/sprint9Api'
import { opsApi } from '../api/opsApi'
import { migrationApi } from '../api/migrationApi'
import { campusModulesApi } from '../api/campusModulesApi'
import { setupApi } from '../api/setupApi'
import { wellbeingFinanceApi } from '../api/wellbeingFinanceApi'
import { useMutationAction } from '../hooks/useMutationAction'
import { fmtINR, getCurrentIndianFY, cleanDisplayName } from '../utils/formatters'

export function LivePayrollTab({ can, notify, fail }) {
  const [runs, setRuns] = useState([])
  const [lines, setLines] = useState([])
  const [selectedRun, setSelectedRun] = useState(null)
  const activeFy = getCurrentIndianFY()
  const [fyCode, setFyCode] = useState(activeFy.fyCode)
  const [monthYear, setMonthYear] = useState(activeFy.currentMonth)
  const { run: runMut, isBusy } = useMutationAction()

  const refresh = useCallback(async (forceFirst = false) => {
    try {
      const list = (await sprint9Api.listPayrollRuns()) || []
      setRuns(list)
      const target = forceFirst ? list[0] : (selectedRun || list[0])
      if (target) {
        setSelectedRun(target)
        setLines((await sprint9Api.listPayrollLines(target.id)) || [])
      }
    } catch (e) { fail(e) }
  }, [selectedRun, fail])

  useEffect(() => { refresh(true) }, [])

  const openRun = async (r) => {
    setSelectedRun(r)
    try { setLines((await sprint9Api.listPayrollLines(r.id)) || []) } catch (e) { fail(e) }
  }

  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold">Statutory Payroll &amp; Tax Exports</h2>
          <p className="text-[11px] text-slate-500">FY 25-26/26-27 EPF, ESI, PT, Sec. 87A TDS, Payslip PDF, NEFT &amp; Form 24Q</p>
        </div>
        {can('PAYROLL_WRITE') && (
          <div className="flex flex-wrap gap-2">
            <input value={fyCode} onChange={(e) => setFyCode(e.target.value)} className="w-24 rounded border border-slate-300 px-2 py-1" placeholder="FY" />
            <input value={monthYear} onChange={(e) => setMonthYear(e.target.value)} className="w-24 rounded border border-slate-300 px-2 py-1" placeholder="YYYY-MM" />
            <button disabled={isBusy('payroll-run')} onClick={() => runMut('payroll-run', async () => { try { const r = await sprint9Api.createPayrollRun(fyCode, monthYear); notify(`Created payroll run ${r.monthYear} (${r.staffCount} staff)`); await refresh(); openRun(r) } catch (e) { fail(e) } })} className="rounded-lg bg-indigo-700 text-white px-3 py-1.5 font-bold disabled:opacity-50">{isBusy('payroll-run') ? 'Running…' : 'Run Payroll'}</button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-4 space-y-2">
          <h3 className="font-bold">Payroll Runs ({runs.length})</h3>
          {runs.length === 0 && <p className="text-slate-500">No payroll runs yet.</p>}
          {runs.map((r) => (
            <button key={r.id} onClick={() => openRun(r)} className={`w-full text-left rounded-lg border p-2.5 flex justify-between items-center ${selectedRun?.id === r.id ? 'border-indigo-500 bg-indigo-50' : 'border-slate-200 hover:bg-slate-50'}`}>
              <div><strong>{r.monthYear}</strong> <span className="text-slate-500">({r.fyCode})</span><p className="text-[10px] text-slate-500">{r.staffCount} staff · {r.status}</p></div>
              <strong>{fmtINR(r.netTotalPaise)}</strong>
            </button>
          ))}
        </div>
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-4 space-y-3">
          {!selectedRun ? <p className="text-slate-500">Select or create a payroll run to view lines and download statutory files.</p> : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold">{selectedRun.monthYear} ({selectedRun.status}) · Net {fmtINR(selectedRun.netTotalPaise)}</h3>
                <div className="flex flex-wrap gap-1.5">
                  {can('PAYROLL_WRITE') && selectedRun.status === 'DRAFT' && (
                    <button disabled={isBusy(`payroll-lock-${selectedRun.id}`)} onClick={() => runMut(`payroll-lock-${selectedRun.id}`, async () => { try { await sprint9Api.lockPayrollRun(selectedRun.id); notify('Payroll run locked!'); refresh() } catch (e) { fail(e) } })} className="rounded bg-amber-600 text-white px-2.5 py-1 font-bold inline-flex items-center gap-1 disabled:opacity-50"><Lock className="h-3 w-3" /> {isBusy(`payroll-lock-${selectedRun.id}`) ? 'Locking…' : 'Lock'}</button>
                  )}
                  <button disabled={selectedRun.status === 'DRAFT'} title={selectedRun.status === 'DRAFT' ? 'Lock payroll run before exporting bank advice' : ''} onClick={() => apiDownloadFile(sprint9Api.getNeftAdviceUrl(selectedRun.id), `neft-${selectedRun.monthYear}.csv`).then(() => notify('Downloaded NEFT Advice CSV!')).catch(fail)} className="rounded border px-2.5 py-1 font-semibold inline-flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed"><Download className="h-3 w-3" /> NEFT CSV</button>
                  <button disabled={selectedRun.status === 'DRAFT'} title={selectedRun.status === 'DRAFT' ? 'Lock payroll run before exporting Form 24Q' : ''} onClick={() => apiDownloadFile(sprint9Api.getForm24QUrl(selectedRun.id), `form-24q-${selectedRun.monthYear}.csv`).then(() => notify('Downloaded Form 24Q TDS CSV!')).catch(fail)} className="rounded border px-2.5 py-1 font-semibold inline-flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed"><Download className="h-3 w-3" /> Form 24Q</button>
                  <button
                    disabled={selectedRun.status === 'DRAFT'}
                    title={selectedRun.status === 'DRAFT' ? 'Lock payroll run before exporting EPFO ECR' : ''}
                    onClick={() => {
                      const ecrLines = lines.map((l) => {
                        const basic = Math.round(Number(l.basicPaise || 0) / 100)
                        const gross = Math.round(Number(l.grossPaise || 0) / 100)
                        const epfWages = Math.min(15000, basic)
                        const epfEe = Math.round(Number(l.epfEmpPaise || 0) / 100)
                        const epsEr = Math.min(1250, Math.round(epfWages * 0.0833))
                        const epfErDiff = Math.max(0, epfEe - epsEr)
                        return `${l.employeeCode}#~#${l.fullName}#~#${gross}#~#${epfWages}#~#${epfWages}#~#${epfWages}#~#${epfEe}#~#${epsEr}#~#${epfErDiff}#~#0#~#0`
                      }).join('\n')
                      const blob = new Blob([ecrLines], { type: 'text/plain;charset=utf-8' })
                      const url = URL.createObjectURL(blob)
                      const a = document.createElement('a')
                      a.href = url
                      a.download = `epfo-ecr-${selectedRun.monthYear}.txt`
                      a.click()
                      setTimeout(() => URL.revokeObjectURL(url), 1000)
                      notify('Downloaded EPFO ECR file!')
                    }}
                    className="rounded border px-2.5 py-1 font-semibold inline-flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Download className="h-3 w-3" /> EPFO ECR
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center bg-slate-50 border rounded-lg p-2.5 text-[10.5px]">
                <div><p className="text-slate-500">Gross</p><p className="font-bold tabular-nums">{fmtINR(selectedRun.grossTotalPaise)}</p></div>
                <div><p className="text-slate-500">EPF (EE)</p><p className="font-bold tabular-nums text-indigo-700">{fmtINR(selectedRun.epfEmpPaise)}</p></div>
                <div><p className="text-slate-500">ESI (EE)</p><p className="font-bold tabular-nums text-indigo-700">{fmtINR(selectedRun.esiEmpPaise)}</p></div>
                <div><p className="text-slate-500">Prof. Tax</p><p className="font-bold tabular-nums text-indigo-700">{fmtINR(selectedRun.ptPaise)}</p></div>
                <div><p className="text-slate-500">TDS</p><p className="font-bold tabular-nums text-rose-700">{fmtINR(selectedRun.tdsPaise)}</p></div>
                <div><p className="text-slate-500">Net Pay</p><p className="font-bold tabular-nums text-emerald-700">{fmtINR(selectedRun.netTotalPaise)}</p></div>
              </div>
              <div className="divide-y">
                {lines.map((l) => (
                  <div key={l.id} className="py-2 flex items-center justify-between gap-2">
                    <div>
                      <strong>{l.fullName}</strong> <span className="text-slate-500">({l.employeeCode} · {l.taxRegime})</span>
                      <p className="text-[10px] text-slate-500 tabular-nums">Gross {fmtINR(l.grossPaise)} · EPF {fmtINR(l.epfEmpPaise)} · ESI {fmtINR(l.esiEmpPaise)} · PT {fmtINR(l.ptPaise)} · TDS {fmtINR(l.tdsPaise)} · <strong>Net {fmtINR(l.netPaise)}</strong></p>
                    </div>
                    <button
                      disabled={selectedRun.status === 'DRAFT'}
                      title={selectedRun.status === 'DRAFT' ? 'Lock run before issuing payslips' : 'Download PDF payslip'}
                      onClick={() => apiDownloadFile(sprint9Api.getPayslipPdfUrl(l.id), `payslip-${l.employeeCode}.pdf`).then(() => notify('Downloaded Payslip PDF!')).catch(fail)}
                      className="text-indigo-700 font-bold hover:underline disabled:text-slate-300 disabled:no-underline disabled:cursor-not-allowed"
                    >
                      PDF ↓
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export function LiveKpiLoopsTab({ activeTab = 'pulse', can, campusId, notify, fail }) {
  const [overview, setOverview] = useState({ observations: [], calendarEvents: [], ptmSlots: [], actionItems: [] })
  const [cockpit, setCockpit] = useState(null)
  const [atRisk, setAtRisk] = useState({ atRiskStudents: [], facultyCoaching: [], lowAttendanceCount: 0, lowMarksCount: 0 })
  const [riskFilter, setRiskFilter] = useState('ALL')
  const [facultyFilter, setFacultyFilter] = useState('ALL')
  const [teachers, setTeachers] = useState([])
  const [actionForm, setActionForm] = useState({ title: '', ownerName: '', dueDate: new Date().toISOString().slice(0, 10), priority: 'HIGH' })
  const [obsForm, setObsForm] = useState({ teacherUserId: '', classLabel: 'Grade 7A', rating: 'EXEMPLARY', note: '' })
  const [calForm, setCalForm] = useState({ eventDate: new Date().toISOString().slice(0, 10), title: '', eventType: 'EVENT', scope: 'ALL' })
  const [ptmForm, setPtmForm] = useState({ teacherUserId: '', slotDate: new Date().toISOString().slice(0, 10), startTime: '10:00', endTime: '10:20' })

  const load = useCallback(async () => {
    try {
      const [ov, ts, cp, ar] = await Promise.all([
        sprint9Api.getLoopsOverview(),
        sprint9Api.listTeachers().catch(() => []),
        wellbeingFinanceApi.getMorningCockpit().catch(() => null),
        wellbeingFinanceApi.getAtRiskOverview().catch(() => ({ atRiskStudents: [], facultyCoaching: [], lowAttendanceCount: 0, lowMarksCount: 0 })),
      ])
      setOverview(ov)
      setTeachers(ts || [])
      setCockpit(cp)
      setAtRisk(ar || { atRiskStudents: [], facultyCoaching: [], lowAttendanceCount: 0, lowMarksCount: 0 })
      if (!obsForm.teacherUserId && ts?.[0]?.id) setObsForm((p) => ({ ...p, teacherUserId: ts[0].id }))
      if (!ptmForm.teacherUserId && ts?.[0]?.id) setPtmForm((p) => ({ ...p, teacherUserId: ts[0].id }))
    } catch (e) { fail(e) }
  }, [fail, obsForm.teacherUserId, ptmForm.teacherUserId])

  useEffect(() => { load() }, [activeTab])

  const showObs = activeTab === 'pulse' || activeTab === 'observations'
  const showActions = activeTab === 'pulse' || activeTab === 'actions'
  const todayIso = new Date().toISOString().slice(0, 10)

  return (
    <div className="space-y-4 text-xs">
      {activeTab === 'pulse' && cockpit && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            <div className="rounded-xl border border-l-4 border-l-emerald-600 bg-white p-3"><p className="text-[10px] font-bold uppercase text-slate-500">Attendance Today</p><p className="text-lg font-extrabold tabular-nums text-emerald-700">{cockpit.todayMarked > 0 ? `${cockpit.todayAttendancePct}%` : 'Not marked'}</p><p className="text-[10px] text-slate-400">{cockpit.todayPresent}/{cockpit.todayMarked} marked · {cockpit.totalStudents} enrolled</p></div>
            <div className="rounded-xl border border-l-4 border-l-rose-500 bg-white p-3"><p className="text-[10px] font-bold uppercase text-slate-500">Absent Today</p><p className="text-lg font-extrabold tabular-nums text-rose-700">{cockpit.todayAbsent ?? 0}</p></div>
            <div className="rounded-xl border border-l-4 border-l-amber-500 bg-white p-3"><p className="text-[10px] font-bold uppercase text-slate-500">Pending Leaves</p><p className="text-lg font-extrabold tabular-nums text-amber-700">{cockpit.pendingLeaves ?? 0}</p></div>
            <div className="rounded-xl border border-l-4 border-l-sky-500 bg-white p-3"><p className="text-[10px] font-bold uppercase text-slate-500">Open Gate Passes</p><p className="text-lg font-extrabold tabular-nums">{cockpit.openGatePasses ?? 0}</p></div>
            <div className="rounded-xl border border-l-4 border-l-rose-600 bg-white p-3"><p className="text-[10px] font-bold uppercase text-slate-500">Fleet / Overdue</p><p className="text-lg font-extrabold tabular-nums text-rose-700">{(cockpit.openSafetyAlerts ?? 0) + (cockpit.overdueActions ?? 0)}</p><p className="text-[10px] text-slate-400">{cockpit.openSafetyAlerts ?? 0} fleet · {cockpit.overdueActions ?? 0} tasks</p></div>
            <div className="rounded-xl border border-l-4 border-l-indigo-600 bg-white p-3"><p className="text-[10px] font-bold uppercase text-slate-500">Wellbeing Open</p><p className="text-lg font-extrabold tabular-nums text-indigo-800">{cockpit.openWellbeingCases ?? 0}</p></div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Campus-Wide At-Risk Students ({(atRisk.atRiskStudents || []).length})</h2>
                  <p className="text-[10.5px] text-slate-500">All sections combined · &lt;75% 30-day attendance or &lt;50% marks average</p>
                </div>
                <div className="flex gap-1">
                  {[['ALL', 'All'], ['LOW_ATTENDANCE', '<75% Att'], ['LOW_MARKS', '<50% Marks']].map(([k, lbl]) => (
                    <button key={k} type="button" onClick={() => setRiskFilter(k)} className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${riskFilter === k ? 'bg-rose-700 text-white border-rose-700' : 'bg-white text-slate-600 border-slate-200'}`}>{lbl}</button>
                  ))}
                </div>
              </div>
              <div className="divide-y max-h-56 overflow-y-auto">
                {(atRisk.atRiskStudents || []).filter((s) => riskFilter === 'ALL' || (s.flags || []).includes(riskFilter)).length === 0 ? (
                  <p className="text-slate-400 py-3 text-center">No students currently flagged in this filter.</p>
                ) : (atRisk.atRiskStudents || []).filter((s) => riskFilter === 'ALL' || (s.flags || []).includes(riskFilter)).map((s) => (
                  <div key={s.studentId} className="py-1.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <strong>{s.fullName}</strong> <span className="text-slate-500">({s.sectionLabel} · {s.admissionNo})</span>
                    </div>
                    <div className="flex items-center gap-1.5 tabular-nums text-[10.5px]">
                      <span className={`rounded px-1.5 py-0.5 font-bold ${Number(s.attendance30dPct) < 75 ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-slate-50 text-slate-600 border border-slate-200'}`}>Att {s.attendance30dPct}%</span>
                      {s.avgMarksPct != null && (
                        <span className={`rounded px-1.5 py-0.5 font-bold ${Number(s.avgMarksPct) < 50 ? 'bg-amber-50 text-amber-800 border border-amber-200' : 'bg-slate-50 text-slate-600 border border-slate-200'}`}>Avg {s.avgMarksPct}%</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Faculty Coaching Overview ({(atRisk.facultyCoaching || []).length})</h2>
                  <p className="text-[10.5px] text-slate-500">Sorted with coaching priorities first across all teachers</p>
                </div>
                <div className="flex gap-1">
                  {[['ALL', 'All'], ['NEEDS_COACHING', 'Needs Coaching']].map(([k, lbl]) => (
                    <button key={k} type="button" onClick={() => setFacultyFilter(k)} className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${facultyFilter === k ? 'bg-indigo-700 text-white border-indigo-700' : 'bg-white text-slate-600 border-slate-200'}`}>{lbl}</button>
                  ))}
                </div>
              </div>
              <div className="divide-y max-h-56 overflow-y-auto">
                {(atRisk.facultyCoaching || []).filter((f) => facultyFilter === 'ALL' || f.needsCoachingCount > 0 || f.latestRating === 'NEEDS_COACHING').length === 0 ? (
                  <p className="text-slate-400 py-3 text-center">No faculty rows match this filter.</p>
                ) : (atRisk.facultyCoaching || []).filter((f) => facultyFilter === 'ALL' || f.needsCoachingCount > 0 || f.latestRating === 'NEEDS_COACHING').map((f) => (
                  <div key={f.teacherId} className="py-1.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <strong>{f.fullName}</strong>
                      <p className="text-[10px] text-slate-500">{f.observationCount} walkthroughs · {f.pendingLeavesCount} pending leaves</p>
                    </div>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${f.needsCoachingCount > 0 && f.latestRating !== 'NEEDS_COACHING' ? 'bg-amber-50 text-amber-800 border-amber-200' : f.latestRating === 'NEEDS_COACHING' ? 'bg-rose-50 text-rose-700 border-rose-200' : f.latestRating === 'EXEMPLARY' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-50 text-slate-600 border-slate-200'}`}>
                      {f.needsCoachingCount > 0 && f.latestRating && f.latestRating !== 'NEEDS_COACHING'
                        ? `${f.needsCoachingCount} Needs Coaching · Latest: ${f.latestRating}`
                        : (f.latestRating || 'UNRATED').replace('_', ' ')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
      <div className={`grid grid-cols-1 ${activeTab === 'pulse' ? 'lg:grid-cols-2' : ''} gap-4`}>
        {showObs && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
          <h2 className="text-sm font-bold">Classroom Observations ({overview.observations?.length || 0})</h2>
          {can('PRINCIPAL_LOOPS_WRITE') && (
            <div className="flex flex-wrap gap-1.5">
              <select value={obsForm.teacherUserId} onChange={(e) => setObsForm({ ...obsForm, teacherUserId: e.target.value })} className="rounded border bg-white px-2 py-1 flex-1 min-w-[140px]">
                {teachers.map((t) => <option key={t.id} value={t.id}>{t.fullName}</option>)}
              </select>
              <input value={obsForm.classLabel} onChange={(e) => setObsForm({ ...obsForm, classLabel: e.target.value })} placeholder="Class" className="rounded border px-2 py-1 w-24" />
              <select value={obsForm.rating} onChange={(e) => setObsForm({ ...obsForm, rating: e.target.value })} className="rounded border px-2 py-1">
                <option>EXEMPLARY</option><option>GOOD</option><option>NEEDS_COACHING</option>
              </select>
              <input value={obsForm.note} onChange={(e) => setObsForm({ ...obsForm, note: e.target.value })} placeholder="Walkthrough note" className="rounded border px-2 py-1 flex-1 min-w-[140px]" />
              <button onClick={async () => { try { await sprint9Api.addObservation({ ...obsForm, campusId, attachmentsJson: '[]' }); notify('Observation logged!'); setObsForm({ ...obsForm, note: '' }); load() } catch (e) { fail(e) } }} className="rounded bg-indigo-700 text-white px-3 py-1 font-bold">Log</button>
            </div>
          )}
          <div className="divide-y max-h-56 overflow-y-auto">
            {(overview.observations || []).length === 0 ? <p className="text-slate-400 py-2">No classroom observations logged yet.</p> : (overview.observations || []).map((o) => <div key={o.id} className="py-1.5"><strong>{o.teacherName}</strong> · {o.gradeLabel} · <span className="font-semibold text-indigo-700">{o.rating}</span><p className="text-slate-600">{o.note}</p></div>)}
          </div>
        </div>
        )}

        {showActions && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
          <h2 className="text-sm font-bold">Campus Action Items ({overview.actionItems?.length || 0})</h2>
          {can('PRINCIPAL_LOOPS_WRITE') && (
            <div className="flex flex-wrap gap-1.5">
              <input value={actionForm.title} onChange={(e) => setActionForm({ ...actionForm, title: e.target.value })} placeholder="Action item" className="rounded border px-2 py-1 flex-1 min-w-[140px]" />
              <input value={actionForm.ownerName} onChange={(e) => setActionForm({ ...actionForm, ownerName: e.target.value })} placeholder="Owner" className="rounded border px-2 py-1 w-28" />
              <button onClick={async () => { try { await sprint9Api.addActionItem({ ...actionForm, campusId }); notify('Action item created!'); setActionForm({ ...actionForm, title: '', ownerName: '' }); load() } catch (e) { fail(e) } }} className="rounded bg-slate-900 text-white px-3 py-1 font-bold inline-flex items-center gap-1"><Plus className="h-3 w-3" /> Add</button>
            </div>
          )}
          <div className="divide-y max-h-56 overflow-y-auto">
            {(overview.actionItems || []).length === 0 ? <p className="text-slate-400 py-2">No campus action items yet.</p> : (overview.actionItems || []).map((a) => {
              const isOverdue = !a.done && a.dueDate && String(a.dueDate) < todayIso
              return (
              <div key={a.id} className="py-1.5 flex items-center justify-between gap-2">
                <span className={a.done ? 'line-through text-slate-400' : ''}>
                  <strong>{a.title}</strong> · {a.ownerName} ({a.dueDate}){' '}
                  {isOverdue && <span className="rounded bg-rose-50 border border-rose-200 px-1.5 py-0.5 text-[9px] font-bold text-rose-700">Overdue</span>}
                </span>
                {can('PRINCIPAL_LOOPS_WRITE') && (
                  <button onClick={async () => { try { await sprint9Api.toggleActionItem(a.id, !a.done); load() } catch (e) { fail(e) } }} className="rounded border px-2 py-0.5 font-semibold">{a.done ? 'Reopen' : 'Done'}</button>
                )}
              </div>
              )
            })}
          </div>
        </div>
        )}
      </div>

      {showActions && (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
          <h3 className="font-bold">Academic Calendar ({overview.calendarEvents?.length || 0})</h3>
          {can('PRINCIPAL_LOOPS_WRITE') && (
            <div className="flex flex-wrap gap-1.5">
              <input type="date" value={calForm.eventDate} onChange={(e) => setCalForm({ ...calForm, eventDate: e.target.value })} className="rounded border px-2 py-1" />
              <input value={calForm.title} onChange={(e) => setCalForm({ ...calForm, title: e.target.value })} placeholder="Event title" className="rounded border px-2 py-1 flex-1 min-w-[120px]" />
              <button onClick={async () => { try { await sprint9Api.addCalendarEvent({ ...calForm, campusId }); notify('Calendar event added!'); setCalForm({ ...calForm, title: '' }); load() } catch (e) { fail(e) } }} className="rounded bg-indigo-700 text-white px-3 py-1 font-bold">Add</button>
            </div>
          )}
          {(overview.calendarEvents || []).map((ev) => <div key={ev.id} className="flex justify-between border-b py-1"><span><strong>{ev.title}</strong> ({ev.eventType})</span><span className="text-slate-500">{ev.eventDate}</span></div>)}
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
          <h3 className="font-bold">PTM Slots ({overview.ptmSlots?.length || 0}) · IST</h3>
          {can('PRINCIPAL_LOOPS_WRITE') && (
            <div className="flex flex-wrap gap-1.5 items-center">
              <select value={ptmForm.teacherUserId} onChange={(e) => setPtmForm({ ...ptmForm, teacherUserId: e.target.value })} className="rounded border bg-white px-2 py-1 min-w-[120px]">
                {teachers.map((t) => <option key={t.id} value={t.id}>{t.fullName}</option>)}
              </select>
              <input type="date" value={ptmForm.slotDate} onChange={(e) => setPtmForm({ ...ptmForm, slotDate: e.target.value })} className="rounded border px-2 py-1" />
              <input value={ptmForm.startTime} onChange={(e) => setPtmForm({ ...ptmForm, startTime: e.target.value })} className="w-16 rounded border px-2 py-1" placeholder="10:00" aria-label="Start time IST" />
              <input value={ptmForm.endTime} onChange={(e) => setPtmForm({ ...ptmForm, endTime: e.target.value })} className="w-16 rounded border px-2 py-1" placeholder="10:20" aria-label="End time IST" />
              <span className="text-[10px] font-semibold text-slate-400">IST</span>
              <button onClick={async () => { try { await sprint9Api.createPtmSlot({ ...ptmForm, campusId }); notify('PTM slot created (IST)!'); load() } catch (e) { fail(e) } }} className="rounded bg-indigo-700 text-white px-3 py-1 font-bold">Add Slot</button>
            </div>
          )}
          {(overview.ptmSlots || []).length === 0 ? <p className="text-slate-400">No PTM slots scheduled yet.</p> : (overview.ptmSlots || []).map((s) => <div key={s.id} className="flex justify-between border-b py-1"><span>{s.slotDate} {s.startTime}–{s.endTime} IST</span><span className="font-semibold">{s.status}</span></div>)}
        </div>
      </div>
      )}
    </div>
  )
}

export function LiveOpsTab({ activeTab = 'transport', can, campusId, notify, fail }) {
  const [data, setData] = useState({ gatePasses: [], visitors: [], routes: [], safetyAlerts: [], rteClaims: [] })
  const [students, setStudents] = useState([])
  const [vis, setVis] = useState({ fullName: '', phone: '', purpose: '', hostName: 'Principal' })
  const [gateForm, setGateForm] = useState({ studentId: '', pickupByName: '', reason: 'Medical appointment' })
  const [udiseEdits, setUdiseEdits] = useState({})
  const [otpInput, setOtpInput] = useState({})
  const [rteForm, setRteForm] = useState(() => ({ fyCode: getCurrentIndianFY().fyCode, quarter: 'Q1', perStudentRatePaise: 1800000 }))

  const load = useCallback(async () => {
    try {
      const [ov, st] = await Promise.all([
        opsApi.getOverview(),
        attendanceApi.listStudentsMini().catch(() => []),
      ])
      setData(ov)
      setStudents(st || [])
      if (!gateForm.studentId && st?.[0]?.id) setGateForm((p) => ({ ...p, studentId: st[0].id }))
    } catch (e) { fail(e) }
  }, [fail, gateForm.studentId])

  useEffect(() => { load() }, [activeTab])

  return (
    <div className="space-y-4 text-xs">
      {activeTab === 'gate' && can('OPS_GATE') && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
            <h2 className="text-sm font-bold">Early-Pickup Gate Passes ({data.gatePasses?.length || 0})</h2>
            <div className="flex flex-wrap gap-1.5">
              <select value={gateForm.studentId} onChange={(e) => setGateForm({ ...gateForm, studentId: e.target.value })} className="rounded border bg-white px-2 py-1 flex-1 min-w-[120px]">
                {students.map((s) => <option key={s.id} value={s.id}>{s.fullName} ({s.admissionNo})</option>)}
              </select>
              <input value={gateForm.pickupByName} onChange={(e) => setGateForm({ ...gateForm, pickupByName: e.target.value })} placeholder="Picked up by" className="rounded border px-2 py-1 w-32" />
              <button onClick={async () => { try { const r = await opsApi.issueGatePass({ ...gateForm, attachmentsJson: '[]' }); notify(`Gate Pass issued! Dev OTP: ${r.otpPreview || 'sent'}`); setGateForm({ ...gateForm, pickupByName: '' }); load() } catch (e) { fail(e) } }} className="rounded bg-indigo-700 text-white px-3 py-1 font-bold">Issue OTP</button>
            </div>
            {(data.gatePasses || []).length === 0 && <p className="text-slate-500">No gate passes issued yet.</p>}
            {(data.gatePasses || []).map((g) => (
              <div key={g.id} className="border-b py-2 flex flex-wrap items-center justify-between gap-2">
                <div><strong>{g.studentName}</strong> · {g.pickupByName}<p className="text-[10px] text-slate-500">{g.status} · {g.attempts}/{g.maxAttempts} tries</p></div>
                {g.status === 'ISSUED' && (
                  <div className="flex gap-1">
                    <input value={otpInput[g.id] || ''} onChange={(e) => setOtpInput({ ...otpInput, [g.id]: e.target.value })} placeholder="6-digit OTP" className="w-24 rounded border px-2 py-1" />
                    <button onClick={async () => { try { const r = await opsApi.verifyGatePass(g.id, otpInput[g.id] || ''); notify(`Gate Pass ${r.status}`); load() } catch (e) { fail(e) } }} className="rounded bg-emerald-700 text-white px-2.5 py-1 font-bold">Verify</button>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
            <h2 className="text-sm font-bold">Visitor Log (Masked Phones · {data.visitors?.length || 0})</h2>
            <div className="flex flex-wrap gap-1.5">
              <input value={vis.fullName} onChange={(e) => setVis({ ...vis, fullName: e.target.value })} placeholder="Visitor name" className="rounded border px-2 py-1 flex-1 min-w-[110px]" />
              <input value={vis.phone} onChange={(e) => setVis({ ...vis, phone: e.target.value })} placeholder="Mobile" className="rounded border px-2 py-1 w-28" />
              <input value={vis.purpose} onChange={(e) => setVis({ ...vis, purpose: e.target.value })} placeholder="Purpose" className="rounded border px-2 py-1 flex-1 min-w-[110px]" />
              <button onClick={async () => { try { await opsApi.checkInVisitor({ ...vis, campusId, attachmentsJson: '[]' }); notify('Visitor checked in (phone masked)!'); setVis({ ...vis, fullName: '', phone: '', purpose: '' }); load() } catch (e) { fail(e) } }} className="rounded bg-indigo-700 text-white px-3 py-1 font-bold">Check In</button>
            </div>
            {(data.visitors || []).map((v) => (
              <div key={v.id} className="border-b py-1.5 flex items-center justify-between">
                <span><strong>{v.fullName}</strong> ({v.phoneMasked}) · {v.purpose} · {v.status}</span>
                {v.status === 'INSIDE' && <button onClick={async () => { try { await opsApi.checkOutVisitor(v.id); notify('Checked out!'); load() } catch (e) { fail(e) } }} className="rounded border px-2 py-0.5 font-semibold">Check Out</button>}
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'transport' && can('OPS_TRANSPORT') && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold">Transport Fleet &amp; Safety Alerts (Routes: {data.routes?.length || 0} · Alerts: {data.safetyAlerts?.length || 0})</h2>
            <button onClick={async () => { try { const r = await opsApi.scanFcExpiry(30); notify(`FC expiry scan raised ${r.alertsRaised} alert(s)`); load() } catch (e) { fail(e) } }} className="rounded bg-amber-600 text-white px-3 py-1 font-bold">Scan FC ≤30d</button>
          </div>
          {(data.safetyAlerts || []).map((a) => <div key={a.id} className="border-b py-1.5 flex justify-between"><span><strong>[{a.severity}] {a.routeCode}</strong> · {a.alertType}: {a.message}</span><span className="font-semibold">{a.status}</span></div>)}
        </div>
      )}

      {activeTab === 'udise' && can('OPS_COMPLIANCE') && (
        <div className="space-y-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
          <h2 className="text-sm font-bold">UDISE+ APAAR &amp; PEN Readiness ({students.length} students)</h2>
          <div className="divide-y max-h-64 overflow-y-auto">
            {students.map((s) => {
              const ed = udiseEdits[s.id] || { apaarId: s.apaarId || '', penNo: s.penNo || '' }
              return (
                <div key={s.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold min-w-[160px]">{s.fullName} <span className="text-slate-400">({s.admissionNo})</span></span>
                  <div className="flex flex-wrap gap-1.5">
                    <input value={ed.apaarId} onChange={(e) => setUdiseEdits({ ...udiseEdits, [s.id]: { ...ed, apaarId: e.target.value } })} placeholder="APAAR ID" className="w-32 rounded border px-2 py-1 font-mono text-[10px]" />
                    <input value={ed.penNo} onChange={(e) => setUdiseEdits({ ...udiseEdits, [s.id]: { ...ed, penNo: e.target.value } })} placeholder="PEN No" className="w-28 rounded border px-2 py-1 font-mono text-[10px]" />
                    <button onClick={async () => { try { await opsApi.updateUdise(s.id, ed.apaarId, ed.penNo); notify(`Saved UDISE+ for ${s.fullName}`); load() } catch (e) { fail(e) } }} className="rounded bg-slate-900 text-white px-2.5 py-1 font-bold">Save</button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold">RTE Sec. 12(1)(c) Claim Batches ({data.rteClaims?.length || 0})</h2>
            <div className="flex gap-1.5">
              <select value={rteForm.quarter} onChange={(e) => setRteForm({ ...rteForm, quarter: e.target.value })} className="rounded border px-2 py-1"><option>Q1</option><option>Q2</option><option>Q3</option><option>Q4</option></select>
              <button onClick={async () => { try { await opsApi.createRteClaim(rteForm); notify('RTE claim batch generated!'); load() } catch (e) { fail(e) } }} className="rounded bg-indigo-700 text-white px-3 py-1 font-bold">Generate Claim</button>
            </div>
          </div>
          {(data.rteClaims || []).map((c) => <div key={c.id} className="border-b py-1.5 flex justify-between"><span><strong>{c.claimCode}</strong> ({c.fyCode} {c.quarter}) · {c.studentCount} students</span><span><strong>{fmtINR(c.amountPaise)}</strong> · {c.status}</span></div>)}
        </div>
        </div>
      )}
    </div>
  )
}

export function LiveMigrationTab({ campusId, notify, fail }) {
  const [batches, setBatches] = useState([])
  const [checklist, setChecklist] = useState([])
  const [entityType, setEntityType] = useState('STUDENTS')
  const [sourceSystem, setSourceSystem] = useState('ENTAB')
  const [fileName, setFileName] = useState('07_students_parents_and_siblings.csv')
  const [csvContent, setCsvContent] = useState('AdmissionNo,StudentName,Grade,Section,GuardianName,GuardianPhone,RteQuota,PendingFee,ApaarId,PenNo\nMIG-9001,Riya Deshmukh,5,A,Amit Deshmukh,9820011122,N,12000,990000009001,PEN20269001')
  const [dryResult, setDryResult] = useState(null)
  const [blast, setBlast] = useState(true)

  const load = useCallback(async () => {
    try {
      const [b, ch] = await Promise.all([
        migrationApi.listBatches(),
        migrationApi.getChecklist().catch(() => []),
      ])
      setBatches(b || [])
      setChecklist(ch || [])
    } catch (e) { fail(e) }
  }, [fail])

  useEffect(() => { load() }, [])

  const isMaster = entityType !== 'STUDENTS'
  const selectSheet = (item) => {
    setEntityType(item.entityType)
    setFileName(item.fileName)
    setDryResult(null)
  }

  const downloadErrorCsv = (csvText, name = 'migration-errors.csv') => {
    const blob = new Blob([csvText || ''], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = name
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-4 text-xs">
      {/* 15-Step Onboarding Checklist (QLV2-178) */}
      {checklist.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">48-Hr Onboarding Checklist (Sheets 00–14)</h2>
              <p className="text-[11px] text-slate-500">Import in dependency order — live database counts shown per master sheet</p>
            </div>
            <span className="rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 text-[10px] font-bold text-indigo-800">
              {checklist.filter((c) => c.liveCount > 0).length} / {checklist.length} populated
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
            {checklist.map((c) => {
              const active = entityType === c.entityType
              return (
                <div key={c.entityType} className={`rounded-lg border p-2.5 space-y-1.5 ${active ? 'border-indigo-500 bg-indigo-50/40' : 'border-slate-200 bg-slate-50/40'}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate">
                        {String(c.step).padStart(2, '0')} · {c.label}
                      </p>
                      <p className="text-[10px] text-slate-500 truncate">Deps: {c.dependsOn}</p>
                    </div>
                    <span className={`rounded-full border px-1.5 py-0.5 text-[10px] font-bold tabular-nums shrink-0 ${c.liveCount > 0 ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-white text-slate-500 border-slate-200'}`}>
                      {c.liveCount}
                    </span>
                  </div>
                  <div className="flex gap-1.5">
                    <button type="button" onClick={() => selectSheet(c)} className="flex-1 rounded border border-indigo-200 bg-white px-2 py-1 text-[10px] font-bold text-indigo-800 hover:bg-indigo-50">
                      Select
                    </button>
                    <button
                      type="button"
                      onClick={() => apiDownloadFile(migrationApi.getTemplateUrl(c.entityType), c.fileName).then(() => notify(`Downloaded ${c.fileName}`)).catch(fail)}
                      className="rounded border border-slate-200 bg-white px-2 py-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1"
                    >
                      <Download className="h-3 w-3" /> CSV
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold flex items-center gap-1.5"><Upload className="h-4 w-4 text-indigo-700" /> 48-Hr CSV Migration Studio</h2>
          <span className="rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-[10px] font-bold text-slate-700">
            Target: {entityType}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <select aria-label="Import sheet type" value={entityType} onChange={(e) => { setEntityType(e.target.value); setDryResult(null) }} className="rounded border bg-white px-2.5 py-1.5 font-semibold">
            {(checklist.length > 0 ? checklist : [{ entityType: 'STUDENTS', label: 'Students, Parents & Siblings' }]).map((c) => (
              <option key={c.entityType} value={c.entityType}>{c.step != null ? `${String(c.step).padStart(2, '0')} · ` : ''}{c.label}</option>
            ))}
          </select>
          {!isMaster && (
            <select value={sourceSystem} onChange={(e) => setSourceSystem(e.target.value)} className="rounded border px-2.5 py-1.5 bg-white">
              <option>ENTAB</option><option>FEDENA</option><option>NEXTOS</option><option>EXCEL</option><option>GENERIC</option>
            </select>
          )}
          <input value={fileName} onChange={(e) => setFileName(e.target.value)} className="rounded border px-2.5 py-1.5 flex-1 min-w-[160px]" placeholder="filename.csv" />
          <label className="rounded border border-indigo-300 bg-indigo-50 text-indigo-800 px-3 py-1.5 font-bold cursor-pointer hover:bg-indigo-100 inline-flex items-center gap-1">
            <Upload className="h-3.5 w-3.5" /> Choose CSV
            <input
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (!file) return
                setFileName(file.name)
                const reader = new FileReader()
                reader.onload = () => {
                  setCsvContent(String(reader.result || ''))
                  notify(`Loaded ${file.name} (${Math.round(file.size / 1024) || 1} KB) — click Run Dry-Run Diff.`)
                }
                reader.readAsText(file, 'utf-8')
              }}
            />
          </label>
          {!isMaster && (
            <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={blast} onChange={(e) => setBlast(e.target.checked)} /> Queue DPDP-safe WA launch blast</label>
          )}
        </div>
        <textarea value={csvContent} onChange={(e) => setCsvContent(e.target.value)} rows={4} className="w-full rounded border border-slate-300 font-mono text-[11px] p-2" />
        <div className="flex flex-wrap gap-2">
          <button
            onClick={async () => {
              try {
                const r = isMaster
                  ? await migrationApi.masterDryRun({ campusId, entityType, fileName, csvContent })
                  : await migrationApi.dryRunCsv({ campusId, sourceSystem, fileName, csvContent })
                setDryResult({ ...r, entityType })
                notify(`Dry-run complete: ${r.validRows} valid, ${r.duplicateRows} dup, ${r.errorRows} error`)
                load()
              } catch (e) { fail(e) }
            }}
            className="rounded-lg bg-slate-900 text-white px-4 py-1.5 font-bold"
          >
            Run Dry-Run Diff
          </button>
          {dryResult && dryResult.status === 'DRY_RUN' && dryResult.validRows > 0 && (
            <button
              onClick={async () => {
                try {
                  if (dryResult.entityType && dryResult.entityType !== 'STUDENTS') {
                    const c = await migrationApi.masterCommit(dryResult.batchId)
                    notify(`Committed ${c.committedCount} ${c.entityType} row(s)!`)
                  } else {
                    const c = await migrationApi.commitBatch(dryResult.batchId, blast)
                    notify(`Committed ${c.importedStudents} students (${c.waBlastQueued} DPDP-safe WA queued)!`)
                  }
                  setDryResult(null)
                  load()
                } catch (e) { fail(e) }
              }}
              className="rounded-lg bg-emerald-700 text-white px-4 py-1.5 font-bold inline-flex items-center gap-1"
            >
              <CheckCircle2 className="h-3.5 w-3.5" /> Commit Batch
            </button>
          )}
          {dryResult?.errorCsv && (dryResult.errorRows > 0 || dryResult.duplicateRows > 0) && (
            <button
              type="button"
              onClick={() => downloadErrorCsv(dryResult.errorCsv, `${(dryResult.entityType || 'migration').toLowerCase()}-errors.csv`)}
              className="rounded-lg border border-rose-300 bg-rose-50 text-rose-800 px-3 py-1.5 font-bold inline-flex items-center gap-1"
            >
              <Download className="h-3.5 w-3.5" /> Download Error CSV
            </button>
          )}
        </div>
        {dryResult && (
          <div className="rounded-lg border border-indigo-200 bg-indigo-50 p-3 space-y-1">
            <p><strong>Dry-Run Summary ({dryResult.entityType || 'STUDENTS'}):</strong> Total {dryResult.totalRows} · Valid {dryResult.validRows} · Duplicates {dryResult.duplicateRows} · Errors {dryResult.errorRows}{dryResult.siblingGroupsDetected ? ` · Sibling Groups ${dryResult.siblingGroupsDetected}` : ''}</p>
            {(dryResult.errorSamples || []).length > 0 && (
              <ul className="list-disc pl-5 text-[11px] text-rose-800">
                {dryResult.errorSamples.slice(0, 5).map((e, i) => <li key={i}>{e}</li>)}
              </ul>
            )}
          </div>
        )}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
        <h3 className="font-bold">Migration Batches ({batches.length})</h3>
        {batches.map((b) => {
          const bEntity = b.entityType || 'STUDENTS'
          const isMasterBatch = bEntity !== 'STUDENTS'
          return (
            <div key={b.id} className="border-b py-2 flex flex-wrap items-center justify-between gap-2">
              <div>
                <strong>{b.fileName}</strong>{' '}
                <span className="rounded bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 text-[9.5px] font-bold text-indigo-800">{bEntity}</span>{' '}
                <span className="font-semibold">{b.status}</span>
                <p className="text-[10px] text-slate-500">Total {b.totalRows} · Valid {b.validRows} · Dup {b.duplicateRows} · Err {b.errorRows}{!isMasterBatch ? ` · WA queued ${b.waBlastQueued}` : ''}</p>
              </div>
              <div className="flex gap-1.5">
                {b.status === 'DRY_RUN' && b.validRows > 0 && (
                  <button
                    onClick={async () => {
                      try {
                        if (isMasterBatch) {
                          const c = await migrationApi.masterCommit(b.id)
                          notify(`Committed ${c.committedCount} ${c.entityType} row(s)!`)
                        } else {
                          const c = await migrationApi.commitBatch(b.id, blast)
                          notify(`Committed ${c.importedStudents} students!`)
                        }
                        load()
                      } catch (e) { fail(e) }
                    }}
                    className="rounded bg-emerald-700 text-white px-2.5 py-1 font-bold"
                  >
                    Commit
                  </button>
                )}
                {!isMasterBatch && b.status === 'COMMITTED' && (
                  <button onClick={async () => { try { const rb = await migrationApi.rollbackBatch(b.id, 'UI surgical rollback'); notify(`Rolled back ${rb.archivedStudents} imported row(s)!`); load() } catch (e) { fail(e) } }} className="rounded border border-rose-300 text-rose-700 px-2.5 py-1 font-bold inline-flex items-center gap-1"><RotateCcw className="h-3 w-3" /> Rollback</button>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function LiveCampusModulesTab({ can, campusId, notify, fail }) {
  const [data, setData] = useState({ books: [], activeLoans: [], reservations: [], hostelRooms: [], activeAllocations: [], vendors: [], purchaseOrders: [], rfidDevices: [] })
  const [book, setBook] = useState({ barcode: '', title: '', author: '', totalCopies: 2 })
  const [room, setRoom] = useState({ blockName: 'Block A', roomNo: '', roomType: 'DOUBLE', bedCapacity: 2, monthlyFeePaise: 750000 })
  const [vendor, setVendor] = useState({ vendorCode: '', name: '', gstin: '' })
  const [skus, setSkus] = useState([])
  const [poForm, setPoForm] = useState({ vendorId: '', skuId: '', qty: 10, unitCostRupees: 250 })
  const [grnDraft, setGrnDraft] = useState({})
  const [rfid, setRfid] = useState({ deviceCode: '', label: '', deviceType: 'RFID_GATE' })
  const { run: runMut, isBusy } = useMutationAction()

  const load = useCallback(async () => {
    try {
      const canListSkus = can('FINANCE_READ') || can('SETUP_STORE_WRITE') || can('SETUP_ADMIN')
      const [ov, sk] = await Promise.all([
        campusModulesApi.getOverview(),
        canListSkus ? setupApi.listStoreSkus().catch(() => []) : Promise.resolve([]),
      ])
      setData(ov)
      if (canListSkus) {
        setSkus(sk || [])
        setPoForm((p) => ({
          ...p,
          vendorId: p.vendorId || ov?.vendors?.[0]?.id || '',
          skuId: p.skuId || sk?.[0]?.id || '',
        }))
      }
    } catch (e) { fail(e) }
  }, [fail, can])

  useEffect(() => { load() }, [])

  const bookCount = data.books?.length || 0
  const heading = can('OPS_LIBRARY') && can('OPS_HOSTEL') && can('OPS_PROCUREMENT')
    ? 'Library, Hostel & PO'
    : can('OPS_PROCUREMENT') && !can('OPS_LIBRARY')
      ? 'Store Vendors & POs'
      : 'Library Catalog & Loans'

  return (
    <div className="space-y-4 text-xs">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">{heading}</h1>
        <p className="text-xs text-slate-500">Campus library, hostel, procurement &amp; attendance device management</p>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {can('OPS_LIBRARY') && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
          <h2 className="text-sm font-bold">Library Catalog &amp; Loans ({bookCount} {bookCount === 1 ? 'book' : 'books'} · {data.activeLoans?.length || 0} {data.activeLoans?.length === 1 ? 'loan' : 'loans'})</h2>
          {(can('SETUP_ADMIN') || can('PRINCIPAL_LOOPS_WRITE')) && (
          <div className="flex flex-wrap gap-1.5">
            <input value={book.barcode} onChange={(e) => setBook({ ...book, barcode: e.target.value })} placeholder="Barcode" className="w-24 rounded border px-2 py-1" />
            <input value={book.title} onChange={(e) => setBook({ ...book, title: e.target.value })} placeholder="Book title" className="flex-1 rounded border px-2 py-1 min-w-[120px]" />
            <button onClick={async () => { try { await campusModulesApi.addBook({ campusId, ...book, category: 'GENERAL' }); notify('Book added!'); setBook({ ...book, barcode: '', title: '' }); load() } catch (e) { fail(e) } }} className="rounded bg-indigo-700 text-white px-3 py-1 font-bold">Add</button>
          </div>
          )}
          {(data.books || []).map((b) => {
            const avail = Number(b.availableCopies ?? 0)
            const hasActiveRes = (data.reservations || []).some((r) => r.bookId === b.id && ['REQUESTED', 'APPROVED'].includes(r.status))
            return (
              <div key={b.id} className="border-b py-1.5 flex flex-wrap items-center justify-between gap-2">
                <span><strong>{b.title}</strong> ({b.barcode})</span>
                <div className="flex items-center gap-2">
                  <span className={`font-semibold tabular-nums ${avail > 0 ? 'text-emerald-700' : 'text-rose-700'}`}>{avail}/{b.totalCopies} avail</span>
                  <button
                    type="button"
                    disabled={isBusy(`res-${b.id}`) || hasActiveRes}
                    onClick={() => runMut(`res-${b.id}`, async () => {
                      try {
                        const r = await campusModulesApi.reserveBook({ bookId: b.id, note: avail > 0 ? 'Hold requested from Library' : 'Waitlist interest' })
                        notify(`${r.requestType === 'HOLD' ? 'Hold reserved' : 'Joined waitlist'} for "${b.title}"!`)
                        load()
                      } catch (e) { fail(e) }
                    })}
                    className={`rounded border px-2 py-0.5 text-[10px] font-bold disabled:opacity-50 ${avail > 0 ? 'border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100' : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'}`}
                  >
                    {hasActiveRes ? 'Requested' : avail > 0 ? 'Hold Copy' : 'Join Waitlist'}
                  </button>
                </div>
              </div>
            )
          })}
          {(data.reservations || []).length > 0 && (
            <div className="pt-2 space-y-1.5 border-t border-slate-100">
              <p className="text-[11px] font-bold text-slate-600">Hold &amp; Waitlist Requests ({data.reservations.length})</p>
              {data.reservations.map((r) => {
                const isOpen = r.status === 'REQUESTED' || r.status === 'APPROVED'
                const isLibAdmin = can('PRINCIPAL_LOOPS_WRITE') || can('SETUP_ADMIN')
                return (
                  <div key={r.id} className="rounded border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <strong className="truncate">{r.bookTitle}</strong>
                        <span className={`rounded-full border px-1.5 py-0 text-[9.5px] font-bold ${r.requestType === 'HOLD' ? 'bg-indigo-50 text-indigo-800 border-indigo-200' : 'bg-amber-50 text-amber-800 border-amber-200'}`}>{r.requestType}</span>
                        <span className="rounded-full border border-slate-200 bg-white px-1.5 py-0 text-[9.5px] font-semibold text-slate-700">{r.status}</span>
                      </div>
                      <p className="text-[10px] text-slate-500">{r.requestedByName} · needed by {r.neededByDate}</p>
                    </div>
                    {isOpen && (
                      <div className="flex gap-1 shrink-0">
                        {isLibAdmin && r.status === 'REQUESTED' && (
                          <button type="button" onClick={async () => { try { await campusModulesApi.decideReservation(r.id, true); notify('Reservation approved!'); load() } catch (e) { fail(e) } }} className="rounded bg-emerald-700 text-white px-2 py-0.5 text-[10px] font-bold">Approve</button>
                        )}
                        <button type="button" onClick={async () => { try { await campusModulesApi.cancelReservation(r.id); notify('Reservation cancelled.'); load() } catch (e) { fail(e) } }} className="rounded border bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700">Cancel</button>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
          {(data.activeLoans || []).filter((l) => l.status === 'ISSUED').map((l) => (
            <div key={l.id} className="border-b py-1 flex justify-between items-center">
              <span>{l.title} → <strong>{l.studentName}</strong> (due {l.dueDate})</span>
              <button onClick={async () => { try { const r = await campusModulesApi.returnBook(l.id); notify(`Returned! Fine: ${fmtINR(r.finePaise)}`); load() } catch (e) { fail(e) } }} className="rounded border px-2 py-0.5 font-semibold">Return</button>
            </div>
          ))}
        </div>
      )}

      {can('OPS_HOSTEL') && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
          <h2 className="text-sm font-bold">Hostel Rooms &amp; Mess Passes ({data.hostelRooms?.length || 0})</h2>
          <div className="flex flex-wrap gap-1.5">
            <input value={room.roomNo} onChange={(e) => setRoom({ ...room, roomNo: e.target.value })} placeholder="Room no" className="w-20 rounded border px-2 py-1" />
            <input type="number" min="1" value={room.bedCapacity} onChange={(e) => setRoom({ ...room, bedCapacity: Number(e.target.value) })} className="w-16 rounded border px-2 py-1" />
            <button onClick={async () => { try { await campusModulesApi.createHostelRoom({ campusId, ...room }); notify('Hostel room added!'); setRoom({ ...room, roomNo: '' }); load() } catch (e) { fail(e) } }} className="rounded bg-indigo-700 text-white px-3 py-1 font-bold">Add Room</button>
          </div>
          {(data.hostelRooms || []).map((r) => <div key={r.id} className="border-b py-1 flex justify-between"><span><strong>{r.blockName} {r.roomNo}</strong> ({r.roomType})</span><span>{r.occupiedBeds}/{r.bedCapacity} beds · {fmtINR(r.monthlyFeePaise)}/mo</span></div>)}
          {(data.activeAllocations || []).filter((a) => a.status === 'ACTIVE').map((a) => (
            <div key={a.id} className="border-b py-1 flex justify-between items-center">
              <span>{a.studentName} · {a.blockName} {a.roomNo} ({a.messPassCode})</span>
              <button onClick={async () => { try { await campusModulesApi.vacateBed(a.id); notify('Bed vacated!'); load() } catch (e) { fail(e) } }} className="rounded border px-2 py-0.5 font-semibold">Vacate</button>
            </div>
          ))}
        </div>
      )}

      {can('OPS_PROCUREMENT') && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
          <h2 className="text-sm font-bold">Store Vendors &amp; POs ({data.vendors?.length || 0} vendors · {data.purchaseOrders?.length || 0} POs)</h2>
          <div className="flex flex-wrap gap-1.5">
            <input value={vendor.vendorCode} onChange={(e) => setVendor({ ...vendor, vendorCode: e.target.value })} placeholder="Code" className="w-20 rounded border px-2 py-1" />
            <input value={vendor.name} onChange={(e) => setVendor({ ...vendor, name: e.target.value })} placeholder="Vendor name" className="flex-1 rounded border px-2 py-1 min-w-[120px]" />
            <button onClick={async () => { try { await campusModulesApi.createVendor(vendor); notify('Vendor added!'); setVendor({ vendorCode: '', name: '', gstin: '' }); load() } catch (e) { fail(e) } }} className="rounded bg-indigo-700 text-white px-3 py-1 font-bold">Add Vendor</button>
          </div>
          {(data.vendors?.length > 0 && skus.length > 0) && (
            <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-100">
              <select value={poForm.vendorId} onChange={(e) => setPoForm({ ...poForm, vendorId: e.target.value })} className="rounded border bg-white px-2 py-1 min-w-[120px]">
                {data.vendors.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
              </select>
              <select value={poForm.skuId} onChange={(e) => setPoForm({ ...poForm, skuId: e.target.value })} className="rounded border bg-white px-2 py-1 flex-1 min-w-[120px]">
                {skus.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
              </select>
              <input type="number" min="1" value={poForm.qty} onChange={(e) => setPoForm({ ...poForm, qty: Number(e.target.value) })} className="w-16 rounded border px-2 py-1" placeholder="Qty" />
              <label className="inline-flex items-center gap-1 rounded border px-2 py-1 bg-white">
                <span className="text-slate-500">₹</span>
                <input type="number" min="1" value={poForm.unitCostRupees} onChange={(e) => setPoForm({ ...poForm, unitCostRupees: Number(e.target.value) })} className="w-16 outline-none tabular-nums" />
              </label>
              <button disabled={isBusy('create-po')} onClick={() => runMut('create-po', async () => { try { const r = await campusModulesApi.createPo({ campusId, vendorId: poForm.vendorId, items: [{ skuId: poForm.skuId, orderedQty: Number(poForm.qty || 1), unitCostPaise: Math.round(Number(poForm.unitCostRupees || 0) * 100) }] }); notify(`Created PO ${r.poNo} (${fmtINR(r.totalPaise)})!`); load() } catch (e) { fail(e) } })} className="rounded bg-slate-900 text-white px-3 py-1 font-bold disabled:opacity-50">{isBusy('create-po') ? 'Creating…' : 'Create PO'}</button>
            </div>
          )}
          {(data.purchaseOrders || []).map((p) => {
            const gd = grnDraft[p.id] || { skuId: skus?.[0]?.id || '', qty: 1 }
            return (
              <div key={p.id} className="border-b py-1.5 space-y-1.5">
                <div className="flex justify-between items-center">
                  <span><strong>{p.poNo}</strong> · {cleanDisplayName(p.vendorName)} · {fmtINR(p.totalPaise)} ({p.status})</span>
                  {p.status === 'DRAFT' && <button disabled={isBusy(`approve-po-${p.id}`)} onClick={() => runMut(`approve-po-${p.id}`, async () => { try { await campusModulesApi.approvePo(p.id); notify(`Approved ${p.poNo}`); load() } catch (e) { fail(e) } })} className="rounded bg-emerald-700 text-white px-2 py-0.5 font-bold disabled:opacity-50">{isBusy(`approve-po-${p.id}`) ? '…' : 'Approve'}</button>}
                </div>
                {(p.status === 'APPROVED' || p.status === 'PARTIAL_RECEIVED') && skus.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 items-center bg-slate-50 rounded px-2 py-1">
                    <select value={gd.skuId} onChange={(e) => setGrnDraft({ ...grnDraft, [p.id]: { ...gd, skuId: e.target.value } })} className="rounded border bg-white px-1.5 py-0.5 text-[11px]">
                      {skus.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
                    </select>
                    <input type="number" min="1" value={gd.qty} onChange={(e) => setGrnDraft({ ...grnDraft, [p.id]: { ...gd, qty: Number(e.target.value) } })} className="w-14 rounded border px-1.5 py-0.5 text-[11px]" />
                    <button disabled={isBusy(`grn-${p.id}`)} onClick={() => runMut(`grn-${p.id}`, async () => { try { const r = await campusModulesApi.postGrn(p.id, `UI-GRN-${p.id}-${Date.now()}`, [{ skuId: gd.skuId, receivedQty: Math.max(1, Number(gd.qty || 1)) }]); notify(`GRN ${r.grnNo} posted (${r.totalReceivedQty} received, PO ${r.poStatus})`); load() } catch (e) { fail(e) } })} className="rounded bg-indigo-700 text-white px-2 py-0.5 font-bold text-[11px] disabled:opacity-50">{isBusy(`grn-${p.id}`) ? 'Posting…' : 'Receive GRN'}</button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {can('OPS_RFID_ADMIN') && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
          <h2 className="text-sm font-bold">RFID / Biometric Devices ({data.rfidDevices?.length || 0})</h2>
          <div className="flex flex-wrap gap-1.5">
            <input value={rfid.deviceCode} onChange={(e) => setRfid({ ...rfid, deviceCode: e.target.value })} placeholder="GATE-01" className="w-24 rounded border px-2 py-1" />
            <input value={rfid.label} onChange={(e) => setRfid({ ...rfid, label: e.target.value })} placeholder="Reader label" className="flex-1 rounded border px-2 py-1 min-w-[120px]" />
            <button onClick={async () => { try { await campusModulesApi.registerRfidDevice({ campusId, ...rfid }); notify('RFID device registered!'); setRfid({ ...rfid, deviceCode: '', label: '' }); load() } catch (e) { fail(e) } }} className="rounded bg-indigo-700 text-white px-3 py-1 font-bold">Register</button>
          </div>
          {(data.rfidDevices || []).map((d) => <div key={d.id} className="border-b py-1 flex justify-between"><span><strong>{d.deviceCode}</strong> · {d.label}</span><span className="text-slate-500">{d.deviceType}</span></div>)}
        </div>
      )}
      </div>
    </div>
  )
}
