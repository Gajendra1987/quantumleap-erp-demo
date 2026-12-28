import React, { useState, useEffect, useCallback } from 'react'
import {
  LogOut, ShieldCheck, CheckCircle2, AlertTriangle, RefreshCw, Download,
  BookOpen, Settings, Users, IndianRupee, FileSpreadsheet, Baby, Lock, Unlock, Sparkles, Undo2, Send,
  Wallet, Activity, ShieldAlert, UploadCloud, Building2, Landmark, Shield, Globe
} from 'lucide-react'
import { authApi, attendanceApi, apiDownloadFile } from '../api/client'
import { setupApi } from '../api/setupApi'
import { crmApi } from '../api/crmApi'
import { feesApi } from '../api/feesApi'
import { portalApi } from '../api/portalApi'
import { academicsApi } from '../api/academicsApi'
import { i18nPushApi } from '../api/i18nPushApi'
import { LANGUAGES, t } from '../i18n/translations'
import { LivePayrollTab, LiveKpiLoopsTab, LiveOpsTab, LiveMigrationTab, LiveCampusModulesTab } from './LivePhase2Tabs'
import { LiveTrustCommandTab, LiveDpdpTab } from './LivePhase3Tabs'

const fmtINR = (paise) => `₹${(Number(paise || 0) / 100).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`

/**
 * 100% Live API Workspace rendered ONLY when VITE_DEMO_MODE === 'false'.
 * Zero mockData imports — every screen reads/writes real PostgreSQL 16 via JWT + HttpOnly refresh cookies.
 */
export default function LiveWorkspace({ user, brand, onLogout }) {
  const role = (user?.role || '').toUpperCase()
  const perms = new Set(user?.permissions || [])
  const can = (p) => perms.has(p)

  const navItems = [
    ...(can('ATTENDANCE_READ') || can('MARKS_READ') || can('DIARY_READ')
      ? [{ id: 'academics', label: 'Academics & Marks', icon: BookOpen }] : []),
    ...(can('SETUP_READ') ? [{ id: 'setup', label: 'Setup Masters', icon: Settings }] : []),
    ...(can('CRM_READ') ? [{ id: 'crm', label: 'Admissions CRM', icon: Users }] : []),
    ...(can('FINANCE_READ') ? [{ id: 'finance', label: 'Finance & Tally', icon: IndianRupee }] : []),
    ...(can('PARENT_PORTAL') ? [{ id: 'parent', label: 'Parent Portal', icon: Baby }] : []),
    ...(can('REPORTS_READ') || can('FINANCE_READ') || can('REPORT_UDISE') || can('CRM_READ')
      ? [{ id: 'reports', label: 'Reports & HPC', icon: FileSpreadsheet }] : []),
    ...(can('PAYROLL_READ') ? [{ id: 'payroll', label: 'Payroll & Tax', icon: Wallet }] : []),
    ...(can('KPI_READ') || can('PRINCIPAL_LOOPS_WRITE') ? [{ id: 'kpi-loops', label: 'KPIs & Loops', icon: Activity }] : []),
    ...(can('OPS_GATE') || can('OPS_TRANSPORT') || can('OPS_COMPLIANCE') ? [{ id: 'ops', label: 'Gate, GPS & RTE', icon: ShieldAlert }] : []),
    ...(can('MIGRATION_ADMIN') ? [{ id: 'migration', label: 'CSV Migration', icon: UploadCloud }] : []),
    ...(can('OPS_LIBRARY') || can('OPS_HOSTEL') || can('OPS_PROCUREMENT') || can('OPS_RFID_ADMIN')
      ? [{ id: 'campus', label: 'Library, Hostel & PO', icon: Building2 }] : []),
    ...(can('TRUST_COMMAND') ? [{ id: 'trust', label: 'Trust Command', icon: Landmark }] : []),
    ...(can('DPDP_ADMIN') || can('DPDP_SELF_SERVICE') ? [{ id: 'dpdp', label: 'DPDP Privacy', icon: Shield }] : []),
  ]

  const [tab, setTab] = useState(navItems[0]?.id || 'academics')
  const [lang, setLang] = useState(() => {
    try { return localStorage.getItem('ql_lang') || 'en' } catch { return 'en' }
  })
  const [refreshKey, setRefreshKey] = useState(0)
  const [defaultCampusId, setDefaultCampusId] = useState(user?.campusIds?.[0] || '')
  const [toast, setToast] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  // Shared master lists
  const [classes, setClasses] = useState([])
  const [subjects, setSubjects] = useState([])
  const [terms, setTerms] = useState([])
  const [campuses, setCampuses] = useState([])
  const [feeHeads, setFeeHeads] = useState([])
  const [storeSkus, setStoreSkus] = useState([])
  const [leads, setLeads] = useState([])
  const [funnel, setFunnel] = useState(null)
  const [trialBal, setTrialBal] = useState(null)
  const [diary, setDiary] = useState([])
  const [reportLib, setReportLib] = useState([])

  // Academics state
  const [sectionId, setSectionId] = useState('')
  const [roster, setRoster] = useState([])
  const [termId, setTermId] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const [marksGrid, setMarksGrid] = useState(null)
  const [lastDraft, setLastDraft] = useState(null)
  const [diaryTitle, setDiaryTitle] = useState('')
  const [diaryBody, setDiaryBody] = useState('')
  const [hpcDocs, setHpcDocs] = useState([])
  const [register, setRegister] = useState(null)
  const [board, setBoard] = useState('CBSE')

  // CRM new lead
  const [leadForm, setLeadForm] = useState({ childName: '', grade: 'Grade 1', parentName: '', parentPhone: '', source: 'WEBSITE' })
  // Parent state
  const [children, setChildren] = useState([])
  const [parentSummary, setParentSummary] = useState(null)

  const notify = useCallback((msg) => {
    setToast(msg)
    setError('')
    setTimeout(() => setToast((c) => (c === msg ? null : c)), 4000)
  }, [])

  const fail = useCallback((err) => {
    setError(err?.message || 'API error')
  }, [])

  const loadTab = useCallback(async (target) => {
    setLoading(true)
    setError('')
    try {
      if (target === 'academics') {
        const cls = can('ATTENDANCE_READ') ? await attendanceApi.listClasses() : []
        setClasses(cls || [])
        const sid = sectionId || cls?.[0]?.id || ''
        if (sid && !sectionId) setSectionId(sid)
        if (sid && can('ATTENDANCE_READ')) {
          const r = await attendanceApi.getRoster(sid)
          setRoster(r?.students || [])
        }
        if (can('SETUP_READ')) {
          const [subList, tResp] = await Promise.all([setupApi.listSubjects(), setupApi.listExamTerms()])
          const tList = Array.isArray(tResp) ? tResp : (tResp?.terms || [])
          setSubjects(subList || [])
          setTerms(tList)
          if (!subjectId && subList?.[0]?.id) setSubjectId(subList[0].id)
          if (!termId && tList?.[0]?.id) setTermId(tList[0].id)
        }
        if (can('DIARY_READ')) setDiary(await portalApi.listDiary())
      } else if (target === 'setup') {
        const [c, s, f, k, tResp] = await Promise.all([
          setupApi.listCampuses(), setupApi.listSubjects(), setupApi.listFeeHeads(),
          setupApi.listStoreSkus(), setupApi.listExamTerms(),
        ])
        setCampuses(c || []); setSubjects(s || []); setFeeHeads(f || []); setStoreSkus(k || [])
        setTerms(Array.isArray(tResp) ? tResp : (tResp?.terms || []))
      } else if (target === 'crm') {
        const [l, fn] = await Promise.all([crmApi.listLeads(), crmApi.getFunnel()])
        setLeads(l || []); setFunnel(fn)
      } else if (target === 'finance') {
        setTrialBal(await feesApi.getTrialBalance())
      } else if (target === 'parent') {
        const [ch, sm, d] = await Promise.all([attendanceApi.myChildren(), portalApi.getParentSummary(), portalApi.listDiary()])
        setChildren(ch || []); setParentSummary(sm); setDiary(d || [])
      } else if (target === 'reports') {
        setReportLib(await academicsApi.listReportsLibrary())
        if (can('ATTENDANCE_READ')) {
          const cls = await attendanceApi.listClasses()
          setClasses(cls || [])
          if (!sectionId && cls?.[0]?.id) setSectionId(cls[0].id)
        }
        if (can('SETUP_READ')) {
          const tResp = await setupApi.listExamTerms()
          const tList = Array.isArray(tResp) ? tResp : (tResp?.terms || [])
          setTerms(tList)
          if (!termId && tList?.[0]?.id) setTermId(tList[0].id)
        }
      }
    } catch (err) { fail(err) } finally { setLoading(false) }
  }, [sectionId, subjectId, termId, fail])

  useEffect(() => {
    i18nPushApi.getPreference().then((r) => {
      if (r?.langCode) {
        setLang(r.langCode)
        try { localStorage.setItem('ql_lang', r.langCode) } catch {}
      }
    }).catch(() => {})
  }, [])

  useEffect(() => {
    if (!defaultCampusId && can('SETUP_READ')) {
      setupApi.listCampuses().then((list) => { if (list?.[0]?.id) setDefaultCampusId(list[0].id) }).catch(() => {})
    }
  }, [defaultCampusId])

  useEffect(() => { loadTab(tab) }, [tab])

  const loadMarks = async () => {
    if (!termId || !subjectId || !sectionId) return
    try {
      const g = await academicsApi.getMarksGrid(termId, subjectId, sectionId)
      setMarksGrid(g)
      if (can('HPC_READ')) setHpcDocs(await academicsApi.listHpcDocuments(sectionId, termId))
    } catch (err) { fail(err) }
  }

  const saveRollCall = async () => {
    try {
      const today = new Date().toISOString().slice(0, 10)
      const items = roster.map((s) => ({ studentId: s.id, status: s.status || 'P' }))
      const res = await attendanceApi.submitRollCall(sectionId, today, items)
      notify(`Saved live to PostgreSQL: ${res.present} Present, ${res.absent} Absent, ${res.onLeave} Leave`)
    } catch (err) { fail(err) }
  }

  const saveMarks = async () => {
    if (!marksGrid) return
    try {
      const entries = marksGrid.rows.map((r) => ({
        studentId: r.studentId, score: Number(r.score ?? 0), remark: r.remark || '', attachmentsJson: r.attachmentsJson || '[]',
      }))
      const res = await academicsApi.upsertMarks({ examTermId: termId, subjectId, entries })
      notify(`Saved ${res.savedCount} subject mark(s) to PostgreSQL!`)
      loadMarks()
    } catch (err) { fail(err) }
  }

  const runAiDraft = async (studentId) => {
    try {
      const d = await academicsApi.draftAiRemark({ examTermId: termId, subjectId, studentId })
      setLastDraft(d)
      notify(`Zero-PII draft ready (${d.providerName}) — review & click Apply or Undo`)
    } catch (err) { fail(err) }
  }

  const handleLogout = async () => {
    try { await authApi.logout() } finally { onLogout() }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="bg-slate-900 text-white px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-indigo-600 flex items-center justify-center font-extrabold text-sm">{brand?.crest || 'QL'}</div>
          <div>
            <p className="text-sm font-bold leading-tight">{brand?.schoolName || 'QuantumLeap Live'}</p>
            <p className="text-[11px] text-emerald-300 font-semibold flex items-center gap-1">
              <ShieldCheck className="h-3 w-3" /> {t(lang, 'liveBadge')} · Role: {role}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <label className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2 py-1.5">
            <Globe className="h-3.5 w-3.5 text-indigo-300" />
            <select
              aria-label="Language"
              value={lang}
              onChange={async (e) => {
                const next = e.target.value
                setLang(next)
                try { localStorage.setItem('ql_lang', next) } catch {}
                try { await i18nPushApi.setPreference(next); notify(`${t(next, 'languageSaved')} (${next.toUpperCase()})`) } catch (err) { fail(err) }
              }}
              className="bg-transparent text-xs font-semibold text-white outline-none cursor-pointer"
            >
              {LANGUAGES.map((l) => <option key={l.code} value={l.code} className="text-slate-900">{l.label}</option>)}
            </select>
          </label>
          <button onClick={() => { setRefreshKey((k) => k + 1); loadTab(tab) }} className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-3 py-1.5 hover:bg-slate-700"><RefreshCw className="h-3.5 w-3.5" /> {t(lang, 'refresh')}</button>
          <button onClick={handleLogout} className="inline-flex items-center gap-1 rounded-lg bg-rose-700 px-3 py-1.5 font-semibold hover:bg-rose-800"><LogOut className="h-3.5 w-3.5" /> {t(lang, 'signOut')}</button>
        </div>
      </header>

      <div className="flex-1 flex flex-col md:flex-row max-w-[1440px] w-full mx-auto">
        <nav className="md:w-60 bg-white border-b md:border-b-0 md:border-r border-slate-200 p-3 flex md:flex-col gap-1 overflow-x-auto">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => setTab(id)} className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold whitespace-nowrap transition ${tab === id ? 'bg-indigo-700 text-white' : 'text-slate-700 hover:bg-slate-100'}`}>
              <Icon className="h-4 w-4 shrink-0" /> {t(lang, `nav_${id}`) !== `nav_${id}` ? t(lang, `nav_${id}`) : label}
            </button>
          ))}
        </nav>

        <main className="flex-1 p-5 space-y-4 min-w-0">
          {error && (
            <div role="alert" className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-900 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" /> <span>{error}</span>
            </div>
          )}
          {loading && <p className="text-xs text-slate-500">Loading live data from backend...</p>}

          {/* ACADEMICS: Attendance, Marks Grid, AI Draft/Undo, Diary */}
          {tab === 'academics' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-bold">Live 10-Sec Attendance (PostgreSQL)</h2>
                  <div className="flex items-center gap-2">
                    <select value={sectionId} onChange={async (e) => { setSectionId(e.target.value); const r = await attendanceApi.getRoster(e.target.value); setRoster(r?.students || []) }} className="rounded border border-slate-300 px-2.5 py-1 text-xs">
                      {classes.map((c) => <option key={c.id} value={c.id}>{c.label} ({c.studentCount})</option>)}
                    </select>
                    <button onClick={saveRollCall} className="rounded-lg bg-indigo-700 px-3 py-1.5 text-xs font-bold text-white inline-flex items-center gap-1"><Send className="h-3.5 w-3.5" /> Submit Live Roll Call</button>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {roster.map((s) => (
                    <div key={s.id} className="flex items-center justify-between border border-slate-200 rounded-lg px-3 py-2 text-xs">
                      <div><strong>{s.fullName}</strong><p className="text-[10px] text-slate-500">{s.admissionNo} · {s.guardianPhone}</p></div>
                      <div className="flex gap-1">
                        {['P', 'A', 'L'].map((st) => (
                          <button key={st} onClick={() => setRoster((prev) => prev.map((x) => x.id === s.id ? { ...x, status: st } : x))} className={`h-7 w-7 rounded font-bold border ${s.status === st ? (st === 'P' ? 'bg-emerald-600 text-white' : st === 'A' ? 'bg-rose-600 text-white' : 'bg-amber-500 text-white') : 'bg-slate-50 text-slate-500'}`}>{st}</button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {can('MARKS_READ') && (
                <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm font-bold">Live Dynamic Subject Marks Grid &amp; AI Draft</h2>
                    <div className="flex flex-wrap gap-2 text-xs">
                      <select value={termId} onChange={(e) => setTermId(e.target.value)} className="rounded border border-slate-300 px-2 py-1">
                        {terms.map((t) => <option key={t.id} value={t.id}>{t.name} {t.locked ? '(LOCKED)' : ''}</option>)}
                      </select>
                      <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="rounded border border-slate-300 px-2 py-1">
                        {subjects.map((s) => <option key={s.id} value={s.id}>{s.name} (/{s.maxMarks})</option>)}
                      </select>
                      <button onClick={loadMarks} className="rounded bg-slate-800 text-white px-3 py-1 font-semibold">Load Grid</button>
                      {can('MARKS_WRITE') && <button onClick={saveMarks} className="rounded bg-emerald-700 text-white px-3 py-1 font-bold">Save Marks</button>}
                    </div>
                  </div>
                  {lastDraft && (
                    <div className="rounded-lg border border-indigo-200 bg-indigo-50 p-3 text-xs space-y-2">
                      <p><strong>AI Draft ({lastDraft.providerName}, Zero-PII verified):</strong> {lastDraft.draftText}</p>
                      <div className="flex gap-2">
                        <button onClick={async () => { try { await academicsApi.applyAiRemark(lastDraft.id); notify('Remark applied & signed off!'); loadMarks() } catch (e) { fail(e) } }} className="rounded bg-indigo-700 text-white px-3 py-1 font-bold">Apply &amp; Sign Off</button>
                        <button onClick={async () => { try { await academicsApi.undoAiRemark(lastDraft.id); notify('Undone — previous remark restored!'); setLastDraft(null); loadMarks() } catch (e) { fail(e) } }} className="rounded border border-slate-300 bg-white px-3 py-1 font-semibold inline-flex items-center gap-1"><Undo2 className="h-3 w-3" /> Undo</button>
                      </div>
                    </div>
                  )}
                  {marksGrid && (
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-50 border-y text-[11px] uppercase text-slate-500">
                        <tr><th className="p-2">Student</th><th className="p-2">Score /{marksGrid.maxMarks}</th><th className="p-2">Grade</th><th className="p-2">Remark</th><th className="p-2">AI</th></tr>
                      </thead>
                      <tbody className="divide-y">
                        {marksGrid.rows.map((r) => (
                          <tr key={r.studentId}>
                            <td className="p-2 font-semibold">{r.studentName}</td>
                            <td className="p-2"><input type="number" value={r.score ?? ''} onChange={(e) => setMarksGrid((g) => ({ ...g, rows: g.rows.map((x) => x.studentId === r.studentId ? { ...x, score: e.target.value } : x) }))} className="w-20 rounded border border-slate-300 px-2 py-1" /></td>
                            <td className="p-2 font-bold text-indigo-700">{r.grade || '—'}</td>
                            <td className="p-2"><input value={r.remark || ''} onChange={(e) => setMarksGrid((g) => ({ ...g, rows: g.rows.map((x) => x.studentId === r.studentId ? { ...x, remark: e.target.value } : x) }))} className="w-full rounded border border-slate-300 px-2 py-1" /></td>
                            <td className="p-2">{can('AI_REMARK_DRAFT') && <button onClick={() => runAiDraft(r.studentId)} className="rounded bg-indigo-50 border border-indigo-200 px-2 py-1 font-bold text-indigo-800 inline-flex items-center gap-1"><Sparkles className="h-3 w-3" /> Draft</button>}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}

              {can('DIARY_WRITE') && (
                <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2 text-xs">
                  <h2 className="text-sm font-bold">Post Class Diary (Live)</h2>
                  <div className="flex flex-wrap gap-2">
                    <input value={diaryTitle} onChange={(e) => setDiaryTitle(e.target.value)} placeholder="Diary title" className="flex-1 rounded border border-slate-300 px-3 py-1.5" />
                    <input value={diaryBody} onChange={(e) => setDiaryBody(e.target.value)} placeholder="Homework notes" className="flex-1 rounded border border-slate-300 px-3 py-1.5" />
                    <button onClick={async () => { try { await portalApi.createDiary({ campusId: classes[0]?.campusId, audience: 'ALL_PARENTS', subject: 'Notice', title: diaryTitle, body: diaryBody, attachmentsJson: '[]', consentRequired: false }); setDiaryTitle(''); setDiaryBody(''); notify('Diary posted live!'); setDiary(await portalApi.listDiary()) } catch (e) { fail(e) } }} className="rounded bg-indigo-700 text-white px-4 py-1.5 font-bold">Post</button>
                  </div>
                  <p className="text-[11px] text-slate-500">Visible entries: {diary.length}</p>
                </div>
              )}
            </div>
          )}

          {/* SETUP MASTERS */}
          {tab === 'setup' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
                <h2 className="text-sm font-bold">Campuses ({campuses.length})</h2>
                {campuses.map((c) => <div key={c.id} className="flex justify-between border-b py-1.5"><strong>{c.name} ({c.board})</strong><span>{c.enrolled}/{c.seatCap} seats</span></div>)}
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
                <h2 className="text-sm font-bold">Exam Terms &amp; Server Lock</h2>
                {terms.map((t) => (
                  <div key={t.id} className="flex items-center justify-between border-b py-1.5">
                    <span><strong>{t.name}</strong> ({t.weightagePct}%) · {t.locked ? 'LOCKED' : 'OPEN'}</span>
                    {can('MARKS_LOCK') && (
                      <button onClick={async () => { try { t.locked ? await academicsApi.unlockTerm(t.id, 'UI audit unlock') : await academicsApi.lockTerm(t.id); notify(`Updated lock for ${t.name}`); loadTab('setup') } catch (e) { fail(e) } }} className="inline-flex items-center gap-1 rounded border px-2 py-1 font-semibold">
                        {t.locked ? <><Unlock className="h-3 w-3" /> Unlock</> : <><Lock className="h-3 w-3" /> Lock</>}
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-1.5">
                <h2 className="text-sm font-bold">Fee Heads ({feeHeads.length})</h2>
                {feeHeads.map((f) => <div key={f.id} className="flex justify-between border-b py-1"><span>{f.name} ({f.payoutEntity})</span><strong>{fmtINR(f.amountPaise)}</strong></div>)}
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-1.5">
                <h2 className="text-sm font-bold">Store HSN SKUs ({storeSkus.length})</h2>
                {storeSkus.map((k) => <div key={k.id} className="flex justify-between border-b py-1"><span>{k.name} (HSN {k.hsnCode}, {k.gstPct}%)</span><strong>{fmtINR(k.unitPricePaise)}</strong></div>)}
              </div>
            </div>
          )}

          {/* ADMISSIONS CRM */}
          {tab === 'crm' && (
            <div className="space-y-4 text-xs">
              {funnel && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="rounded-xl border bg-white p-3"><p className="text-slate-500">Total Leads</p><p className="text-xl font-bold">{funnel.totalLeads}</p></div>
                  <div className="rounded-xl border bg-white p-3"><p className="text-slate-500">Active</p><p className="text-xl font-bold">{funnel.activeLeads}</p></div>
                  <div className="rounded-xl border bg-white p-3"><p className="text-slate-500">Enrolled</p><p className="text-xl font-bold text-emerald-700">{funnel.enrolledCount}</p></div>
                  <div className="rounded-xl border bg-white p-3"><p className="text-slate-500">Overdue SLAs</p><p className="text-xl font-bold text-rose-700">{funnel.overdueSlaCount}</p></div>
                </div>
              )}
              {can('CRM_WRITE') && (
                <div className="rounded-xl border bg-white p-4 flex flex-wrap gap-2">
                  <input value={leadForm.childName} onChange={(e) => setLeadForm({ ...leadForm, childName: e.target.value })} placeholder="Child name" className="rounded border px-2.5 py-1.5" />
                  <input value={leadForm.parentName} onChange={(e) => setLeadForm({ ...leadForm, parentName: e.target.value })} placeholder="Parent name" className="rounded border px-2.5 py-1.5" />
                  <input value={leadForm.parentPhone} onChange={(e) => setLeadForm({ ...leadForm, parentPhone: e.target.value })} placeholder="Mobile" className="rounded border px-2.5 py-1.5" />
                  <button onClick={async () => { try { await crmApi.createLead({ ...leadForm, campusId: user?.campusIds?.[0] }); notify('Lead created in PostgreSQL!'); setLeadForm({ ...leadForm, childName: '', parentName: '', parentPhone: '' }); loadTab('crm') } catch (e) { fail(e) } }} className="rounded bg-indigo-700 text-white px-4 py-1.5 font-bold">Add Lead</button>
                </div>
              )}
              <div className="rounded-xl border bg-white overflow-hidden">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 border-b text-[11px] uppercase text-slate-500"><tr><th className="p-2.5">Code</th><th className="p-2.5">Child</th><th className="p-2.5">Grade</th><th className="p-2.5">Stage</th></tr></thead>
                  <tbody className="divide-y">{leads.map((l) => <tr key={l.id}><td className="p-2.5 font-mono">{l.leadCode}</td><td className="p-2.5 font-semibold">{l.childName}</td><td className="p-2.5">{l.grade}</td><td className="p-2.5">{l.stage}</td></tr>)}</tbody>
                </table>
              </div>
            </div>
          )}

          {/* FINANCE & TALLY */}
          {tab === 'finance' && trialBal && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl border bg-white p-4"><p className="text-slate-500">Total Debits</p><p className="text-xl font-bold">{fmtINR(trialBal.totalDebitPaise)}</p></div>
                <div className="rounded-xl border bg-white p-4"><p className="text-slate-500">Total Credits</p><p className="text-xl font-bold">{fmtINR(trialBal.totalCreditPaise)}</p></div>
                <div className={`rounded-xl border p-4 ${trialBal.variancePaise === 0 ? 'bg-emerald-50 border-emerald-200' : 'bg-rose-50 border-rose-200'}`}><p className="text-slate-600">Trial Balance Variance</p><p className="text-xl font-bold">{fmtINR(trialBal.variancePaise)}</p></div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => apiDownloadFile(feesApi.getTallyXmlPath('2026-04-01', '2027-03-31'), 'tally-prime.xml').then(() => notify('Downloaded balanced Tally Prime XML!')).catch(fail)} className="rounded-lg bg-indigo-700 text-white px-4 py-2 font-bold inline-flex items-center gap-1.5"><Download className="h-3.5 w-3.5" /> Tally Prime XML</button>
                <button onClick={() => apiDownloadFile(feesApi.getReceiptsCsvPath('2026-04-01', '2027-03-31'), 'receipts.csv').then(() => notify('Downloaded safe Receipts CSV!')).catch(fail)} className="rounded-lg border border-slate-300 bg-white px-4 py-2 font-semibold inline-flex items-center gap-1.5"><Download className="h-3.5 w-3.5" /> Receipts CSV</button>
              </div>
            </div>
          )}

          {/* PARENT PORTAL */}
          {tab === 'parent' && (
            <div className="space-y-4 text-xs">
              <div className="rounded-xl border bg-white p-4 space-y-2">
                <h2 className="text-sm font-bold">My Linked Children ({children.length})</h2>
                {children.map((c) => (
                  <div key={c.id} className="flex justify-between border-b py-2">
                    <div><strong>{c.fullName}</strong> <span className="text-slate-500">· {c.admissionNo}</span></div>
                    <span>Pending Fees: <strong>{fmtINR(c.feePendingPaise)}</strong></span>
                  </div>
                ))}
                {parentSummary && <p className="text-slate-600">Total Pending: <strong>{fmtINR(parentSummary.totalFeePendingPaise)}</strong> · Open Leaves: {parentSummary.openLeaveCount}</p>}
              </div>
              <div className="rounded-xl border bg-white p-4 space-y-2">
                <h2 className="text-sm font-bold">Class Diary &amp; Circulars ({diary.length})</h2>
                {diary.map((d) => <div key={d.id} className="border-b py-2"><strong>{d.title}</strong><p className="text-slate-600">{d.body}</p></div>)}
              </div>
            </div>
          )}

          {/* REPORTS & HPC */}
          {tab === 'reports' && (
            <div className="space-y-4 text-xs">
              <div className="rounded-xl border bg-white p-4 flex flex-wrap items-center gap-2">
                <select value={sectionId} onChange={(e) => setSectionId(e.target.value)} className="rounded border px-2.5 py-1.5">{classes.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select>
                <select value={termId} onChange={(e) => setTermId(e.target.value)} className="rounded border px-2.5 py-1.5">{terms.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
                <select value={board} onChange={(e) => setBoard(e.target.value)} className="rounded border px-2.5 py-1.5"><option>CBSE</option><option>ICSE</option><option>IB</option></select>
                <button onClick={async () => { try { setRegister(await academicsApi.getRegister(sectionId, termId, board)) } catch (e) { fail(e) } }} className="rounded bg-slate-900 text-white px-3 py-1.5 font-semibold">Compute Register</button>
                {can('HPC_RENDER') && <button onClick={async () => { try { const j = await academicsApi.preRenderHpcBatch({ examTermId: termId, sectionId, board, brandName: brand?.schoolName, brandColorHex: brand?.primary }); notify(`Pre-rendered ${j.renderedCount} HPC PDF(s) → ${j.status}`); setHpcDocs(await academicsApi.listHpcDocuments(sectionId, termId)) } catch (e) { fail(e) } }} className="rounded bg-indigo-700 text-white px-3 py-1.5 font-bold">Pre-Render HPC PDFs</button>}
              </div>
              {register && (
                <div className="rounded-xl border bg-white p-4">
                  <p className="font-bold mb-2">{register.board} {register.termName} — {register.subjectCount} Subjects (/{register.dynamicTotalMax})</p>
                  {register.rows.map((r) => <div key={r.studentId} className="flex justify-between border-b py-1"><span>#{r.rank} · <strong>{r.studentName}</strong></span><span>{r.totalObtained}/{r.totalMax} ({r.percentage}%) · Grade <strong>{r.grade}</strong></span></div>)}
                </div>
              )}
              {hpcDocs.length > 0 && (
                <div className="rounded-xl border bg-white p-4 space-y-1.5">
                  <p className="font-bold">Pre-Rendered Immutable HPC PDFs ({hpcDocs.length})</p>
                  {hpcDocs.map((d) => <div key={d.id} className="flex justify-between border-b py-1"><span>{d.studentName} (v{d.versionNo}, {d.board})</span><button onClick={async () => { try { const u = await academicsApi.getHpcDownloadUrl(d.id); window.open(u.downloadUrl, '_blank', 'noopener') } catch (e) { fail(e) } }} className="text-indigo-700 font-bold hover:underline">Signed PDF ↓</button></div>)}
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {reportLib.map((r) => (
                  <div key={r.code} className="rounded-xl border bg-white p-4 flex items-center justify-between gap-2">
                    <div><p className="font-bold">{r.title}</p><p className="text-[10px] text-slate-500">{r.category}</p></div>
                    <button onClick={() => apiDownloadFile(academicsApi.getReportExportUrl(r.code, r.code === 'BOARD_RESULTS' ? { sectionId, termId, board } : {}), `${r.code.toLowerCase()}.csv`).then(() => notify(`Exported ${r.code} (UTF-8 BOM safe)!`)).catch(fail)} className="rounded border px-2.5 py-1.5 font-semibold hover:bg-slate-50 inline-flex items-center gap-1"><Download className="h-3.5 w-3.5" /> CSV</button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'payroll' && <LivePayrollTab key={refreshKey} can={can} notify={notify} fail={fail} />}
          {tab === 'kpi-loops' && <LiveKpiLoopsTab key={refreshKey} can={can} campusId={defaultCampusId || user?.campusIds?.[0]} notify={notify} fail={fail} />}
          {tab === 'ops' && <LiveOpsTab key={refreshKey} can={can} campusId={defaultCampusId || user?.campusIds?.[0]} notify={notify} fail={fail} />}
          {tab === 'migration' && <LiveMigrationTab key={refreshKey} campusId={defaultCampusId || user?.campusIds?.[0]} notify={notify} fail={fail} />}
          {tab === 'campus' && <LiveCampusModulesTab key={refreshKey} can={can} campusId={defaultCampusId || user?.campusIds?.[0]} notify={notify} fail={fail} />}
          {tab === 'trust' && <LiveTrustCommandTab key={refreshKey} can={can} campusId={defaultCampusId || user?.campusIds?.[0]} notify={notify} fail={fail} />}
          {tab === 'dpdp' && <LiveDpdpTab key={refreshKey} can={can} notify={notify} fail={fail} />}
        </main>
      </div>

      {toast && (
        <div role="status" className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-xs font-medium text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" /><span>{toast}</span>
        </div>
      )}
    </div>
  )
}
