import React, { useState, useEffect } from 'react'
import {
  Clock, CheckCircle2, ArrowRight, FileCheck, MessageCircle, X, Layers,
  Plus, Search, Calendar, Trash2, AlertTriangle, RotateCcw, Send, Paperclip
} from 'lucide-react'
import { CAMPUS_NAMES, normalizeIndianPhone, phoneDigits10 } from '../data/mockData'
import AttachmentPicker, { AttachmentChips } from './AttachmentPicker'

const ACTIVE_STAGES = ['New', 'Contacted', 'Tour Booked', 'Offered', 'Enrolled']
const SOURCES = ['Meta Ads', 'WhatsApp CTWA', 'Walk-In QR', 'Website', 'Inbound Call', 'Parent Referral']
const GRADES = ['Nursery', 'LKG', 'UKG', 'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'Grade 11', 'Grade 12']
const LOST_REASONS = ['Fee too high', 'Distance / Transport', 'Board preference', 'No seat in grade', 'Joined competitor', 'Relocating city']

export default function CrmView({
  state,
  initialTab,
  focusedLeadId,
  onClearFocusedLead,
  onAddLead,
  onAdvanceLead,
  onScheduleTour,
  onMarkLost,
  onRestoreLead,
  onDeleteLead,
  onAddLeadNote,
  onEnrolLead,
  onUpdateKyc,
  onToggleCrmOnly,
}) {
  const CAMPUSES = (state.campusMaster?.length ? state.campusMaster.filter((c) => c.active !== false).map((c) => c.name) : CAMPUS_NAMES)
  const [selectedLeadId, setSelectedLeadId] = useState(null)

  useEffect(() => {
    if (focusedLeadId) {
      setSelectedLeadId(focusedLeadId)
      onClearFocusedLead && onClearFocusedLead()
    }
  }, [focusedLeadId])
  const view = initialTab || 'kanban'
  const [search, setSearch] = useState('')
  const [campusFilter, setCampusFilter] = useState('All')
  const [onlyOverdue, setOnlyOverdue] = useState(false)

  // + New Enquiry Modal state
  const [showAdd, setShowAdd] = useState(false)
  const [childName, setChildName] = useState('')
  const [grade, setGrade] = useState('Grade 1')
  const [campus, setCampus] = useState('Pune Main')
  const [parentName, setParentName] = useState('')
  const [phone, setPhone] = useState('')
  const [source, setSource] = useState('Walk-In QR')
  const [initialNote, setInitialNote] = useState('')
  const [initialFiles, setInitialFiles] = useState([])
  const [formErr, setFormErr] = useState('')

  // Drawer action state
  const [tourDate, setTourDate] = useState('2026-12-23')
  const [tourTime, setTourTime] = useState('10:30 AM')
  const [noteInput, setNoteInput] = useState('')
  const [noteFiles, setNoteFiles] = useState([])
  const [showLostBox, setShowLostBox] = useState(false)
  const [lostReason, setLostReason] = useState(LOST_REASONS[0])

  const selectedLead = state.leads.find((l) => l.id === selectedLeadId)

  const phoneMatchesExisting = phoneDigits10(phone).length === 10 &&
    state.students.some((s) => phoneDigits10(s.phone) === phoneDigits10(phone))

  const duplicateLead = phoneDigits10(phone).length === 10 &&
    state.leads.find((l) => phoneDigits10(l.phone) === phoneDigits10(phone) && l.stage !== 'Lost' && l.stage !== 'Enrolled')

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setShowAdd(false)
        setSelectedLeadId(null)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const filteredLeads = state.leads.filter((l) => {
    const q = search.trim().toLowerCase()
    const qDigits = phoneDigits10(q)
    const matchQ = !q || l.childName.toLowerCase().includes(q) || l.parent.toLowerCase().includes(q) || l.phone.includes(q) || (qDigits.length >= 4 && phoneDigits10(l.phone).includes(qDigits)) || l.id.toLowerCase().includes(q)
    const matchC = campusFilter === 'All' || l.campus === campusFilter
    const matchO = !onlyOverdue || l.slaOverdue
    return matchQ && matchC && matchO
  })

  const lostLeads = filteredLeads.filter((l) => l.stage === 'Lost')

  const handleSubmitNew = (e) => {
    e.preventDefault()
    if (!childName.trim() || !parentName.trim() || phoneDigits10(phone).length !== 10) {
      setFormErr('Please enter child name, parent name, and a valid 10-digit Indian mobile number.')
      return
    }
    onAddLead({
      childName: childName.trim(),
      grade,
      campus,
      parent: parentName.trim(),
      phone: normalizeIndianPhone(phone),
      source,
      siblingMatch: phoneMatchesExisting,
      note: initialNote.trim() || `Enquiry captured via ${source}. Brochure & tour link queued on WhatsApp.`,
      attachments: initialFiles,
    })
    setChildName(''); setParentName(''); setPhone(''); setInitialNote(''); setInitialFiles([]); setFormErr(''); setShowAdd(false)
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Admissions & Growth CRM</h1>
          <p className="text-xs text-slate-500">Add new students to pipeline · 30-sec WA drips · Tours · Paperless KYC · 1-Click Enrol</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => { setFormErr(''); setShowAdd(true) }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-800 shadow-xs"
          >
            <Plus className="h-4 w-4" /> New Student Enquiry
          </button>
          <button
            onClick={onToggleCrmOnly}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${state.crmOnlyMode ? 'bg-amber-50 border-amber-300 text-amber-900' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}
          >
            <Layers className="h-3.5 w-3.5" /> {state.crmOnlyMode ? 'Wedge Mode: ON' : 'Wedge Mode'}
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
        <div className="flex items-center gap-2 flex-1 min-w-[200px]">
          <Search className="h-4 w-4 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search child, parent, phone or lead ID..." className="w-full text-xs outline-none" />
        </div>
        <select value={campusFilter} onChange={(e) => setCampusFilter(e.target.value)} className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700">
          <option value="All">All Campuses</option>
          {CAMPUSES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <button
          onClick={() => setOnlyOverdue(!onlyOverdue)}
          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${onlyOverdue ? 'bg-rose-50 border-rose-300 text-rose-800' : 'bg-slate-50 border-slate-200 text-slate-600'}`}
        >
          <Clock className="h-3.5 w-3.5" /> SLA Overdue Only
        </button>
      </div>

      {state.crmOnlyMode && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900">
          <strong>Standalone ₹19,999 Wedge Mode active:</strong> Schools keep their legacy ERP untouched while capturing every enquiry in QuantumLeap — then flip one switch to go live on Full ERP in April!
        </div>
      )}

      {/* Kanban Board */}
      {view === 'kanban' && (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
          {ACTIVE_STAGES.map((stage) => {
            const items = filteredLeads.filter((l) => l.stage === stage)
            return (
              <div key={stage} className="rounded-xl border border-slate-200 bg-slate-100/70 p-2.5 space-y-2.5 min-h-[260px]">
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-bold text-slate-800">{stage}</span>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-slate-600 border border-slate-200">{items.length}</span>
                </div>
                {items.length === 0 && stage === 'New' && (
                  <button onClick={() => setShowAdd(true)} className="w-full rounded-lg border border-dashed border-slate-300 bg-white/60 p-4 text-center text-[11px] font-medium text-slate-500 hover:border-indigo-400 hover:text-indigo-700">
                    + Add new student enquiry
                  </button>
                )}
                {items.map((l) => (
                  <div key={l.id} onClick={() => { setSelectedLeadId(l.id); setShowLostBox(false) }} className="cursor-pointer rounded-lg border border-slate-200 bg-white p-3 space-y-2 hover:border-indigo-400 transition shadow-2xs">
                    <div className="flex items-start justify-between gap-1">
                      <div>
                        <p className="text-xs font-bold text-slate-900">{l.childName}</p>
                        <p className="text-[11px] text-slate-500">{l.grade} · {l.campus}</p>
                      </div>
                      {l.slaOverdue && <span className="rounded bg-rose-50 border border-rose-200 px-1.5 py-0.5 text-[9px] font-bold text-rose-700 inline-flex items-center gap-0.5"><Clock className="h-2.5 w-2.5" /> SLA</span>}
                    </div>
                    {l.tourSlot && <p className="text-[10px] font-medium text-indigo-700 bg-indigo-50/70 rounded px-1.5 py-0.5 flex items-center gap-1"><Calendar className="h-2.5 w-2.5" /> {l.tourSlot}</p>}
                    <div className="flex flex-wrap gap-1">
                      <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700">{l.source}</span>
                      {l.siblingMatch && <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700">Sibling Match</span>}
                    </div>
                    {stage !== 'Enrolled' && (
                      <div className="pt-1 flex gap-1.5" onClick={(e) => e.stopPropagation()}>
                        {stage === 'Offered' ? (
                          <button onClick={() => onEnrolLead(l.id)} className="w-full rounded bg-emerald-600 py-1 text-[10px] font-bold text-white hover:bg-emerald-700">
                            1-Click Enrol → Fee Ledger
                          </button>
                        ) : (
                          <button onClick={() => onAdvanceLead(l.id)} className="w-full inline-flex items-center justify-center gap-1 rounded border border-indigo-200 bg-indigo-50 py-1 text-[10px] font-semibold text-indigo-700 hover:bg-indigo-100">
                            Next Stage <ArrowRight className="h-2.5 w-2.5" />
                          </button>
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

      {/* Table View */}
      {view === 'table' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-2">Lead / Child</th>
                <th className="px-4 py-2">Parent & Phone</th>
                <th className="px-4 py-2">Campus & Source</th>
                <th className="px-4 py-2">Stage</th>
                <th className="px-4 py-2">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLeads.filter((l) => l.stage !== 'Lost').map((l) => (
                <tr key={l.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5"><strong className="text-slate-900">{l.childName}</strong> <span className="text-slate-400">· {l.grade} ({l.id})</span></td>
                  <td className="px-4 py-2.5 text-slate-600">{l.parent} · {l.phone}</td>
                  <td className="px-4 py-2.5">{l.campus} · <span className="text-indigo-700 font-medium">{l.source}</span></td>
                  <td className="px-4 py-2.5 font-semibold">{l.stage}</td>
                  <td className="px-4 py-2.5"><button onClick={() => setSelectedLeadId(l.id)} className="text-indigo-700 font-semibold hover:underline">Manage / KYC</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Lost Leads Archive */}
      {view === 'lost' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
          {lostLeads.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">No lost leads yet — great conversion discipline!</div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2">Child / Grade</th>
                  <th className="px-4 py-2">Parent & Phone</th>
                  <th className="px-4 py-2">Drop-Off Reason</th>
                  <th className="px-4 py-2">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lostLeads.map((l) => (
                  <tr key={l.id}>
                    <td className="px-4 py-2.5 font-semibold text-slate-800">{l.childName} · {l.grade}</td>
                    <td className="px-4 py-2.5 text-slate-600">{l.parent} · {l.phone}</td>
                    <td className="px-4 py-2.5"><span className="rounded bg-rose-50 border border-rose-200 px-2 py-0.5 text-[11px] font-semibold text-rose-800">{l.lostReason || 'Not specified'}</span></td>
                    <td className="px-4 py-2.5">
                      <button onClick={() => onRestoreLead(l.id)} className="inline-flex items-center gap-1 text-indigo-700 font-semibold hover:underline"><RotateCcw className="h-3 w-3" /> Restore to Pipeline</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* + NEW ENQUIRY MODAL */}
      {showAdd && (
        <div role="dialog" aria-modal="true" aria-label="New Student Enquiry" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]" onClick={() => setShowAdd(false)}>
          <form onSubmit={handleSubmitNew} className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 bg-slate-50">
              <div>
                <h2 className="text-base font-bold text-slate-900">New Student Enquiry</h2>
                <p className="text-[11px] text-slate-500">Adds directly to pipeline & queues 30-sec WhatsApp brochure drip</p>
              </div>
              <button type="button" onClick={() => setShowAdd(false)} className="rounded p-1 hover:bg-slate-200"><X className="h-4 w-4" /></button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              {formErr && <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-rose-800 font-medium">{formErr}</div>}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Child's Full Name *</label>
                  <input value={childName} onChange={(e) => setChildName(e.target.value)} placeholder="e.g. Kabir Deshmukh" className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-indigo-600" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Applying For Grade *</label>
                  <select value={grade} onChange={(e) => setGrade(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white">
                    {GRADES.map((g) => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Parent / Guardian Name *</label>
                  <input value={parentName} onChange={(e) => setParentName(e.target.value)} placeholder="e.g. Sneha Deshmukh" className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-indigo-600" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Mobile Number (+91) *</label>
                  <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="9876543210" className="w-full rounded-lg border border-slate-300 px-3 py-2 tabular-nums outline-none focus:border-indigo-600" />
                </div>
              </div>

              {phoneMatchesExisting && (
                <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-emerald-900 font-medium">
                  ✓ Existing parent phone detected — will auto-tag <strong>Sibling Match</strong> for priority concession!
                </div>
              )}
              {duplicateLead && (
                <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-amber-900 flex items-center gap-1.5 font-medium">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" /> Active enquiry exists for {duplicateLead.childName} ({duplicateLead.stage}). Confirm before creating duplicate.
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Campus</label>
                  <select value={campus} onChange={(e) => setCampus(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white">
                    {CAMPUSES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Enquiry Source</label>
                  <select value={source} onChange={(e) => setSource(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white">
                    {SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Counsellor Note (Optional)</label>
                <textarea rows={2} value={initialNote} onChange={(e) => setInitialNote(e.target.value)} placeholder="e.g. Wants transport from Baner; asked about sibling discount." className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-indigo-600" />
              </div>
              <AttachmentPicker
                compact
                files={initialFiles}
                onChange={setInitialFiles}
                label="Attach enquiry docs (Birth cert / TC / marksheet)"
                sampleLabel="child-birth-cert.pdf"
              />
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
              <button type="button" onClick={() => setShowAdd(false)} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700">Cancel</button>
              <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-800">
                <Plus className="h-3.5 w-3.5" /> Add to Pipeline & Send WA Drip
              </button>
            </div>
          </form>
        </div>
      )}

      {/* LEAD MANAGEMENT DRAWER */}
      {selectedLead && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]" onClick={() => setSelectedLeadId(null)}>
          <div className="w-full max-w-md bg-white h-full shadow-2xl p-5 flex flex-col gap-4 overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-700">{selectedLead.id} · {selectedLead.stage}</p>
                <h2 className="text-base font-bold text-slate-900">{selectedLead.childName}</h2>
                <p className="text-xs text-slate-500">{selectedLead.grade} · {selectedLead.campus} · {selectedLead.parent} ({selectedLead.phone})</p>
              </div>
              <button onClick={() => setSelectedLeadId(null)} className="rounded p-1 hover:bg-slate-100"><X className="h-4 w-4" /></button>
            </div>

            <div className="rounded-lg bg-emerald-50/70 border border-emerald-200 p-3 text-xs space-y-1">
              <p className="font-semibold text-emerald-900 flex items-center gap-1.5"><MessageCircle className="h-3.5 w-3.5" /> Automated WhatsApp Drip Active</p>
              <p className="text-emerald-800">Brochure & campus map sent 28s after {selectedLead.source} enquiry.</p>
            </div>

            {/* Schedule Campus Tour */}
            {selectedLead.stage !== 'Enrolled' && selectedLead.stage !== 'Lost' && (
              <div className="rounded-lg border border-slate-200 p-3 space-y-2 text-xs">
                <p className="font-bold text-slate-800 flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5 text-indigo-600" /> Schedule / Reschedule Campus Tour</p>
                <div className="flex gap-2">
                  <input type="date" value={tourDate} onChange={(e) => setTourDate(e.target.value)} className="flex-1 rounded border border-slate-300 px-2 py-1.5" />
                  <select value={tourTime} onChange={(e) => setTourTime(e.target.value)} className="rounded border border-slate-300 px-2 py-1.5 bg-white">
                    {['9:30 AM', '10:30 AM', '11:30 AM', '2:30 PM', '3:30 PM', '5:00 PM', 'Sat 10:30 AM'].map((t) => <option key={t}>{t}</option>)}
                  </select>
                  <button onClick={() => onScheduleTour(selectedLead.id, `${tourDate}, ${tourTime}`)} className="rounded bg-indigo-700 px-3 py-1.5 font-semibold text-white hover:bg-indigo-800">Book</button>
                </div>
              </div>
            )}

            {/* Paperless KYC Checklist */}
            <div className="space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Paperless KYC Checklist</p>
              {[
                ['birth', 'Birth Certificate'],
                ['tc', 'Transfer Certificate (TC)'],
                ['marks', 'Previous Year Marksheet'],
              ].map(([docKey, label]) => {
                const st = selectedLead.kyc[docKey]
                const uploadedFile = selectedLead.kycFiles?.[docKey]
                return (
                  <div key={docKey} className="rounded-lg border border-slate-200 p-2.5 text-xs space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 font-medium text-slate-800"><FileCheck className="h-4 w-4 text-slate-400 shrink-0" /> {label}</span>
                      {st === 'verified' ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700"><CheckCircle2 className="h-3.5 w-3.5" /> Verified</span>
                      ) : st === 'na' ? (
                        <span className="text-slate-400">N/A</span>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <label className="cursor-pointer inline-flex items-center gap-1 rounded border border-indigo-200 bg-indigo-50 px-2 py-1 text-[10px] font-semibold text-indigo-800 hover:bg-indigo-100">
                            <Paperclip className="h-2.5 w-2.5" /> Upload
                            <input
                              type="file"
                              accept=".pdf,.png,.jpg,.jpeg,.webp"
                              className="hidden"
                              onChange={(e) => {
                                const f = e.target.files?.[0]
                                if (!f) return
                                onUpdateKyc(selectedLead.id, docKey, 'pending', {
                                  id: `kyc-${Date.now()}`,
                                  name: f.name,
                                  sizeKB: Math.round(f.size / 1024),
                                  type: f.type || '',
                                })
                                e.target.value = ''
                              }}
                            />
                          </label>
                          <button onClick={() => onUpdateKyc(selectedLead.id, docKey, 'reupload')} className="rounded border border-amber-300 bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-800">Re-upload</button>
                          <button onClick={() => onUpdateKyc(selectedLead.id, docKey, 'verified')} className="rounded bg-indigo-700 px-2 py-1 text-[10px] font-semibold text-white hover:bg-indigo-800">Verify</button>
                        </div>
                      )}
                    </div>
                    {uploadedFile && <AttachmentChips files={[uploadedFile]} compact />}
                  </div>
                )
              })}
            </div>

            {/* Call / Activity Log */}
            <div className="space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Activity & Call Notes</p>
              <div className="space-y-2">
                <textarea rows={2} value={noteInput} onChange={(e) => setNoteInput(e.target.value)} placeholder="Log parent call summary, fee quote discussed, or follow-up action..." className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs outline-none focus:border-indigo-600" />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <AttachmentPicker compact files={noteFiles} onChange={setNoteFiles} label="Attach quote / doc" />
                  <button
                    onClick={() => { if (!noteInput.trim() && noteFiles.length === 0) return; onAddLeadNote(selectedLead.id, noteInput.trim() || `Attached ${noteFiles.length} document(s)`, noteFiles); setNoteInput(''); setNoteFiles([]) }}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    <Send className="h-3 w-3" /> Log Note
                  </button>
                </div>
              </div>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {(selectedLead.notes || []).map((n, idx) => (
                  <div key={idx} className="rounded border border-slate-100 bg-slate-50 px-2.5 py-1.5 text-[11px] space-y-1">
                    <div><span className="font-semibold text-slate-400">{n.ts}</span> · <span className="text-slate-700">{n.text}</span></div>
                    {n.attachments && n.attachments.length > 0 && <AttachmentChips files={n.attachments} compact />}
                  </div>
                ))}
              </div>
            </div>

            {/* Primary & Secondary Footer Actions */}
            <div className="mt-auto space-y-2 pt-3 border-t border-slate-200">
              {selectedLead.stage !== 'Enrolled' && selectedLead.stage !== 'Lost' && (
                <>
                  <button onClick={() => { onEnrolLead(selectedLead.id); setSelectedLeadId(null) }} className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-700">
                    1-Click Enrol → Create Active Fee Ledger
                  </button>
                  {!showLostBox ? (
                    <div className="flex justify-between text-xs pt-1">
                      <button onClick={() => setShowLostBox(true)} className="text-rose-700 font-semibold hover:underline">Mark as Lost…</button>
                      <button onClick={() => { if (window.confirm(`Delete test lead ${selectedLead.childName}?`)) { onDeleteLead(selectedLead.id); setSelectedLeadId(null) } }} className="inline-flex items-center gap-1 text-slate-400 hover:text-rose-700"><Trash2 className="h-3 w-3" /> Delete test lead</button>
                    </div>
                  ) : (
                    <div className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 space-y-2 text-xs">
                      <select value={lostReason} onChange={(e) => setLostReason(e.target.value)} className="w-full rounded border border-rose-300 bg-white px-2 py-1.5">
                        {LOST_REASONS.map((r) => <option key={r}>{r}</option>)}
                      </select>
                      <div className="flex gap-2">
                        <button onClick={() => { onMarkLost(selectedLead.id, lostReason); setSelectedLeadId(null) }} className="flex-1 rounded bg-rose-700 py-1.5 font-semibold text-white">Confirm Lost</button>
                        <button onClick={() => setShowLostBox(false)} className="rounded border border-slate-300 bg-white px-3 py-1.5">Cancel</button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
