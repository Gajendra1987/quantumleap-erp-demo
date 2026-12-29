import React, { useState, useEffect, useCallback } from 'react'
import { Kanban, Table2, Archive, Plus, CheckCircle2, Calendar, UserPlus } from 'lucide-react'
import { crmApi } from '../../api/crmApi'
import { maskPhone } from '../../utils/formatters'

const STAGES = ['NEW', 'CONTACTED', 'TOUR', 'KYC', 'ENROLLED']

export default function LiveCrmViews({ activeTab = 'kanban', campusId, can, notify, fail }) {
  const [leads, setLeads] = useState([])
  const [funnel, setFunnel] = useState(null)
  const [classes, setClasses] = useState([])
  const [search, setSearch] = useState('')
  const [stageFilter, setStageFilter] = useState('ALL')
  const [wedgeMode, setWedgeMode] = useState(false)
  const [activeLead, setActiveLead] = useState(null)
  const [form, setForm] = useState({ childName: '', grade: 'Grade 1', parentName: '', parentPhone: '', source: 'WEBSITE' })
  const [sectionId, setSectionId] = useState('')

  const load = useCallback(async () => {
    try {
      const [l, fn, secs] = await Promise.all([
        crmApi.listLeads(),
        crmApi.getFunnel(),
        crmApi.listSections().catch(() => []),
      ])
      setLeads(l || [])
      setFunnel(fn)
      setClasses(secs || [])
      if (!sectionId && secs?.[0]?.id) setSectionId(secs[0].id)
    } catch (err) { fail(err) }
  }, [fail, sectionId])

  useEffect(() => { load() }, [activeTab])

  const filtered = leads.filter((l) =>
    `${l.childName} ${l.parentName || ''} ${l.leadCode} ${l.grade}`.toLowerCase().includes(search.toLowerCase()) &&
    (stageFilter === 'ALL' || l.stage === stageFilter) &&
    (!wedgeMode || l.slaOverdue || l.siblingMatchFlag))
  const activeLeads = filtered.filter((l) => l.stage !== 'LOST')
  const lostLeads = filtered.filter((l) => l.stage === 'LOST')
  const activePipelineCount = funnel?.stageCounts
    ? Object.entries(funnel.stageCounts).filter(([k]) => k !== 'LOST' && k !== 'ENROLLED').reduce((s, [, v]) => s + Number(v || 0), 0)
    : activeLeads.filter((l) => l.stage !== 'ENROLLED').length

  const createLead = async (e) => {
    e.preventDefault()
    if (!form.childName || !form.parentPhone) return fail(new Error('Child name and phone are required'))
    try {
      await crmApi.createLead({ ...form, campusId })
      notify('Lead created in PostgreSQL!')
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
          <p className="text-xs text-slate-500">Enquiry-to-enrollment funnel · Live SLA tracking, sibling verification &amp; 1-click Enrol handoff</p>
        </div>
      </div>

      {funnel && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="rounded-xl border border-slate-200 border-l-4 border-l-indigo-600 bg-white p-3.5"><p className="text-[11px] text-slate-500">Total Leads</p><p className="text-2xl font-bold tabular-nums">{funnel.totalLeads ?? 0}</p></div>
          <div className="rounded-xl border border-slate-200 border-l-4 border-l-sky-500 bg-white p-3.5"><p className="text-[11px] text-slate-500">Active Pipeline</p><p className="text-2xl font-bold tabular-nums">{activePipelineCount}</p></div>
          <div className="rounded-xl border border-slate-200 border-l-4 border-l-emerald-600 bg-white p-3.5"><p className="text-[11px] text-slate-500">Enrolled</p><p className="text-2xl font-bold tabular-nums text-emerald-700">{funnel.enrolled ?? 0}</p></div>
          <div className="rounded-xl border border-slate-200 border-l-4 border-l-rose-600 bg-white p-3.5"><p className="text-[11px] text-slate-500">Overdue SLAs</p><p className="text-2xl font-bold tabular-nums text-rose-700">{funnel.slaOverdue ?? 0}</p></div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search child, parent, lead code..." className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 w-64" />
        <button type="button" onClick={() => setWedgeMode((v) => !v)} className={`rounded-lg border px-3 py-1.5 font-bold transition ${wedgeMode ? 'bg-amber-100 border-amber-400 text-amber-900' : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'}`}>
          {wedgeMode ? 'Wedge Focus: ON (SLA + Siblings)' : 'Wedge Focus'}
        </button>
        {activeTab !== 'lost' && (
          <div className="flex flex-wrap gap-1">
            {['ALL', ...STAGES].map((st) => (
              <button key={st} type="button" onClick={() => setStageFilter(st)} className={`rounded-full px-2.5 py-1 text-[10px] font-bold border ${stageFilter === st ? 'bg-indigo-700 text-white border-indigo-700' : 'bg-white text-slate-600 border-slate-200'}`}>{st}</button>
            ))}
          </div>
        )}
        {can('CRM_WRITE') && classes.length > 0 && (
          <label className="inline-flex items-center gap-1.5 text-slate-600">
            <span>Enrol into:</span>
            <select value={sectionId} onChange={(e) => setSectionId(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold">
              {classes.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </label>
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
            <option>WEBSITE</option><option>WHATSAPP</option><option>WALK_IN</option><option>REFERRAL</option>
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
                      {l.siblingMatchFlag && <span className="inline-block mt-1 rounded-full bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[10px] font-bold text-indigo-700">Sibling match</span>}
                    </div>
                    {can('CRM_WRITE') && l.stage !== 'ENROLLED' && (
                      <div className="flex flex-wrap gap-1">
                        {l.stage === 'NEW' && (
                          <button onClick={async () => { try { const start = new Date(Date.now() + 86400000); const end = new Date(start.getTime() + 1800000); await crmApi.bookTour({ leadId: l.id, slotStart: start.toISOString(), slotEnd: end.toISOString() }); notify(`Tour booked for ${l.childName}`); load() } catch (e) { fail(e) } }} className="rounded border px-2 py-0.5 text-[10px] font-semibold hover:bg-slate-50 inline-flex items-center gap-0.5"><Calendar className="h-2.5 w-2.5" /> Tour</button>
                        )}
                        <button onClick={async () => { try { await crmApi.updateKyc(l.id, '{"birth":"verified","tc":"verified","marks":"na"}', true); notify(`KYC verified for ${l.childName}`); load() } catch (e) { fail(e) } }} className="rounded border border-emerald-200 bg-emerald-50 text-emerald-800 px-2 py-0.5 text-[10px] font-bold inline-flex items-center gap-0.5"><CheckCircle2 className="h-2.5 w-2.5" /> Verify KYC</button>
                        {classes.length > 0 && (
                          <button onClick={async () => { try { await crmApi.enrolLead(l.id, sectionId || classes[0].id); notify(`Enrolled ${l.childName}!`); load() } catch (e) { fail(e) } }} className="rounded bg-indigo-700 text-white px-2 py-0.5 text-[10px] font-bold inline-flex items-center gap-0.5"><UserPlus className="h-2.5 w-2.5" /> Enrol</button>
                        )}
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
                <tr><th className="p-2.5">Code</th><th className="p-2.5">Child</th><th className="p-2.5">Grade</th><th className="p-2.5">Parent</th><th className="p-2.5">Phone</th><th className="p-2.5">Stage</th><th className="p-2.5">SLA</th><th className="p-2.5">Sibling</th><th className="p-2.5 text-right">Actions</th></tr>
              </thead>
              <tbody className="divide-y">
                {(activeTab === 'lost' ? lostLeads : activeLeads).length === 0 ? (
                  <tr><td colSpan="9" className="p-6 text-center text-slate-400">{activeTab === 'lost' ? 'No archived lost leads.' : 'No active leads.'}</td></tr>
                ) : (activeTab === 'lost' ? lostLeads : activeLeads).map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50">
                    <td className="p-2.5 font-mono">{l.leadCode}</td>
                    <td className="p-2.5 font-semibold">{l.childName}</td>
                    <td className="p-2.5">{l.grade}</td>
                    <td className="p-2.5">{l.parentName || '—'}</td>
                    <td className="p-2.5 font-mono text-[11px] text-slate-500">{maskPhone(l.parentPhone)}</td>
                    <td className="p-2.5"><span className="rounded-full border px-2 py-0.5 text-[10px] font-bold">{l.stage}</span></td>
                    <td className="p-2.5">{l.slaOverdue ? <span className="rounded bg-rose-50 border border-rose-200 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">Overdue</span> : <span className="text-emerald-700 text-[10px] font-semibold">OK</span>}</td>
                    <td className="p-2.5">{l.siblingVerified ? 'Verified' : l.siblingMatchFlag ? 'Match pending' : '—'}</td>
                    <td className="p-2.5 text-right space-x-1">
                      {can('CRM_WRITE') && l.stage !== 'ENROLLED' && l.stage !== 'LOST' && (
                        <>
                          <button onClick={async () => { try { await crmApi.updateKyc(l.id, '{"birth":"verified","tc":"verified","marks":"na"}', true); notify('KYC verified!'); load() } catch (e) { fail(e) } }} className="rounded border px-2 py-0.5 font-semibold">Verify KYC</button>
                          {classes.length > 0 && <button onClick={async () => { try { await crmApi.enrolLead(l.id, sectionId || classes[0].id); notify('Enrolled!'); load() } catch (e) { fail(e) } }} className="rounded bg-indigo-700 text-white px-2 py-0.5 font-bold">Enrol</button>}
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
      {activeLead && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex justify-end" onClick={() => setActiveLead(null)} onKeyDown={(e) => { if (e.key === 'Escape') setActiveLead(null) }}>
          <div className="w-full max-w-sm bg-white h-full shadow-2xl p-5 space-y-3 overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between border-b pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">{activeLead.childName}</h3>
                <p className="text-[11px] text-slate-500">{activeLead.leadCode} · {activeLead.grade} · {activeLead.source}</p>
              </div>
              <button type="button" onClick={() => setActiveLead(null)} className="rounded border px-2 py-0.5 text-[11px] font-semibold">Close</button>
            </div>
            <div className="rounded-lg bg-slate-50 border p-3 space-y-1">
              <p><strong>Parent:</strong> {activeLead.parentName || '—'}</p>
              <p><strong>Phone:</strong> <span className="font-mono">{maskPhone(activeLead.parentPhone)}</span></p>
              <p><strong>Stage:</strong> {activeLead.stage}</p>
              <p><strong>SLA:</strong> {activeLead.slaOverdue ? 'Overdue' : 'Within SLA'}</p>
              <p><strong>Sibling Match:</strong> {activeLead.siblingVerified ? 'Verified' : activeLead.siblingMatchFlag ? 'Pending review' : 'No'}</p>
            </div>
            {can('CRM_WRITE') && activeLead.stage === 'LOST' && (
              <button type="button" onClick={() => { notify(`Use Create/Re-open workflow to restore ${activeLead.childName} from Lost archive.`); setActiveLead(null) }} className="w-full rounded-lg border border-indigo-300 bg-indigo-50 text-indigo-800 py-1.5 font-bold">Request Restore</button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
