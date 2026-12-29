import React, { useState, useEffect, useCallback } from 'react'
import {
  Home, BookOpen, Bus, CheckCircle2, Bell, ShieldCheck, Calculator,
  FileText, Receipt, CreditCard, CalendarDays, Users, Printer, Landmark
} from 'lucide-react'
import { attendanceApi, apiDownloadFile } from '../../api/client'
import { portalApi } from '../../api/portalApi'
import { i18nPushApi } from '../../api/i18nPushApi'
import { enterpriseAiApi } from '../../api/enterpriseAiApi'
import { sprint9Api } from '../../api/sprint9Api'
import { feesApi } from '../../api/feesApi'
import { fmtINR, maskPhone } from '../../utils/formatters'
import { t } from '../../i18n/translations'
import DirectMessagesPanel from './DirectMessagesPanel'

export default function LiveParentViews({ activeTab = 'home', lang = 'en', notify, fail }) {
  const [children, setChildren] = useState([])
  const [summary, setSummary] = useState(null)
  const [receipts, setReceipts] = useState([])
  const [payInfo, setPayInfo] = useState(null)
  const [schoolLife, setSchoolLife] = useState({ calendarEvents: [], ptmSlots: [], busRoutes: [], examTerms: [] })
  const [loading, setLoading] = useState(true)
  const [selectedChildId, setSelectedChildId] = useState('ALL')
  const [diary, setDiary] = useState([])
  const [leaves, setLeaves] = useState([])
  const [leaveForm, setLeaveForm] = useState({ studentId: '', fromDate: new Date().toISOString().slice(0, 10), toDate: new Date().toISOString().slice(0, 10), reason: '' })
  const [emiQuote, setEmiQuote] = useState(null)
  const [devices, setDevices] = useState([])
  const [marksheet, setMarksheet] = useState(null)
  const [selectedTermId, setSelectedTermId] = useState('')
  const [consents, setConsents] = useState({})
  const [payModal, setPayModal] = useState(false)
  const [payChildId, setPayChildId] = useState('')
  const [payMode, setPayMode] = useState('UPI')
  const [payBusy, setPayBusy] = useState(false)
  const [diaryFilter, setDiaryFilter] = useState('ALL')

  const fmtDate = (d) => {
    if (!d) return ''
    try { return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) } catch { return d }
  }

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [ch, sm, rc, d, lv, dv, pi, sl] = await Promise.all([
        attendanceApi.myChildren(),
        portalApi.getParentSummary(),
        portalApi.getParentReceipts().catch(() => []),
        portalApi.listDiary(),
        portalApi.listLeaves().catch(() => []),
        i18nPushApi.listMyDevices().catch(() => []),
        portalApi.getPaymentInfo().catch(() => null),
        portalApi.getSchoolLife().catch(() => ({ calendarEvents: [], ptmSlots: [], busRoutes: [], examTerms: [] })),
      ])
      setChildren(ch || [])
      setSummary(sm)
      setReceipts(rc || [])
      setDiary(d || [])
      setLeaves(lv || [])
      setDevices(dv || [])
      setPayInfo(pi)
      setSchoolLife(sl || { calendarEvents: [], ptmSlots: [], busRoutes: [], examTerms: [] })
      if (!selectedTermId && sl?.examTerms?.[0]?.id) setSelectedTermId(sl.examTerms[0].id)
      if (!leaveForm.studentId && ch?.[0]?.id) setLeaveForm((p) => ({ ...p, studentId: ch[0].id }))
      if (!payChildId && ch?.[0]?.id) setPayChildId(ch[0].id)
    } catch (err) { fail(err) } finally {
      setLoading(false)
    }
  }, [fail, leaveForm.studentId, payChildId, selectedTermId])

  useEffect(() => { load() }, [activeTab])

  const dueByChild = Object.fromEntries((summary?.children || []).map((c) => [c.studentId || c.id, c]))
  const totalFamilyDuePaise = Number(summary?.totalDuePaise ?? summary?.totalFeePendingPaise ?? 0)
  const visibleChildren = selectedChildId === 'ALL' ? children : children.filter((c) => c.id === selectedChildId)
  const activeDuePaise = selectedChildId === 'ALL'
    ? totalFamilyDuePaise
    : Number(dueByChild[selectedChildId]?.duePaise ?? children.find((c) => c.id === selectedChildId)?.feePendingPaise ?? 0)
  const visibleDiary = diaryFilter === 'ALL'
    ? diary
    : diary.filter((d) => `${d.title || ''} ${d.body || d.bodyMarkdown || ''} ${d.audience || ''}`.toLowerCase().includes(diaryFilter.toLowerCase()))

  const handleTestCheckout = async () => {
    const child = children.find((c) => c.id === payChildId) || children[0]
    if (!child) return
    const duePaise = Number(dueByChild[child.id]?.duePaise ?? child.feePendingPaise ?? 0)
    if (duePaise <= 0) return fail(new Error(`${child.fullName} has ₹0 pending fees.`))
    setPayBusy(true)
    try {
      const r = await portalApi.testCheckout({ studentId: child.id, amountPaise: duePaise, paymentMode: payMode })
      notify(`Payment successful! Receipt ${r.receiptNo} (${fmtINR(r.amountPaise)}) issued.`)
      setPayModal(false)
      load()
    } catch (err) { fail(err) } finally {
      setPayBusy(false)
    }
  }

  const inner = (
    <div className="space-y-4 text-xs">
      {activeTab === 'home' && (
        <>
          {children.length > 1 && (
            <div className="flex flex-wrap gap-1.5">
              <button onClick={() => setSelectedChildId('ALL')} className={`rounded-full px-3 py-1 font-bold border transition ${selectedChildId === 'ALL' ? 'bg-indigo-700 text-white border-indigo-700' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}>{t(lang, 'parent_bothKids')} ({children.length})</button>
              {children.map((c) => (
                <button key={c.id} onClick={() => setSelectedChildId(c.id)} className={`rounded-full px-3 py-1 font-bold border transition ${selectedChildId === c.id ? 'bg-indigo-700 text-white border-indigo-700' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}>{c.fullName.split(' ')[0]}</button>
              ))}
            </div>
          )}
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-700">{selectedChildId === 'ALL' ? t(lang, 'parent_totalPending') : t(lang, 'parent_selectedPending')}</p>
              <p className="text-2xl font-extrabold tabular-nums text-indigo-900">{loading && !summary ? 'Loading…' : fmtINR(activeDuePaise)}</p>
            </div>
            {loading && !summary ? (
              <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold text-slate-500">Fetching balance…</span>
            ) : activeDuePaise > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() => {
                    const firstDue = children.find((c) => Number(dueByChild[c.id]?.duePaise ?? 0) > 0) || children[0]
                    setPayChildId(selectedChildId !== 'ALL' ? selectedChildId : (firstDue?.id || ''))
                    setPayModal(true)
                  }}
                  className="rounded-lg bg-emerald-700 text-white px-3 py-1.5 font-bold inline-flex items-center gap-1 hover:bg-emerald-800"
                >
                  <CreditCard className="h-3.5 w-3.5" /> {t(lang, 'parent_payNow')}
                </button>
                <button
                  onClick={async () => {
                    try {
                      setEmiQuote(await enterpriseAiApi.quoteEmi(activeDuePaise, 6, 1200))
                      notify('Monthly EMI option calculated.')
                    } catch (e) { fail(e) }
                  }}
                  className="rounded-lg bg-indigo-700 text-white px-3 py-1.5 font-bold inline-flex items-center gap-1 hover:bg-indigo-800"
                >
                  <Calculator className="h-3.5 w-3.5" /> {t(lang, 'parent_viewEmi')}
                </button>
              </div>
            ) : (
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">{t(lang, 'parent_allPaid')}</span>
            )}
          </div>

          {emiQuote && (
            <div className="rounded-xl border-2 border-indigo-300 bg-indigo-50/60 p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-bold text-indigo-900">Easy Monthly EMI Estimate ({emiQuote.tenureMonths || 6} Months)</p>
                <div className="flex gap-1">
                  {[3, 6, 9, 12].map((m) => (
                    <button key={m} type="button" onClick={async () => { try { setEmiQuote(await enterpriseAiApi.quoteEmi(activeDuePaise, m, 1200)) } catch (e) { fail(e) } }} className={`rounded px-2 py-0.5 text-[10px] font-bold border ${Number(emiQuote.tenureMonths || 6) === m ? 'bg-indigo-700 text-white border-indigo-700' : 'bg-white text-slate-600'}`}>{m}m</button>
                  ))}
                </div>
              </div>
              <p className="text-sm font-extrabold text-indigo-900 tabular-nums">{fmtINR(emiQuote.monthlyEmiPaise)}<span className="text-xs font-normal text-slate-600">/month · Total {fmtINR(emiQuote.totalPayablePaise)} (Interest {fmtINR(emiQuote.totalInterestPaise)})</span></p>
              {children[0] && (
                <button
                  onClick={async () => {
                    try {
                      await enterpriseAiApi.applyEmi({ studentId: children[0].id, principalPaise: emiQuote.principalPaise, tenureMonths: emiQuote.tenureMonths || 6, annualRateBps: 1200, dpdpConsentConfirmed: true })
                      notify('EMI application submitted with your consent!')
                    } catch (e) { fail(e) }
                  }}
                  className="rounded-lg bg-emerald-700 text-white px-3 py-1.5 font-bold"
                >
                  Apply with Consent
                </button>
              )}
            </div>
          )}

          <div className="space-y-2.5">
            {visibleChildren.map((c) => {
              const info = dueByChild[c.id] || {}
              const childDue = Number(info.duePaise ?? c.feePendingPaise ?? 0)
              const today = info.todayStatus || c.todayStatus
              const att30 = info.attendance30dPct
              return (
                <div key={c.id} className="rounded-xl border border-slate-200 bg-white p-3.5 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-slate-900 flex flex-wrap items-center gap-2">
                      {c.fullName}
                      {today && (
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${today === 'A' ? 'bg-rose-50 text-rose-700 border-rose-200' : today === 'L' ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}>
                          {t(lang, 'parent_today')}: {today === 'A' ? t(lang, 'parent_absent') : today === 'L' ? t(lang, 'parent_onLeave') : t(lang, 'parent_present')}
                        </span>
                      )}
                      {att30 != null && (
                        <span className="rounded-full bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[10px] font-bold text-indigo-800">
                          {t(lang, 'parent_30day')}: {att30}%
                        </span>
                      )}
                    </p>
                    <p className="text-[10px] text-slate-500">{c.admissionNo}{(info.sectionLabel || info.classLabel) ? ` · ${info.sectionLabel || info.classLabel}` : ''}</p>
                  </div>
                  <span className={`font-bold tabular-nums ${childDue > 0 ? 'text-rose-700' : 'text-emerald-700'}`}>{fmtINR(childDue)}</span>
                </div>
              )
            })}
          </div>

          {payInfo && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1 text-[11px]">
              <p className="font-bold text-slate-800 flex items-center gap-1.5"><Landmark className="h-3.5 w-3.5 text-indigo-700" /> {t(lang, 'parent_bankDetails')}</p>
              <p className="text-slate-600">{payInfo.bankName} · A/C <strong className="font-mono">{payInfo.accountNo}</strong> · IFSC <strong className="font-mono">{payInfo.ifsc}</strong> · UPI <strong className="font-mono">{payInfo.upiId}</strong></p>
            </div>
          )}

          <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
            <h2 className="font-bold flex items-center gap-1.5"><Receipt className="h-4 w-4 text-indigo-700" /> {t(lang, 'parent_paymentHistory')} ({receipts.length})</h2>
            {receipts.length === 0 ? (
              <p className="text-slate-400">{t(lang, 'parent_noReceipts')}</p>
            ) : (
              <div className="divide-y">
                {receipts.filter((r) => selectedChildId === 'ALL' || r.studentId === selectedChildId).map((r) => (
                  <div key={r.id || r.receiptNo} className="py-2 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <strong>{r.receiptNo}</strong> · {r.studentName}
                      <p className="text-[10px] text-slate-500">{fmtDate(r.receiptDate)} · {r.paymentMode} · {r.status}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold tabular-nums text-emerald-700">{fmtINR(r.amountPaise)}</span>
                      <button
                        type="button"
                        onClick={() => apiDownloadFile(feesApi.getPrintableReceiptPath(r.receiptNo, 'a4'), `${r.receiptNo}.html`).then(() => notify(`Downloaded receipt ${r.receiptNo}`)).catch(fail)}
                        className="rounded border px-2 py-0.5 text-[10px] font-semibold hover:bg-slate-50"
                      >
                        Receipt ↓
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {activeTab === 'diary' && (
        <>
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold flex items-center gap-1.5"><BookOpen className="h-4 w-4 text-indigo-700" /> {t(lang, 'parent_diaryTitle')} ({visibleDiary.length})</h2>
              <div className="flex gap-1">
                {[['ALL', 'All'], ...children.map((c) => [c.sectionLabel || c.fullName.split(' ')[0], c.fullName.split(' ')[0]])].map(([val, lbl]) => (
                  <button key={val} type="button" onClick={() => setDiaryFilter(val)} className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${diaryFilter === val ? 'bg-indigo-700 text-white border-indigo-700' : 'bg-white text-slate-600 border-slate-200'}`}>{lbl}</button>
                ))}
              </div>
            </div>
            {visibleDiary.length === 0 ? (
              <p className="text-slate-400">No homework or circulars match this filter yet.</p>
            ) : (
              <div className="divide-y">{visibleDiary.map((d) => (
                <div key={d.id} className="py-2 space-y-1">
                  <div className="flex flex-wrap justify-between gap-2">
                    <p className="font-bold text-slate-900">{d.title}</p>
                    <span className="text-[10px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-full px-2 py-0.5 shrink-0">{d.createdAt ? fmtDate(d.createdAt) : (d.subject || d.audience || 'Notice')}</span>
                  </div>
                  <p className="text-slate-600">{d.bodyMarkdown || d.body}</p>
                  {children[0] && <button onClick={async () => { try { await portalApi.ackDiary(d.id, children[0].id); notify('Acknowledged!') } catch (e) { fail(e) } }} className="rounded border border-emerald-200 bg-emerald-50 text-emerald-800 px-2.5 py-0.5 text-[10px] font-bold inline-flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> {t(lang, 'parent_acknowledge')}</button>}
                </div>
              ))}</div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5">
            <h2 className="font-bold">{t(lang, 'parent_applyLeave')}</h2>
            <select value={leaveForm.studentId} onChange={(e) => setLeaveForm({ ...leaveForm, studentId: e.target.value })} className="w-full rounded border border-slate-300 px-2 py-1.5">
              {children.map((c) => <option key={c.id} value={c.id}>{c.fullName}</option>)}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1"><span className="text-[10px] font-semibold text-slate-500">{t(lang, 'fromDate')}</span><input type="date" value={leaveForm.fromDate} onChange={(e) => setLeaveForm({ ...leaveForm, fromDate: e.target.value })} className="w-full rounded border border-slate-300 px-2 py-1" /></label>
              <label className="space-y-1"><span className="text-[10px] font-semibold text-slate-500">{t(lang, 'toDate')}</span><input type="date" value={leaveForm.toDate} onChange={(e) => setLeaveForm({ ...leaveForm, toDate: e.target.value })} className="w-full rounded border border-slate-300 px-2 py-1" /></label>
            </div>
            <input value={leaveForm.reason} onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })} placeholder="Reason for leave..." className="w-full rounded border border-slate-300 px-2.5 py-1.5" />
            <button onClick={async () => { try { await portalApi.submitLeave({ ...leaveForm, attachmentsJson: '[]' }); notify('Leave submitted!'); setLeaveForm({ ...leaveForm, reason: '' }); load() } catch (e) { fail(e) } }} className="w-full rounded-lg bg-indigo-700 text-white py-1.5 font-bold">{t(lang, 'parent_submitLeave')}</button>
            <div className="pt-2 border-t">
              <p className="font-semibold text-slate-700 mb-1">{t(lang, 'parent_submittedLeaves')} ({leaves.length})</p>
              {leaves.length === 0 ? <p className="text-slate-400">No leave requests submitted yet.</p> : (
                <div className="divide-y">{leaves.map((lv) => <div key={lv.id} className="py-1 flex justify-between"><span>{lv.studentName} · {fmtDate(lv.fromDate)} → {fmtDate(lv.toDate)}</span><strong>{lv.status}</strong></div>)}</div>
              )}
            </div>
          </div>

          <DirectMessagesPanel isParent={true} lang={lang} notify={notify} fail={fail} />
        </>
      )}

      {activeTab === 'reports' && (
        <>
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold flex items-center gap-1.5"><FileText className="h-4 w-4 text-indigo-700" /> {t(lang, 'parent_reportCards')}</h2>
              {schoolLife.examTerms?.length > 0 && (
                <select aria-label="Select exam term" value={selectedTermId} onChange={(e) => setSelectedTermId(e.target.value)} className="rounded border bg-white px-2 py-1 text-[11px] font-semibold">
                  {schoolLife.examTerms.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.board})</option>)}
                </select>
              )}
            </div>
            {children.map((c) => (
              <div key={c.id} className="flex items-center justify-between border-b py-1.5">
                <span className="font-semibold">{c.fullName}</span>
                <button
                  onClick={async () => {
                    try {
                      const det = await portalApi.getMarksheetDetail(c.id, selectedTermId)
                      setMarksheet({ name: c.fullName, termName: det.termName, board: det.board, data: det.marksheet })
                    } catch (e) {
                      setMarksheet({ name: c.fullName, emptyMsg: e?.message || 'No published report card is available yet.' })
                    }
                  }}
                  className="rounded border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-800 hover:bg-indigo-100"
                >
                  {t(lang, 'parent_checkReport')}
                </button>
              </div>
            ))}
            {marksheet && (
              <div className="rounded-lg bg-slate-50 border p-3 text-[11px] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span><strong>{marksheet.name}</strong>{marksheet.termName ? ` · ${marksheet.termName} (${marksheet.board})` : ''}</span>
                  {!marksheet.emptyMsg && (
                    <button type="button" onClick={() => window.print()} className="rounded border bg-white px-2 py-0.5 text-[10px] font-bold inline-flex items-center gap-1 hover:bg-slate-100"><Printer className="h-3 w-3" /> Print / PDF</button>
                  )}
                </div>
                {marksheet.emptyMsg ? (
                  <span className="text-slate-600">{marksheet.emptyMsg}</span>
                ) : marksheet.data?.subjects?.length ? (
                  <>
                    <p>Score: <strong>{marksheet.data.totalObtained}/{marksheet.data.totalMax} ({marksheet.data.percentage}%) · Grade {marksheet.data.grade}</strong></p>
                    <div className="grid grid-cols-2 gap-1 pt-1">
                      {marksheet.data.subjects.map((sub, idx) => (
                        <div key={idx} className="rounded bg-white border px-2 py-1 flex justify-between">
                          <span>{sub.subjectName || sub.name}</span>
                          <strong>{sub.score ?? '—'}/{sub.maxMarks ?? 100}</strong>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <span className="text-slate-600">No published marksheet yet for this term.</span>
                )}
              </div>
            )}
          </div>

          {/* Academic & Exam Calendar (QLV2-153) */}
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
            <h2 className="font-bold flex items-center gap-1.5"><CalendarDays className="h-4 w-4 text-indigo-700" /> {t(lang, 'parent_calendar')} ({schoolLife.calendarEvents?.length || 0})</h2>
            {(schoolLife.calendarEvents || []).length === 0 ? (
              <p className="text-slate-400">No upcoming events published yet.</p>
            ) : (
              <div className="divide-y">{schoolLife.calendarEvents.map((ev) => (
                <div key={ev.id} className="py-1.5 flex justify-between gap-2">
                  <span><strong>{ev.title}</strong> <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold text-slate-600">{ev.eventType}</span></span>
                  <span className="text-slate-500 shrink-0">{fmtDate(ev.eventDate)}</span>
                </div>
              ))}</div>
            )}
          </div>

          {/* 1-Click PTM Slot Booking (QLV2-153) */}
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
            <h2 className="font-bold flex items-center gap-1.5"><Users className="h-4 w-4 text-indigo-700" /> {t(lang, 'parent_ptm')}</h2>
            {(schoolLife.ptmSlots || []).length === 0 ? (
              <p className="text-slate-400">No PTM slots open right now.</p>
            ) : (
              <div className="divide-y">{schoolLife.ptmSlots.map((p) => (
                <div key={p.id} className="py-1.5 flex flex-wrap items-center justify-between gap-2">
                  <span><strong>{p.teacherName}</strong> · {fmtDate(p.slotDate)} ({p.startTime}–{p.endTime})</span>
                  {p.status === 'AVAILABLE' && children[0] ? (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await sprint9Api.bookPtmSlot(p.id, children[0].id, 'Booked via Parent Portal')
                          notify(`PTM slot booked with ${p.teacherName}!`)
                          load()
                        } catch (e) { fail(e) }
                      }}
                      className="rounded bg-indigo-700 text-white px-2.5 py-0.5 text-[10px] font-bold"
                    >
                      {t(lang, 'parent_bookSlot')}
                    </button>
                  ) : (
                    <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700">{p.status}</span>
                  )}
                </div>
              ))}</div>
            )}
          </div>

          {/* School Bus Routes & Driver Contact (QLV2-153) */}
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="font-bold flex items-center gap-1.5"><Bus className="h-4 w-4 text-indigo-700" /> {t(lang, 'parent_bus')}</h2>
              <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">{t(lang, 'parent_gpsSoon')}</span>
            </div>
            {(schoolLife.busRoutes || []).length === 0 ? (
              <p className="text-slate-600 text-[11px]">Route details appear here once transport is enabled for your campus.</p>
            ) : (
              <div className="divide-y">{schoolLife.busRoutes.map((br) => (
                <div key={br.id} className="py-1.5 flex flex-wrap justify-between gap-2">
                  <span><strong>{br.routeCode}</strong> · {br.vehiclePlate} · Driver: {br.driverName}</span>
                  <span className="font-mono text-[10px] text-slate-600">{maskPhone(br.driverPhone)}</span>
                </div>
              ))}</div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
            <h2 className="font-bold flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-indigo-700" /> {t(lang, 'parent_privacy')}</h2>
            {children.map((c) => (
              <div key={c.id} className="border-b py-2 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{c.fullName}</span>
                  <button onClick={async () => { try { await enterpriseAiApi.setAiRiskOptOut(c.id, true, 'Parent opted out of automated insights'); notify(`Automated insight scoring paused for ${c.fullName}`) } catch (e) { fail(e) } }} className="rounded border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-900">Pause Smart Alerts</button>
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
                            notify(`${purpose.replace('_', ' ')} ${next ? 'enabled' : 'paused'} for ${c.fullName.split(' ')[0]}`)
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
            <h2 className="font-bold flex items-center gap-1.5"><Bell className="h-4 w-4 text-indigo-700" /> {t(lang, 'parent_deviceAlerts')} ({devices.length})</h2>
            <button onClick={async () => { try { await i18nPushApi.registerDevice({ platform: 'WEB_PUSH', rawToken: `web_token_${Date.now()}`, deviceLabel: 'Browser App' }); notify('Notifications enabled on this device.'); load() } catch (e) { fail(e) } }} className="rounded-lg bg-slate-900 text-white px-3 py-1.5 font-bold">{t(lang, 'parent_enableAlerts')}</button>
            <div className="divide-y">{devices.map((dv) => <div key={dv.id} className="py-1 flex justify-between"><span>{dv.deviceLabel}</span><span className="font-mono text-[10px] text-slate-500">{dv.maskedToken}</span></div>)}</div>
          </div>
        </>
      )}

      {/* Test-Mode Online Checkout Modal (QLV2-152) */}
      {payModal && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4" onClick={() => setPayModal(false)}>
          <div className="w-full max-w-sm rounded-2xl bg-white border p-5 space-y-3 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Pay School Fees Online</h3>
              <span className="rounded-full bg-amber-50 border border-amber-300 px-2 py-0.5 text-[9px] font-bold text-amber-900">TEST MODE</span>
            </div>
            <select value={payChildId} onChange={(e) => setPayChildId(e.target.value)} className="w-full rounded-lg border bg-white px-3 py-2 font-semibold">
              {children.map((c) => <option key={c.id} value={c.id}>{c.fullName} — Due {fmtINR(Number(dueByChild[c.id]?.duePaise ?? 0))}</option>)}
            </select>
            <div className="grid grid-cols-3 gap-1.5">
              {['UPI', 'CARD', 'NEFT'].map((m) => (
                <button key={m} type="button" onClick={() => setPayMode(m)} className={`rounded-lg border py-2 font-bold ${payMode === m ? 'border-emerald-600 bg-emerald-50 text-emerald-800' : 'bg-white text-slate-600'}`}>{m}</button>
              ))}
            </div>
            {payInfo && (
              <div className="rounded-lg bg-slate-50 border p-2.5 text-[10.5px] text-slate-600 space-y-0.5">
                <p><strong>{payInfo.bankName}</strong> · IFSC {payInfo.ifsc}</p>
                <p>A/C: <span className="font-mono">{payInfo.accountNo}</span> · UPI: <span className="font-mono">{payInfo.upiId}</span></p>
              </div>
            )}
            <p className="text-[10px] text-slate-500">Test checkout posts a real receipt in the pilot ledger so you can verify instant PDF receipt download. Live Razorpay activates at school go-live.</p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPayModal(false)} className="rounded-lg border px-3 py-1.5">Cancel</button>
              <button type="button" disabled={payBusy} onClick={handleTestCheckout} className="rounded-lg bg-emerald-700 text-white px-4 py-1.5 font-bold disabled:opacity-50">{payBusy ? 'Processing…' : 'Confirm Test Payment'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            {activeTab === 'home' ? <Home className="h-5 w-5 text-indigo-700" /> : activeTab === 'diary' ? <BookOpen className="h-5 w-5 text-indigo-700" /> : <Bus className="h-5 w-5 text-indigo-700" />}
            {{ home: t(lang, 'parent_pageHome'), diary: t(lang, 'parent_pageDiary'), reports: t(lang, 'parent_pageReports') }[activeTab]}
          </h1>
          <p className="text-xs text-slate-500">{t(lang, 'parent_subtitle')}</p>
        </div>
      </div>
      {inner}
    </div>
  )
}
