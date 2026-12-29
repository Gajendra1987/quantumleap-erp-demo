import React, { useState, useEffect, useCallback } from 'react'
import { Kanban, Table2, Archive, Plus, CheckCircle2, Calendar, UserPlus, Phone, XCircle, MessageCircle } from 'lucide-react'
import { crmApi } from '../../api/crmApi'
import { sortSectionsNaturally, CRM_STAGE_ORDER, formatSectionLabel, formatDateTimeWithTz, localDateTimeIsoWithOffset } from '../../utils/formatters'

const STAGES = ['NEW', 'CONTACTED', 'TOUR', 'KYC', 'ENROLLED']
const LOST_REASONS = ['FEE_BUDGET', 'DISTANCE', 'COMPETITOR', 'TIMING', 'RELOCATED', 'OTHER']
const WA_TEMPLATES = [
  ['BROCHURE', 'Brochure'],
  ['TOUR_REMINDER', 'Tour Reminder'],
  ['KYC_PENDING', 'KYC Docs'],
  ['FEE_STRUCTURE', 'Fee Structure'],
]

export default function LiveCrmViews({ activeTab = 'kanban', campusId, can, notify, fail }) {
  const [leads, setLeads] = useState([])
  const [funnel, setFunnel] = useState(null)
  const [classes, setClasses] = useState([])
  const [search, setSearch] = useState('')
  const [stageFilter, setStageFilter] = useState('ALL')
  const [lostReasonFilter, setLostReasonFilter] = useState('ALL')
  const [priorityOnly, setPriorityOnly] = useState(false)
  const [activeLead, setActiveLead] = useState(null)
  const [notes, setNotes] = useState([])
  const [noteForm, setNoteForm] = useState({ noteType: 'CALL', outcome: 'CONNECTED', body: '', nextFollowUpDate: '' })
  const [enrolLeadTarget, setEnrolLeadTarget] = useState(null)
  const [enrolSectionId, setEnrolSectionId] = useState('')
  const [lostModalLead, setLostModalLead] = useState(null)
  const [lostCategory, setLostCategory] = useState('FEE_BUDGET')
  const [lostDetail, setLostDetail] = useState('')
  const [revealedPhones, setRevealedPhones] = useState({})
  const [sortCol, setSortCol] = useState('childName')
  const [sortAsc, setSortAsc] = useState(true)
  const [form, setForm] = useState({ childName: '', grade: 'Grade 1', parentName: '', parentPhone: '', source: 'WEBSITE' })

  const load = useCallback(async () => {
    try {
      const [l, fn, secs] = await Promise.all([
        crmApi.listLeads(),
        crmApi.getFunnel(),
        crmApi.listSections().catch(() => []),
      ])
      setLeads(l || [])
      setFunnel(fn)
      setClasses(sortSectionsNaturally(secs || []))
    } catch (err) { fail(err) }
  }, [fail])

  useEffect(() => { load() }, [activeTab])

  useEffect(() => {
    if (!activeLead?.id) { setNotes([]); return }
    crmApi.listNotes(activeLead.id).then((r) => setNotes(r || [])).catch(() => setNotes([]))
  }, [activeLead?.id])

  const filtered = leads.filter((l) =>
    `${l.childName} ${l.parentName || ''} ${l.leadCode} ${l.grade}`.toLowerCase().includes(search.toLowerCase()) &&
    (stageFilter === 'ALL' || l.stage === stageFilter) &&
    (!priorityOnly || l.slaOverdue || l.siblingMatchFlag))

  const gradeRank = (g = '') => {
    const s = String(g).toUpperCase().trim()
    if (s.includes('NURSERY')) return -3
    if (s.includes('LKG')) return -2
    if (s.includes('UKG') || s.includes('KG')) return -1
    const m = s.match(/(\d+)/)
    return m ? Number(m[1]) : 99
  }
  const sortRows = (rows) => [...rows].sort((a, b) => {
    if (sortCol === 'grade') {
      const diff = gradeRank(a.grade) - gradeRank(b.grade)
      return sortAsc ? diff : -diff
    }
    if (sortCol === 'stage') {
      const diff = (CRM_STAGE_ORDER[a.stage] || 99) - (CRM_STAGE_ORDER[b.stage] || 99)
      return sortAsc ? diff : -diff
    }
    const av = String(a[sortCol] ?? '').toLowerCase()
    const bv = String(b[sortCol] ?? '').toLowerCase()
    return sortAsc ? av.localeCompare(bv) : bv.localeCompare(av)
  })
  const toggleSort = (col) => {
    if (sortCol === col) setSortAsc((v) => !v)
    else { setSortCol(col); setSortAsc(true) }
  }

  const activeLeads = sortRows(filtered.filter((l) => l.stage !== 'LOST'))
  const lostLeads = sortRows(filtered.filter((l) => l.stage === 'LOST' && (lostReasonFilter === 'ALL' || String(l.lostReason || '').startsWith(lostReasonFilter))))
  const activePipelineCount = funnel?.stageCounts
    ? Object.entries(funnel.stageCounts).filter(([k]) => k !== 'LOST' && k !== 'ENROLLED').reduce((s, [, v]) => s + Number(v || 0), 0)
    : activeLeads.filter((l) => l.stage !== 'ENROLLED').length

  const matchSectionForGrade = (gradeLabel = '') => {
    const g = String(gradeLabel).toUpperCase().replace('GRADE', '').trim()
    return classes.find((c) => String(c.label || '').toUpperCase().includes(g))?.id || classes[0]?.id || ''
  }

  const openEnrolModal = (lead) => {
    setEnrolLeadTarget(lead)
    setEnrolSectionId(matchSectionForGrade(lead.grade))
  }

  const parseKyc = (raw) => {
    try { return typeof raw === 'string' ? JSON.parse(raw) : (raw || {}) } catch { return {} }
  }

  // Real pending-KYC check inspecting actual kycStatusJson docs (fixes QLV2-156!)
  const hasPendingKyc = (lead) => Object.values(parseKyc(lead?.kycStatusJson)).some((v) => String(v).toLowerCase() === 'pending')

  const handleToggleReveal = async (leadId) => {
    if (revealedPhones[leadId]) {
      setRevealedPhones((p) => { const n = { ...p }; delete n[leadId]; return n })
      return
    }
    try {
      const res = await crmApi.revealPhone(leadId)
      setRevealedPhones((p) => ({ ...p, [leadId]: res.parentPhone }))
      notify('Phone number revealed (view logged in audit trail).')
    } catch (e) { fail(e) }
  }

  const createLead = async (e) => {
    e.preventDefault()
    if (!form.childName || !form.parentPhone) return fail(new Error('Child name and phone are required'))
    try {
      await crmApi.createLead({ ...form, campusId })
      notify('Lead created successfully!')
      setForm({ childName: '', grade: 'Grade 1', parentName: '', parentPhone: '', source: 'WEBSITE' })
      load()
    } catch (err) { fail(err) }
  }

  return (
    <div className="space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            {activeTab === 'kanban' ? <Kanban className="h-5 w-5 text-indigo-700" /> : activeTab === 'table' ? <Table2 className="h-5 w-5 text-indigo-700" /> : <Archive className="h-5 w-5 text-indigo-700" />}
            {{ kanban: 'Admissions Pipeline Board', table: 'Leads Table', lost: 'Lost Archive' }[activeTab] || 'Admissions CRM'}
          </h1>
          <p className="text-xs text-slate-500">
            {activeTab === 'lost'
              ? 'Archived enquiries with structured lost reasons · Search, filter by reason & restore anytime'
              : 'Enquiry-to-enrollment funnel · Call notes, WhatsApp follow-ups & audited phone reveal'}
          </p>
        </div>
      </div>

      {funnel && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="rounded-xl border border-slate-200 border-l-4 border-l-indigo-600 bg-white p-3.5"><p className="text-[11px] text-slate-500">Total Enquiries</p><p className="text-2xl font-bold tabular-nums">{funnel.totalLeads ?? 0}</p></div>
          <div className="rounded-xl border border-slate-200 border-l-4 border-l-sky-500 bg-white p-3.5"><p className="text-[11px] text-slate-500">Active Pipeline</p><p className="text-2xl font-bold tabular-nums">{activePipelineCount}</p></div>
          <div className="rounded-xl border border-slate-200 border-l-4 border-l-emerald-600 bg-white p-3.5"><p className="text-[11px] text-slate-500">Enrolled</p><p className="text-2xl font-bold tabular-nums text-emerald-700">{funnel.enrolled ?? 0}</p></div>
          <div className="rounded-xl border border-slate-200 border-l-4 border-l-rose-600 bg-white p-3.5"><p className="text-[11px] text-slate-500">Overdue Follow-ups</p><p className="text-2xl font-bold tabular-nums text-rose-700">{funnel.slaOverdue ?? 0}</p></div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search child, parent, lead code..." className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 w-64" />
        <button type="button" onClick={() => setPriorityOnly((v) => !v)} className={`rounded-lg border px-3 py-1.5 font-bold transition ${priorityOnly ? 'bg-amber-100 border-amber-400 text-amber-900' : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'}`}>
          {priorityOnly ? 'Priority Follow-ups: ON' : 'Priority Follow-ups'}
        </button>
        {activeTab === 'lost' ? (
          <select aria-label="Filter by lost reason" value={lostReasonFilter} onChange={(e) => setLostReasonFilter(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold">
            <option value="ALL">All Reasons</option>
            {LOST_REASONS.map((r) => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
          </select>
        ) : (
          <div className="flex flex-wrap gap-1">
            {['ALL', ...STAGES].map((st) => (
              <button key={st} type="button" onClick={() => setStageFilter(st)} className={`rounded-full px-2.5 py-1 text-[10px] font-bold border ${stageFilter === st ? 'bg-indigo-700 text-white border-indigo-700' : 'bg-white text-slate-600 border-slate-200'}`}>{st}</button>
            ))}
          </div>
        )}
      </div>

      {can('CRM_WRITE') && activeTab !== 'lost' && (
        <form onSubmit={createLead} className="rounded-xl border border-slate-200 bg-white p-4 flex flex-wrap gap-2 items-center">
          <input value={form.childName} onChange={(e) => setForm({ ...form, childName: e.target.value })} placeholder="Child name" className="rounded-lg border border-slate-300 px-3 py-1.5" />
          <select value={form.grade} onChange={(e) => setForm({ ...form, grade: e.target.value })} className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5">
            {['Nursery', 'LKG', 'UKG', ...Array.from({ length: 12 }, (_, i) => `Grade ${i + 1}`)].map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
          <input value={form.parentName} onChange={(e) => setForm({ ...form, parentName: e.target.value })} placeholder="Parent name" className="rounded-lg border border-slate-300 px-3 py-1.5" />
          <input value={form.parentPhone} onChange={(e) => setForm({ ...form, parentPhone: e.target.value })} placeholder="+91 Mobile" className="w-36 rounded-lg border border-slate-300 px-3 py-1.5" />
          <select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5">
            <option>WEBSITE</option><option>WHATSAPP</option><option>INSTAGRAM</option><option>WALK_IN</option><option>REFERRAL</option>
          </select>
          <button type="submit" className="rounded-lg bg-indigo-700 text-white px-4 py-1.5 font-bold inline-flex items-center gap-1 hover:bg-indigo-800"><Plus className="h-3.5 w-3.5" /> Add Lead</button>
        </form>
      )}

      {/* KANBAN PIPELINE */}
      {activeTab === 'kanban' && (
        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-3">
          {STAGES.map((stage) => {
            const col = activeLeads.filter((l) => l.stage === stage)
            return (
              <div key={stage} className="rounded-xl border border-slate-200 bg-slate-100/70 p-2.5 space-y-2 min-h-[220px]">
                <div className="flex items-center justify-between px-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">{stage}</span>
                  <span className="rounded-full bg-white border px-2 py-0.5 text-[10px] font-bold">{col.length}</span>
                </div>
                {col.map((l) => (
                  <div key={l.id} className="rounded-lg border border-slate-200 bg-white p-3 space-y-2 shadow-2xs">
                    <div>
                      <button type="button" onClick={() => setActiveLead(l)} className="font-bold text-slate-900 hover:text-indigo-700 hover:underline text-left">{l.childName}</button>
                      <p className="text-[10px] text-slate-500">{l.leadCode} · {l.grade} · {l.source}</p>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {l.slaOverdue && <span className="rounded-full bg-rose-50 border border-rose-200 px-2 py-0.5 text-[9px] font-bold text-rose-700">Overdue</span>}
                        {l.siblingMatchFlag && <span className="rounded-full bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[9px] font-bold text-indigo-700">{l.siblingVerified ? 'Sibling OK' : 'Sibling Match'}</span>}
                      </div>
                    </div>
                    {can('CRM_WRITE') && l.stage !== 'ENROLLED' && (
                      <div className="flex flex-wrap gap-1">
                        {l.stage === 'NEW' && (
                          <button onClick={async () => { try { await crmApi.updateStage(l.id, 'CONTACTED'); notify(`Marked ${l.childName} Contacted`); load() } catch (e) { fail(e) } }} className="rounded border px-2 py-0.5 text-[10px] font-semibold hover:bg-slate-50">Contacted</button>
                        )}
                        {(l.stage === 'NEW' || l.stage === 'CONTACTED') && (
                          <button onClick={async () => { try { const start = new Date(Date.now() + 86400000); const end = new Date(start.getTime() + 1800000); await crmApi.bookTour({ leadId: l.id, slotStart: start.toISOString(), slotEnd: end.toISOString() }); notify(`Tour booked for ${l.childName}`); load() } catch (e) { fail(e) } }} className="rounded border px-2 py-0.5 text-[10px] font-semibold hover:bg-slate-50 inline-flex items-center gap-0.5"><Calendar className="h-2.5 w-2.5" /> Tour</button>
                        )}
                        {hasPendingKyc(l) && (
                          <button onClick={async () => { try { await crmApi.updateKyc(l.id, '{"birth":"verified","tc":"verified","marks":"na"}', true); notify(`KYC verified for ${l.childName}`); load() } catch (e) { fail(e) } }} className="rounded border border-emerald-200 bg-emerald-50 text-emerald-800 px-2 py-0.5 text-[10px] font-bold inline-flex items-center gap-0.5"><CheckCircle2 className="h-2.5 w-2.5" /> Verify KYC</button>
                        )}
                        {classes.length > 0 && (
                          <button onClick={() => openEnrolModal(l)} className="rounded bg-indigo-700 text-white px-2 py-0.5 text-[10px] font-bold inline-flex items-center gap-0.5"><UserPlus className="h-2.5 w-2.5" /> Enrol</button>
                        )}
                        <button onClick={() => { setLostModalLead(l); setLostCategory('FEE_BUDGET'); setLostDetail('') }} className="rounded border border-rose-200 text-rose-700 px-1.5 py-0.5 text-[10px] font-semibold hover:bg-rose-50 inline-flex items-center gap-0.5"><XCircle className="h-2.5 w-2.5" /> Lost</button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )
          })}
        </div>
      )}

      {/* LEADS TABLE / LOST ARCHIVE */}
      {(activeTab === 'table' || activeTab === 'lost') && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 border-b text-[10.5px] uppercase text-slate-500">
                <tr>
                  <th className="p-2.5 cursor-pointer" onClick={() => toggleSort('leadCode')}>Code</th>
                  <th className="p-2.5 cursor-pointer" onClick={() => toggleSort('childName')}>Child</th>
                  <th className="p-2.5 cursor-pointer" onClick={() => toggleSort('grade')}>Grade</th>
                  <th className="p-2.5">Parent</th>
                  <th className="p-2.5">Phone</th>
                  <th className="p-2.5 cursor-pointer" onClick={() => toggleSort('stage')}>Stage</th>
                  <th className="p-2.5">{activeTab === 'lost' ? 'Lost Reason' : 'SLA'}</th>
                  <th className="p-2.5">{activeTab === 'lost' ? 'Lost Date' : 'Sibling'}</th>
                  <th className="p-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {(activeTab === 'lost' ? lostLeads : activeLeads).length === 0 ? (
                  <tr><td colSpan="9" className="p-6 text-center text-slate-400">{activeTab === 'lost' ? 'No archived lost leads.' : 'No active leads.'}</td></tr>
                ) : (activeTab === 'lost' ? lostLeads : activeLeads).map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50">
                    <td className="p-2.5 font-mono">{l.leadCode}</td>
                    <td className="p-2.5 font-semibold"><button type="button" onClick={() => setActiveLead(l)} className="hover:text-indigo-700 hover:underline">{l.childName}</button></td>
                    <td className="p-2.5">{l.grade}</td>
                    <td className="p-2.5">{l.parentName || '—'}</td>
                    <td className="p-2.5 font-mono text-[11px] text-slate-600">
                      {revealedPhones[l.id] || l.parentPhone}
                      {can('CRM_WRITE') && (
                        <button type="button" onClick={() => handleToggleReveal(l.id)} className="ml-1.5 text-[10px] font-sans font-semibold text-indigo-700 hover:underline">{revealedPhones[l.id] ? 'Hide' : 'Show'}</button>
                      )}
                    </td>
                    <td className="p-2.5"><span className="rounded-full border px-2 py-0.5 text-[10px] font-bold">{l.stage}</span></td>
                    <td className="p-2.5">
                      {activeTab === 'lost'
                        ? <span className="text-slate-700">{l.lostReason || '—'}</span>
                        : (l.slaOverdue ? <span className="rounded bg-rose-50 border border-rose-200 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">Overdue</span> : <span className="text-emerald-700 text-[10px] font-semibold">OK</span>)}
                    </td>
                    <td className="p-2.5">
                      {activeTab === 'lost'
                        ? (l.lostAt ? new Date(l.lostAt).toLocaleDateString('en-IN') : '—')
                        : (l.siblingVerified ? 'Verified' : l.siblingMatchFlag ? 'Match pending' : '—')}
                    </td>
                    <td className="p-2.5 text-right space-x-1 whitespace-nowrap">
                      {can('CRM_WRITE') && l.stage !== 'ENROLLED' && l.stage !== 'LOST' && (
                        <>
                          {hasPendingKyc(l) && <button onClick={async () => { try { await crmApi.updateKyc(l.id, '{"birth":"verified","tc":"verified","marks":"na"}', true); notify('KYC verified!'); load() } catch (e) { fail(e) } }} className="rounded border px-2 py-0.5 font-semibold">Verify KYC</button>}
                          {classes.length > 0 && <button onClick={() => openEnrolModal(l)} className="rounded bg-indigo-700 text-white px-2 py-0.5 font-bold">Enrol</button>}
                          <button onClick={() => { setLostModalLead(l); setLostCategory('FEE_BUDGET'); setLostDetail('') }} className="rounded border border-rose-200 text-rose-700 px-2 py-0.5 font-semibold">Lost</button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Lead Detail Drawer with KYC Checklist, Audited Reveal, Notes Timeline & WA Templates */}
      {activeLead && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex justify-end" onClick={() => setActiveLead(null)}>
          <div className="w-full max-w-md bg-white h-full shadow-2xl p-5 space-y-3 overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between border-b pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">{activeLead.childName}</h3>
                <p className="text-[11px] text-slate-500">{activeLead.leadCode} · {activeLead.grade} · {activeLead.source}</p>
              </div>
              <button type="button" onClick={() => setActiveLead(null)} className="rounded border px-2 py-0.5 text-[11px] font-semibold">Close</button>
            </div>
            <div className="rounded-lg bg-slate-50 border p-3 space-y-1.5">
              <p><strong>Parent:</strong> {activeLead.parentName || '—'}</p>
              <p className="flex items-center gap-2">
                <strong>Phone:</strong>
                <span className="font-mono">{revealedPhones[activeLead.id] || activeLead.parentPhone}</span>
                {can('CRM_WRITE') && (
                  <button type="button" onClick={() => handleToggleReveal(activeLead.id)} className="inline-flex items-center gap-0.5 text-[10px] font-bold text-indigo-700 hover:underline"><Phone className="h-3 w-3" /> {revealedPhones[activeLead.id] ? 'Hide' : 'Reveal (Audited)'}</button>
                )}
              </p>
              <p><strong>Stage:</strong> {activeLead.stage}</p>
              <p><strong>SLA Due:</strong> {activeLead.slaDueAt ? formatDateTimeWithTz(activeLead.slaDueAt) : '—'} ({activeLead.slaOverdue ? 'Overdue' : 'On Track'})</p>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p><strong>Sibling Match:</strong> {activeLead.siblingVerified ? 'Verified (25% discount eligible)' : activeLead.siblingMatchFlag ? 'Match found — pending review' : 'None'}</p>
                {can('CRM_WRITE') && activeLead.siblingMatchFlag && !activeLead.siblingVerified && (
                  <div className="flex gap-1">
                    <button type="button" onClick={async () => { try { await crmApi.updateKyc(activeLead.id, activeLead.kycStatusJson || '{}', true); notify('Sibling match verified!'); setActiveLead({ ...activeLead, siblingVerified: true }); load() } catch (e) { fail(e) } }} className="rounded bg-emerald-700 text-white px-2 py-0.5 text-[10px] font-bold">Confirm Match</button>
                  </div>
                )}
              </div>
            </div>
            <div className="rounded-lg border p-3 space-y-1.5">
              <p className="font-bold text-slate-800">KYC Checklist (Click status to toggle)</p>
              {Object.entries(parseKyc(activeLead.kycStatusJson)).map(([k, v]) => {
                const isVer = String(v).toLowerCase() === 'verified'
                return (
                  <div key={k} className="flex items-center justify-between capitalize py-0.5">
                    <span>{k === 'birth' ? 'Birth Certificate' : k === 'tc' ? 'Transfer Certificate' : 'Previous Marksheet'}</span>
                    {can('CRM_WRITE') && v !== 'na' ? (
                      <button
                        type="button"
                        onClick={async () => {
                          const cur = { ...parseKyc(activeLead.kycStatusJson), [k]: isVer ? 'pending' : 'verified' }
                          const raw = JSON.stringify(cur)
                          try {
                            await crmApi.updateKyc(activeLead.id, raw, !!activeLead.siblingVerified)
                            setActiveLead({ ...activeLead, kycStatusJson: raw })
                            notify(`Marked ${k === 'birth' ? 'Birth Certificate' : k === 'tc' ? 'TC' : 'Marksheet'} ${isVer ? 'pending' : 'verified'}.`)
                            load()
                          } catch (e) { fail(e) }
                        }}
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${isVer ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-emerald-50'}`}
                      >
                        {isVer ? 'verified' : 'pending → verify'}
                      </button>
                    ) : (
                      <strong className={isVer ? 'text-emerald-700' : 'text-amber-700'}>{String(v)}</strong>
                    )}
                  </div>
                )
              })}
            </div>
            {can('CRM_WRITE') && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-3 space-y-2">
                <p className="font-bold text-emerald-900 flex items-center gap-1"><MessageCircle className="h-3.5 w-3.5" /> 1-Click WhatsApp Templates</p>
                <div className="flex flex-wrap gap-1.5">
                  {WA_TEMPLATES.map(([key, label]) => (
                    <button key={key} type="button" onClick={async () => { try { await crmApi.sendTemplate(activeLead.id, key); notify(`Queued ${label} WhatsApp template!`); crmApi.listNotes(activeLead.id).then((r) => setNotes(r || [])) } catch (e) { fail(e) } }} className="rounded-full border border-emerald-300 bg-white px-2.5 py-0.5 text-[10px] font-bold text-emerald-800 hover:bg-emerald-100">{label}</button>
                  ))}
                </div>
              </div>
            )}
            <div className="rounded-lg border p-3 space-y-2">
              <p className="font-bold text-slate-800">Follow-up Notes &amp; Call Log ({notes.length})</p>
              {can('CRM_WRITE') && (
                <div className="space-y-1.5">
                  <div className="flex gap-1.5">
                    <select value={noteForm.noteType} onChange={(e) => setNoteForm({ ...noteForm, noteType: e.target.value })} className="rounded border bg-white px-2 py-1 text-[10px] font-semibold"><option>CALL</option><option>NOTE</option><option>VISIT</option></select>
                    <select value={noteForm.outcome} onChange={(e) => setNoteForm({ ...noteForm, outcome: e.target.value })} className="rounded border bg-white px-2 py-1 text-[10px] font-semibold"><option>CONNECTED</option><option>CALLBACK</option><option>NO_ANSWER</option><option>INTERESTED</option></select>
                    <input type="date" aria-label="Next follow-up date" value={noteForm.nextFollowUpDate} onChange={(e) => setNoteForm({ ...noteForm, nextFollowUpDate: e.target.value })} className="rounded border px-2 py-1 text-[10px] flex-1" />
                  </div>
                  <div className="flex gap-1.5">
                    <input value={noteForm.body} onChange={(e) => setNoteForm({ ...noteForm, body: e.target.value })} placeholder="Add call summary or note…" className="flex-1 rounded border px-2.5 py-1 text-[11px]" />
                    <button type="button" onClick={async () => { try { await crmApi.addNote(activeLead.id, { noteType: noteForm.noteType, outcome: noteForm.outcome, body: noteForm.body, nextFollowUpAt: localDateTimeIsoWithOffset(noteForm.nextFollowUpDate) }); setNoteForm({ ...noteForm, body: '', nextFollowUpDate: '' }); notify('Note saved!'); crmApi.listNotes(activeLead.id).then((r) => setNotes(r || [])) } catch (e) { fail(e) } }} className="rounded bg-indigo-700 text-white px-3 py-1 text-[10px] font-bold">Save</button>
                  </div>
                </div>
              )}
              <div className="divide-y max-h-48 overflow-y-auto">
                {notes.length === 0 ? <p className="text-slate-400 text-[10.5px]">No follow-up notes logged yet.</p> : notes.map((n) => (
                  <div key={n.id} className="py-1.5 text-[11px]">
                    <div className="flex justify-between text-[10px] text-slate-500"><strong>{n.noteType}{n.outcome ? ` · ${n.outcome}` : ''}</strong><span>{n.createdAt ? new Date(n.createdAt).toLocaleDateString('en-IN') : ''}</span></div>
                    <p className="text-slate-800">{n.body}</p>
                    {n.authorName && <p className="text-[9.5px] text-slate-400">by {n.authorName}</p>}
                  </div>
                ))}
              </div>
            </div>
            {can('CRM_WRITE') && activeLead.stage === 'LOST' && (
              <button type="button" onClick={async () => { try { await crmApi.updateStage(activeLead.id, 'CONTACTED'); notify(`Restored ${activeLead.childName} to Contacted.`); setActiveLead(null); load() } catch (e) { fail(e) } }} className="w-full rounded-lg border border-indigo-300 bg-indigo-50 text-indigo-800 py-1.5 font-bold">Restore to Active Pipeline</button>
            )}
          </div>
        </div>
      )}

      {/* Safe Enrol Confirmation Modal (Real KYC doc completion check!) */}
      {enrolLeadTarget && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4" onClick={() => setEnrolLeadTarget(null)}>
          <div className="w-full max-w-sm rounded-xl bg-white border p-5 space-y-3 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-sm font-bold text-slate-900">Confirm Student Enrolment</h3>
            <p className="text-slate-600">Enrol <strong>{enrolLeadTarget.childName}</strong> ({enrolLeadTarget.grade}) into an active class section:</p>
            <select value={enrolSectionId} onChange={(e) => setEnrolSectionId(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-semibold">
              {classes.map((c) => <option key={c.id} value={c.id}>{formatSectionLabel(c.label)}</option>)}
            </select>
            {hasPendingKyc(enrolLeadTarget) && (
              <p className="rounded bg-amber-50 border border-amber-200 px-2.5 py-1.5 text-[11px] text-amber-900">Warning: Required KYC documents are still pending for {enrolLeadTarget.childName}. You may still confirm provisional enrolment.</p>
            )}
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setEnrolLeadTarget(null)} className="rounded border px-3 py-1.5">Cancel</button>
              <button
                type="button"
                disabled={!enrolSectionId}
                onClick={async () => {
                  try {
                    const res = await crmApi.enrolLead(enrolLeadTarget.id, enrolSectionId)
                    notify(`Enrolled ${enrolLeadTarget.childName} (${res.admissionNo})!`)
                    setEnrolLeadTarget(null); load()
                  } catch (e) { fail(e) }
                }}
                className="rounded bg-indigo-700 text-white px-4 py-1.5 font-bold hover:bg-indigo-800"
              >
                Confirm Enrol
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Structured Mark Lost Reason Modal */}
      {lostModalLead && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4" onClick={() => setLostModalLead(null)}>
          <div className="w-full max-w-sm rounded-xl bg-white border p-5 space-y-3 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-sm font-bold text-slate-900">Mark Enquiry Lost: {lostModalLead.childName}</h3>
            <select value={lostCategory} onChange={(e) => setLostCategory(e.target.value)} className="w-full rounded-lg border bg-white px-3 py-2 font-semibold">
              {LOST_REASONS.map((r) => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
            </select>
            <input value={lostDetail} onChange={(e) => setLostDetail(e.target.value)} placeholder="Optional details..." className="w-full rounded-lg border px-3 py-2" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setLostModalLead(null)} className="rounded border px-3 py-1.5">Cancel</button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    const fullReason = lostDetail.trim() ? `${lostCategory}: ${lostDetail.trim()}` : lostCategory
                    await crmApi.updateStage(lostModalLead.id, 'LOST', fullReason)
                    notify(`Moved ${lostModalLead.childName} to Lost Archive.`)
                    setLostModalLead(null); load()
                  } catch (e) { fail(e) }
                }}
                className="rounded bg-rose-700 text-white px-4 py-1.5 font-bold"
              >
                Archive Lost
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
