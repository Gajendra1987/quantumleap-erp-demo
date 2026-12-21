import React, { useState } from 'react'
import { Clock, CheckCircle2, AlertTriangle, ArrowRight, FileCheck, MessageCircle, X, Layers } from 'lucide-react'

const STAGES = ['New', 'Contacted', 'Tour Booked', 'Offered', 'Enrolled']

export default function CrmView({ state, onAdvanceLead, onEnrolLead, onVerifyKyc, onToggleCrmOnly, onNotify }) {
  const [selectedLeadId, setSelectedLeadId] = useState(null)
  const [view, setView] = useState('kanban')
  const selectedLead = state.leads.find((l) => l.id === selectedLeadId)

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Admissions & Growth CRM</h1>
          <p className="text-xs text-slate-500">Omnichannel lead capture · 30-sec WA drips · SLA timers · Paperless KYC</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onToggleCrmOnly}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${state.crmOnlyMode ? 'bg-amber-50 border-amber-300 text-amber-900' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}
          >
            <Layers className="h-3.5 w-3.5" /> {state.crmOnlyMode ? '₹19,999 Wedge Mode: ON' : 'Preview Standalone Wedge'}
          </button>
          <div className="flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
            <button onClick={() => setView('kanban')} className={`rounded px-2.5 py-1 font-medium ${view === 'kanban' ? 'bg-indigo-700 text-white' : 'text-slate-600'}`}>Board</button>
            <button onClick={() => setView('table')} className={`rounded px-2.5 py-1 font-medium ${view === 'table' ? 'bg-indigo-700 text-white' : 'text-slate-600'}`}>Table</button>
          </div>
        </div>
      </div>

      {state.crmOnlyMode && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900">
          <strong>Standalone ₹19,999 Wedge Mode active:</strong> Schools keep their legacy ERP untouched while capturing every enquiry in QuantumLeap — then flip one switch to go live on Full ERP in April!
        </div>
      )}

      {view === 'kanban' ? (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
          {STAGES.map((stage) => {
            const items = state.leads.filter((l) => l.stage === stage)
            return (
              <div key={stage} className="rounded-xl border border-slate-200 bg-slate-100/70 p-2.5 space-y-2.5 min-h-[260px]">
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-bold text-slate-800">{stage}</span>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-slate-600 border border-slate-200">{items.length}</span>
                </div>
                {items.map((l) => (
                  <div key={l.id} onClick={() => setSelectedLeadId(l.id)} className="cursor-pointer rounded-lg border border-slate-200 bg-white p-3 space-y-2 hover:border-indigo-400 transition shadow-2xs">
                    <div className="flex items-start justify-between gap-1">
                      <div>
                        <p className="text-xs font-bold text-slate-900">{l.childName}</p>
                        <p className="text-[11px] text-slate-500">{l.grade} · {l.campus}</p>
                      </div>
                      {l.slaOverdue && <span className="rounded bg-rose-50 border border-rose-200 px-1.5 py-0.5 text-[9px] font-bold text-rose-700 inline-flex items-center gap-0.5"><Clock className="h-2.5 w-2.5" /> SLA</span>}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700">{l.source}</span>
                      {l.siblingMatch && <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700">Sibling</span>}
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
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-2">Child / Grade</th>
                <th className="px-4 py-2">Parent & Phone</th>
                <th className="px-4 py-2">Source</th>
                <th className="px-4 py-2">Stage</th>
                <th className="px-4 py-2">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.leads.map((l) => (
                <tr key={l.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5 font-semibold text-slate-900">{l.childName} · {l.grade}</td>
                  <td className="px-4 py-2.5 text-slate-600">{l.parent} · {l.phone}</td>
                  <td className="px-4 py-2.5">{l.source}</td>
                  <td className="px-4 py-2.5 font-medium">{l.stage}</td>
                  <td className="px-4 py-2.5">
                    <button onClick={() => setSelectedLeadId(l.id)} className="text-indigo-700 font-semibold hover:underline">Review KYC</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* KYC Drawer */}
      {selectedLead && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]" onClick={() => setSelectedLeadId(null)}>
          <div className="w-full max-w-md bg-white h-full shadow-2xl p-5 flex flex-col gap-4 overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">{selectedLead.childName}</h2>
                <p className="text-xs text-slate-500">{selectedLead.grade} · {selectedLead.campus} · Parent: {selectedLead.parent}</p>
              </div>
              <button onClick={() => setSelectedLeadId(null)} className="rounded p-1 hover:bg-slate-100"><X className="h-4 w-4" /></button>
            </div>

            <div className="rounded-lg bg-emerald-50/70 border border-emerald-200 p-3 text-xs space-y-1">
              <p className="font-semibold text-emerald-900 flex items-center gap-1.5"><MessageCircle className="h-3.5 w-3.5" /> Automated WhatsApp Drip Active</p>
              <p className="text-emerald-800">Brochure & campus map sent 28s after {selectedLead.source} enquiry.</p>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Paperless KYC Checklist</p>
              {[
                ['birth', 'Birth Certificate'],
                ['tc', 'Transfer Certificate (TC)'],
                ['marks', 'Previous Year Marksheet'],
              ].map(([docKey, label]) => {
                const st = selectedLead.kyc[docKey]
                return (
                  <div key={docKey} className="flex items-center justify-between rounded-lg border border-slate-200 p-3 text-xs">
                    <span className="flex items-center gap-2 font-medium text-slate-800"><FileCheck className="h-4 w-4 text-slate-400" /> {label}</span>
                    {st === 'verified' ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700"><CheckCircle2 className="h-3.5 w-3.5" /> Verified</span>
                    ) : st === 'na' ? (
                      <span className="text-slate-400">N/A</span>
                    ) : (
                      <button onClick={() => onVerifyKyc(selectedLead.id, docKey)} className="rounded bg-indigo-700 px-2.5 py-1 font-semibold text-white hover:bg-indigo-800">
                        Verify Doc
                      </button>
                    )}
                  </div>
                )
              })}
            </div>

            {selectedLead.stage !== 'Enrolled' && (
              <button
                onClick={() => { onEnrolLead(selectedLead.id); setSelectedLeadId(null) }}
                className="mt-auto w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-700"
              >
                1-Click Enrol → Create Active Fee Ledger
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
