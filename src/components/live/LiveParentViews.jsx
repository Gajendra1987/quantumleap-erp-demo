import React, { useState, useEffect, useCallback } from 'react'
import { Home, BookOpen, Bus, CheckCircle2, Bell, ShieldCheck, Calculator, FileText } from 'lucide-react'
import { attendanceApi } from '../../api/client'
import { portalApi } from '../../api/portalApi'
import { i18nPushApi } from '../../api/i18nPushApi'
import { enterpriseAiApi } from '../../api/enterpriseAiApi'
import { academicsApi } from '../../api/academicsApi'
import { fmtINR } from '../../utils/formatters'

export default function LiveParentViews({ activeTab = 'home', notify, fail }) {
  const [children, setChildren] = useState([])
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [selectedChildId, setSelectedChildId] = useState('ALL')
  const [diary, setDiary] = useState([])
  const [leaves, setLeaves] = useState([])
  const [leaveForm, setLeaveForm] = useState({ studentId: '', fromDate: new Date().toISOString().slice(0, 10), toDate: new Date().toISOString().slice(0, 10), reason: '' })
  const [emiQuote, setEmiQuote] = useState(null)
  const [devices, setDevices] = useState([])
  const [marksheet, setMarksheet] = useState(null)
  const [phoneFrame, setPhoneFrame] = useState(false)
  const [consents, setConsents] = useState({})
  const fmtDate = (d) => {
    if (!d) return ''
    try { return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) } catch { return d }
  }

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [ch, sm, d, lv, dv] = await Promise.all([
        attendanceApi.myChildren(),
        portalApi.getParentSummary(),
        portalApi.listDiary(),
        portalApi.listLeaves().catch(() => []),
        i18nPushApi.listMyDevices().catch(() => []),
      ])
      setChildren(ch || [])
      setSummary(sm)
      setDiary(d || [])
      setLeaves(lv || [])
      setDevices(dv || [])
      if (!leaveForm.studentId && ch?.[0]?.id) setLeaveForm((p) => ({ ...p, studentId: ch[0].id }))
    } catch (err) { fail(err) } finally {
      setLoading(false)
    }
  }, [fail, leaveForm.studentId])

  useEffect(() => { load() }, [activeTab])

  // Prefer authoritative summary DTO (totalDuePaise / children[].duePaise)
  const dueByChild = Object.fromEntries((summary?.children || []).map((c) => [c.studentId || c.id, c]))
  const totalFamilyDuePaise = Number(summary?.totalDuePaise ?? summary?.totalFeePendingPaise ?? 0)
  const visibleChildren = selectedChildId === 'ALL' ? children : children.filter((c) => c.id === selectedChildId)
  const activeDuePaise = selectedChildId === 'ALL'
    ? totalFamilyDuePaise
    : Number(dueByChild[selectedChildId]?.duePaise ?? children.find((c) => c.id === selectedChildId)?.feePendingPaise ?? 0)

  const inner = (
    <div className="space-y-4 text-xs">
      {activeTab === 'home' && (
        <>
          {children.length > 1 && (
            <div className="flex flex-wrap gap-1.5">
              <button onClick={() => setSelectedChildId('ALL')} className={`rounded-full px-3 py-1 font-bold border transition ${selectedChildId === 'ALL' ? 'bg-indigo-700 text-white border-indigo-700' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}>Both Kids ({children.length})</button>
              {children.map((c) => (
                <button key={c.id} onClick={() => setSelectedChildId(c.id)} className={`rounded-full px-3 py-1 font-bold border transition ${selectedChildId === c.id ? 'bg-indigo-700 text-white border-indigo-700' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}>{c.fullName.split(' ')[0]}</button>
              ))}
            </div>
          )}
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-700">{selectedChildId === 'ALL' ? 'Total Family Pending Fees' : 'Selected Child Pending Fees'}</p>
              <p className="text-2xl font-extrabold tabular-nums text-indigo-900">{loading && !summary ? 'Loading…' : fmtINR(activeDuePaise)}</p>
            </div>
            {loading && !summary ? (
              <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold text-slate-500">Fetching ledger…</span>
            ) : activeDuePaise > 0 ? (
              <button
                onClick={async () => {
                  try {
                    setEmiQuote(await enterpriseAiApi.quoteEmi(activeDuePaise, 6, 1200))
                    notify('NBFC EMI quoted (MOCK-010)!')
                  } catch (e) { fail(e) }
                }}
                className="rounded-lg bg-indigo-700 text-white px-3 py-1.5 font-bold inline-flex items-center gap-1 hover:bg-indigo-800"
              >
                <Calculator className="h-3.5 w-3.5" /> View EMI Plan
              </button>
            ) : (
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">All Fees Paid</span>
            )}
          </div>
          {emiQuote && (
            <div className="rounded-xl border bg-white p-3 space-y-1">
              <p><strong>6-Month EMI (MOCK-010):</strong> {fmtINR(emiQuote.monthlyEmiPaise)}/month · Total {fmtINR(emiQuote.totalPayablePaise)} (Interest {fmtINR(emiQuote.totalInterestPaise)})</p>
              {children[0] && (
                <button
                  onClick={async () => {
                    try {
                      await enterpriseAiApi.applyEmi({ studentId: children[0].id, principalPaise: emiQuote.principalPaise, tenureMonths: 6, annualRateBps: 1200, dpdpConsentConfirmed: true })
                      notify('EMI application submitted with DPDP consent!')
                    } catch (e) { fail(e) }
                  }}
                  className="rounded bg-emerald-700 text-white px-3 py-1 font-bold"
                >
                  Apply with DPDP Consent
                </button>
              )}
            </div>
          )}
          <div className="space-y-2.5">
            {visibleChildren.map((c) => {
              const info = dueByChild[c.id] || {}
              const childDue = Number(info.duePaise ?? c.feePendingPaise ?? 0)
              const today = info.todayStatus || c.todayStatus
              return (
                <div key={c.id} className="rounded-xl border border-slate-200 bg-white p-3.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-slate-900 flex items-center gap-2">
                      {c.fullName}
                      {today && (
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${today === 'A' ? 'bg-rose-50 text-rose-700 border-rose-200' : today === 'L' ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}>
                          Today: {today === 'A' ? 'Absent' : today === 'L' ? 'On Leave' : 'Present'}
                        </span>
                      )}
                    </p>
                    <p className="text-[10px] text-slate-500">{c.admissionNo}{info.classLabel ? ` · ${info.classLabel}` : ''}</p>
                  </div>
                  <span className={`font-bold tabular-nums ${childDue > 0 ? 'text-rose-700' : 'text-emerald-700'}`}>{fmtINR(childDue)}</span>
                </div>
              )
            })}
          </div>
        </>
      )}

      {activeTab === 'diary' && (
        <>
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
            <h2 className="font-bold flex items-center gap-1.5"><BookOpen className="h-4 w-4 text-indigo-700" /> Diary &amp; Circulars ({diary.length})</h2>
            {diary.length === 0 ? (
              <p className="text-slate-400">No homework or school circulars posted for your children yet.</p>
            ) : (
              <div className="divide-y">{diary.map((d) => (
                <div key={d.id} className="py-2 space-y-1">
                  <div className="flex justify-between gap-2">
                    <p className="font-bold text-slate-900">{d.title}</p>
                    <span className="text-[10px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-full px-2 py-0.5 shrink-0">{d.createdAt ? fmtDate(d.createdAt) : (d.subject || d.audience)}</span>
                  </div>
                  <p className="text-slate-600">{d.bodyMarkdown || d.body}</p>
                  {children[0] && <button onClick={async () => { try { await portalApi.ackDiary(d.id, children[0].id); notify('Acknowledged!') } catch (e) { fail(e) } }} className="rounded border border-emerald-200 bg-emerald-50 text-emerald-800 px-2.5 py-0.5 text-[10px] font-bold inline-flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> Acknowledge</button>}
                </div>
              ))}</div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5">
            <h2 className="font-bold">Apply Student Leave</h2>
            <select value={leaveForm.studentId} onChange={(e) => setLeaveForm({ ...leaveForm, studentId: e.target.value })} className="w-full rounded border border-slate-300 px-2 py-1.5">
              {children.map((c) => <option key={c.id} value={c.id}>{c.fullName}</option>)}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1"><span className="text-[10px] font-semibold text-slate-500">From Date</span><input type="date" value={leaveForm.fromDate} onChange={(e) => setLeaveForm({ ...leaveForm, fromDate: e.target.value })} className="w-full rounded border border-slate-300 px-2 py-1" /></label>
              <label className="space-y-1"><span className="text-[10px] font-semibold text-slate-500">To Date</span><input type="date" value={leaveForm.toDate} onChange={(e) => setLeaveForm({ ...leaveForm, toDate: e.target.value })} className="w-full rounded border border-slate-300 px-2 py-1" /></label>
            </div>
            <input value={leaveForm.reason} onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })} placeholder="Reason for leave..." className="w-full rounded border border-slate-300 px-2.5 py-1.5" />
            <button onClick={async () => { try { await portalApi.submitLeave({ ...leaveForm, attachmentsJson: '[]' }); notify('Leave submitted!'); setLeaveForm({ ...leaveForm, reason: '' }); load() } catch (e) { fail(e) } }} className="w-full rounded-lg bg-indigo-700 text-white py-1.5 font-bold">Submit Leave Request</button>
            <div className="pt-2 border-t">
              <p className="font-semibold text-slate-700 mb-1">Submitted Leaves ({leaves.length})</p>
              {leaves.length === 0 ? <p className="text-slate-400">No leave requests submitted yet.</p> : (
                <div className="divide-y">{leaves.map((lv) => <div key={lv.id} className="py-1 flex justify-between"><span>{lv.studentName} · {fmtDate(lv.fromDate)} → {fmtDate(lv.toDate)}</span><strong>{lv.status}</strong></div>)}</div>
              )}
            </div>
          </div>
        </>
      )}

      {activeTab === 'reports' && (
        <>
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
            <h2 className="font-bold flex items-center gap-1.5"><FileText className="h-4 w-4 text-indigo-700" /> Published Marksheets &amp; HPC</h2>
            <p className="text-slate-500 text-[11px]">Check published term marksheets for your linked children.</p>
            {children.map((c) => (
              <div key={c.id} className="flex items-center justify-between border-b py-1.5">
                <span className="font-semibold">{c.fullName}</span>
                <button
                  onClick={async () => {
                    try {
                      const ms = await academicsApi.getParentChildMarksheet(c.id, '')
                      setMarksheet({ name: c.fullName, data: ms })
                    } catch (e) { fail(e) }
                  }}
                  className="rounded border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-800 hover:bg-indigo-100"
                >
                  Check Latest
                </button>
              </div>
            ))}
            {marksheet && (
              <div className="rounded-lg bg-slate-50 border p-2.5 text-[11px]">
                <strong>{marksheet.name}:</strong> {marksheet.data?.subjects?.length ? `${marksheet.data.subjects.length} subjects loaded.` : 'No published marksheet yet.'}
              </div>
            )}
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="font-bold flex items-center gap-1.5"><Bus className="h-4 w-4 text-indigo-700" /> Bus GPS &amp; Route Status</h2>
              <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">GPS Provider: Sandbox</span>
            </div>
            <p className="text-slate-600 text-[11px]">Live vehicle telemetry connects to your school&apos;s AIS-140 GPS vendor at cutover. Arrival alerts are delivered via Push &amp; WhatsApp once route telemetry is activated.</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
            <h2 className="font-bold flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-indigo-700" /> DPDP Consent Toggles &amp; AI Opt-Out</h2>
            {children.map((c) => (
              <div key={c.id} className="border-b py-2 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{c.fullName}</span>
                  <button onClick={async () => { try { await enterpriseAiApi.setAiRiskOptOut(c.id, true, 'Parent requested DPDP opt-out'); notify(`AI scoring opted out for ${c.fullName}`) } catch (e) { fail(e) } }} className="rounded border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-900">AI Opt Out</button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {['SMS_ALERTS', 'WHATSAPP_ALERTS', 'TRANSPORT_GPS'].map((purpose) => {
                    const key = `${c.id}:${purpose}`
                    const on = consents[key] !== false
                    return (
                      <button
                        key={purpose}
                        type="button"
                        onClick={async () => {
                          const next = !on
                          try {
                            await portalApi.setConsent(c.id, purpose, next)
                            setConsents((p) => ({ ...p, [key]: next }))
                            notify(`${purpose} ${next ? 'granted' : 'revoked'} for ${c.fullName.split(' ')[0]}`)
                          } catch (e) { fail(e) }
                        }}
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${on ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-slate-100 text-slate-500 border-slate-200'}`}
                      >
                        {purpose.replace('_', ' ')}: {on ? 'ON' : 'OFF'}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
            <h2 className="font-bold flex items-center gap-1.5"><Bell className="h-4 w-4 text-indigo-700" /> Push Alerts ({devices.length} {devices.length === 1 ? 'device' : 'devices'} · MOCK-009)</h2>
            <button onClick={async () => { try { await i18nPushApi.registerDevice({ platform: 'WEB_PUSH', rawToken: `web_token_${Date.now()}`, deviceLabel: 'Browser PWA' }); notify('Device registered for push alerts!'); load() } catch (e) { fail(e) } }} className="rounded-lg bg-slate-900 text-white px-3 py-1.5 font-bold">Enable Push on This Device</button>
            <div className="divide-y">{devices.map((dv) => <div key={dv.id} className="py-1 flex justify-between"><span>{dv.deviceLabel} ({dv.platform})</span><span className="font-mono text-[10px] text-slate-500">{dv.maskedToken}</span></div>)}</div>
          </div>
        </>
      )}
    </div>
  )

  return (
    <div className={`${phoneFrame ? 'max-w-[400px] border-4 border-slate-800 rounded-3xl p-4 bg-slate-50 shadow-2xl' : 'max-w-2xl'} mx-auto space-y-4 transition-all`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            {activeTab === 'home' ? <Home className="h-5 w-5 text-indigo-700" /> : activeTab === 'diary' ? <BookOpen className="h-5 w-5 text-indigo-700" /> : <Bus className="h-5 w-5 text-indigo-700" />}
            {{ home: 'Parent Home & Fees', diary: 'Diary & Leave Requests', reports: 'Marks & Bus GPS' }[activeTab]}
          </h1>
          <p className="text-xs text-slate-500">Live PostgreSQL 16 · Strictly linked children only</p>
        </div>
        <button type="button" onClick={() => setPhoneFrame((v) => !v)} className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[10px] font-bold text-slate-600 hover:bg-slate-50 shrink-0">
          {phoneFrame ? 'Wide View' : 'Phone Preview'}
        </button>
      </div>
      {inner}
    </div>
  )
}
