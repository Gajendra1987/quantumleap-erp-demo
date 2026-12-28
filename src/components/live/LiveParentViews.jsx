import React, { useState, useEffect, useCallback } from 'react'
import { Home, BookOpen, Bus, CheckCircle2, Bell, ShieldCheck, Calculator } from 'lucide-react'
import { attendanceApi } from '../../api/client'
import { portalApi } from '../../api/portalApi'
import { i18nPushApi } from '../../api/i18nPushApi'
import { enterpriseAiApi } from '../../api/enterpriseAiApi'

const fmtINR = (paise) => `₹${(Number(paise || 0) / 100).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`

export default function LiveParentViews({ activeTab = 'home', notify, fail }) {
  const [children, setChildren] = useState([])
  const [summary, setSummary] = useState(null)
  const [diary, setDiary] = useState([])
  const [leaves, setLeaves] = useState([])
  const [leaveForm, setLeaveForm] = useState({ studentId: '', fromDate: new Date().toISOString().slice(0, 10), toDate: new Date().toISOString().slice(0, 10), reason: '' })
  const [emiQuote, setEmiQuote] = useState(null)
  const [devices, setDevices] = useState([])

  const load = useCallback(async () => {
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
    } catch (err) { fail(err) }
  }, [fail, leaveForm.studentId])

  useEffect(() => { load() }, [activeTab])

  const inner = (
    <div className="space-y-4 text-xs">
      {activeTab === 'home' && (
        <>
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-700">Total Family Pending Fees</p>
              <p className="text-2xl font-extrabold tabular-nums text-indigo-900">{fmtINR(summary?.totalFeePendingPaise || 0)}</p>
            </div>
            <button onClick={async () => { try { setEmiQuote(await enterpriseAiApi.quoteEmi(Math.max(100000, Number(summary?.totalFeePendingPaise || 2500000)), 6, 1200)); notify('NBFC EMI quoted (MOCK-010)!') } catch (e) { fail(e) } }} className="rounded-lg bg-indigo-700 text-white px-3 py-1.5 font-bold inline-flex items-center gap-1"><Calculator className="h-3.5 w-3.5" /> View EMI Plan</button>
          </div>
          {emiQuote && (
            <div className="rounded-xl border bg-white p-3 space-y-1">
              <p><strong>6-Month EMI (MOCK-010):</strong> {fmtINR(emiQuote.monthlyEmiPaise)}/month · Total {fmtINR(emiQuote.totalPayablePaise)}</p>
              {children[0] && <button onClick={async () => { try { await enterpriseAiApi.applyEmi({ studentId: children[0].id, principalPaise: emiQuote.principalPaise, tenureMonths: 6, annualRateBps: 1200, dpdpConsentConfirmed: true }); notify('EMI application submitted with DPDP consent!') } catch (e) { fail(e) } }} className="rounded bg-emerald-700 text-white px-3 py-1 font-bold">Apply with DPDP Consent</button>}
            </div>
          )}
          <div className="space-y-2.5">
            {children.map((c) => (
              <div key={c.id} className="rounded-xl border border-slate-200 bg-white p-3.5 flex items-center justify-between">
                <div><p className="font-bold text-slate-900">{c.fullName}</p><p className="text-[10px] text-slate-500">{c.admissionNo}</p></div>
                <span className="font-bold text-indigo-800 tabular-nums">{fmtINR(c.feePendingPaise)}</span>
              </div>
            ))}
          </div>
        </>
      )}

      {activeTab === 'diary' && (
        <>
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
            <h2 className="font-bold flex items-center gap-1.5"><BookOpen className="h-4 w-4 text-indigo-700" /> Diary &amp; Circulars ({diary.length})</h2>
            <div className="divide-y">{diary.map((d) => (
              <div key={d.id} className="py-2 space-y-1">
                <p className="font-bold text-slate-900">{d.title}</p>
                <p className="text-slate-600">{d.body}</p>
                {children[0] && <button onClick={async () => { try { await portalApi.ackDiary(d.id, children[0].id); notify('Acknowledged!') } catch (e) { fail(e) } }} className="rounded border border-emerald-200 bg-emerald-50 text-emerald-800 px-2.5 py-0.5 text-[10px] font-bold inline-flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> Acknowledge</button>}
              </div>
            ))}</div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
            <h2 className="font-bold">Apply Student Leave</h2>
            <select value={leaveForm.studentId} onChange={(e) => setLeaveForm({ ...leaveForm, studentId: e.target.value })} className="w-full rounded border px-2 py-1.5">
              {children.map((c) => <option key={c.id} value={c.id}>{c.fullName}</option>)}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input type="date" value={leaveForm.fromDate} onChange={(e) => setLeaveForm({ ...leaveForm, fromDate: e.target.value })} className="rounded border px-2 py-1" />
              <input type="date" value={leaveForm.toDate} onChange={(e) => setLeaveForm({ ...leaveForm, toDate: e.target.value })} className="rounded border px-2 py-1" />
            </div>
            <input value={leaveForm.reason} onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })} placeholder="Reason..." className="w-full rounded border px-2.5 py-1.5" />
            <button onClick={async () => { try { await portalApi.submitLeave({ ...leaveForm, attachmentsJson: '[]' }); notify('Leave submitted!'); setLeaveForm({ ...leaveForm, reason: '' }); load() } catch (e) { fail(e) } }} className="w-full rounded-lg bg-indigo-700 text-white py-1.5 font-bold">Submit Leave Request</button>
            <div className="divide-y pt-1">{leaves.map((lv) => <div key={lv.id} className="py-1 flex justify-between"><span>{lv.studentName} · {lv.fromDate}</span><strong>{lv.status}</strong></div>)}</div>
          </div>
        </>
      )}

      {activeTab === 'reports' && (
        <>
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
            <h2 className="font-bold flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-indigo-700" /> AI Profiling Opt-Out (DPDP Act)</h2>
            {children.map((c) => (
              <div key={c.id} className="flex items-center justify-between border-b py-1.5">
                <span className="font-semibold">{c.fullName}</span>
                <button onClick={async () => { try { await enterpriseAiApi.setAiRiskOptOut(c.id, true, 'Parent requested DPDP opt-out'); notify(`AI scoring opted out for ${c.fullName}`) } catch (e) { fail(e) } }} className="rounded border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-900">Opt Out</button>
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
            <h2 className="font-bold flex items-center gap-1.5"><Bell className="h-4 w-4 text-indigo-700" /> Push Alerts ({devices.length} devices · MOCK-009)</h2>
            <button onClick={async () => { try { await i18nPushApi.registerDevice({ platform: 'WEB_PUSH', rawToken: `web_token_${Date.now()}`, deviceLabel: 'Browser PWA' }); notify('Device registered for push alerts!'); load() } catch (e) { fail(e) } }} className="rounded-lg bg-slate-900 text-white px-3 py-1.5 font-bold">Enable Push on This Device</button>
            <div className="divide-y">{devices.map((dv) => <div key={dv.id} className="py-1 flex justify-between"><span>{dv.deviceLabel} ({dv.platform})</span><span className="font-mono text-[10px] text-slate-500">{dv.maskedToken}</span></div>)}</div>
          </div>
        </>
      )}
    </div>
  )

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
          {activeTab === 'home' ? <Home className="h-5 w-5 text-indigo-700" /> : activeTab === 'diary' ? <BookOpen className="h-5 w-5 text-indigo-700" /> : <Bus className="h-5 w-5 text-indigo-700" />}
          {{ home: 'Parent Home & Fees', diary: 'Diary & Leave Requests', reports: 'Privacy, Alerts & Bus GPS' }[activeTab]}
        </h1>
        <p className="text-xs text-slate-500">Live PostgreSQL 16 · Strictly linked children only</p>
      </div>
      {inner}
    </div>
  )
}
