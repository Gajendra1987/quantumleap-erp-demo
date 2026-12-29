import React, { useState, useEffect } from 'react'
import { Lock, Sparkles, CheckCircle2, ArrowUpRight } from 'lucide-react'
import { planApi } from '../../api/planApi'

const FEATURE_META = {
  CRM: { name: 'Admissions CRM Funnel', minPlan: 'GROWTH', summary: 'Capture enquiries, sibling detection, evening/Saturday tours, KYC verification & automated WhatsApp follow-ups. Upgrade from CRM Wedge with one switch.' },
  MIGRATION: { name: '48-Hr CSV Migration Studio', minPlan: 'GROWTH', summary: '15-sheet validated onboarding templates (Entab/Fedena/NextOS/Excel compatible) with dry-run checks and CWE-1236 formula protection.' },
  TALLY_XML: { name: 'Tally Prime XML Export', minPlan: 'GROWTH', summary: 'Export fee receipts, store GST invoices, and waiver credit notes straight to Tally Prime XML.' },
  STORE_GST: { name: 'Store & HSN GST Billing', minPlan: 'GROWTH', summary: 'Books, uniforms & stationery POS with HSN 4901 0% and 5%/12% CGST/SGST splits.' },
  PAYROLL: { name: 'Statutory Payroll & HR', minPlan: 'GROWTH', summary: 'Monthly payroll runs with EPF, ESI, PT, TDS (old/new regime), PDF payslips & NEFT payout advice.' },
  KPI_HUB: { name: '3-Horizon KPI Hub', minPlan: 'GROWTH', summary: 'Teacher My KPIs, My Classes KPIs, Principal walkthrough loops & cohort attendance/marks trends.' },
  NEP_HPC: { name: 'NEP 2020 HPC & Marks Grid', minPlan: 'GROWTH', summary: 'Dynamic multi-board grading scales (CBSE/ICSE/IB), marks grid & Holistic Progress Card PDFs.' },
  LIBRARY: { name: 'Library & Reservations', minPlan: 'GROWTH', summary: 'Book catalog, loans, overdue reminders, hold requests & waitlist queues.' },
  HOSTEL: { name: 'Hostel & Mess Management', minPlan: 'GROWTH', summary: 'Room occupancy, student bed allocations & mess pass records.' },
  MULTI_BRANCH: { name: 'Multi-Branch Trust Command', minPlan: 'ENTERPRISE', summary: 'Cross-campus P&L, waiver radar, 90-day cash-flow visibility & dual-approval Capex workflows.' },
  SSO: { name: 'SAML/OIDC SSO & Silo DB', minPlan: 'ENTERPRISE', summary: 'Enterprise identity federation and dedicated database routing.' },
  NBFC_EMI: { name: 'Embedded Fee-EMI Financing', minPlan: 'ENTERPRISE', summary: 'Consent-gated parent fee-EMI applications with NBFC partner workflow.' },
  AI_INSIGHTS: { name: 'Early-Warning AI & Analytics', minPlan: 'ENTERPRISE', summary: 'AI student risk signals, opt-out governance & question-paper blueprint helper.' },
}

export default function PlanUpgradeCard({ featureKey, planInfo, notify, fail }) {
  const meta = FEATURE_META[featureKey] || { name: featureKey, minPlan: 'GROWTH', summary: 'Unlock this module by upgrading your school subscription.' }
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [requests, setRequests] = useState([])

  useEffect(() => {
    planApi.listUpgradeRequests().then((rows) => setRequests(rows || [])).catch(() => {})
  }, [featureKey])

  const openForFeature = requests.find((r) => r.status === 'OPEN' && (r.featureKey === featureKey || r.targetPlanCode === meta.minPlan))

  const submit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const created = await planApi.requestUpgrade({
        featureKey,
        targetPlanCode: meta.minPlan,
        note: note.trim() || `Requesting ${meta.name} (${meta.minPlan})`,
      })
      setRequests((prev) => [{ ...created, featureKey, targetPlanCode: meta.minPlan, note }, ...prev])
      setNote('')
      notify?.(`Upgrade request sent for ${meta.name} (${meta.minPlan}). Our team will review it shortly.`)
    } catch (err) {
      fail?.(err)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-indigo-200 bg-white p-6 shadow-xs space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">
              {meta.minPlan} Plan Feature
            </p>
            <h2 className="text-lg font-bold text-slate-900">{meta.name}</h2>
          </div>
        </div>
        <span className="rounded-full bg-slate-100 border border-slate-200 px-2.5 py-1 text-[10px] font-bold text-slate-600">
          Current: {planInfo?.planDisplayName || planInfo?.planCode || 'Core'}
        </span>
      </div>

      <p className="text-xs leading-relaxed text-slate-600">{meta.summary}</p>

      {openForFeature ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900 flex items-start gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Upgrade request already submitted</p>
            <p className="text-emerald-800/80">Your request for <strong>{meta.minPlan}</strong> is in the QuantumLeap team&apos;s queue. Once approved, this module unlocks automatically within seconds.</p>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-3 pt-1">
          <label className="block text-[11px] font-semibold text-slate-700">
            Optional message for our onboarding team
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              maxLength={500}
              placeholder={`e.g. We would like to enable ${meta.name} from next month...`}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </label>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-800 disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {submitting ? 'Sending...' : `Request Upgrade to ${meta.minPlan}`}
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </form>
      )}
    </div>
  )
}
