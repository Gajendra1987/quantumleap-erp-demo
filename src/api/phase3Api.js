import { apiRequest } from './client'

/**
 * Contract-first client for Sprint 13 (Phase 3 — QLV2-77 & QLV2-78):
 * Multi-Branch Trustee Command Center (P&L, 90-day forecast, 2-approver Capex SoD, 7 PM WA digest)
 * and DPDP Act 2023 Consent / DPO / DSAR / 72-hr Breach Runbook Portal.
 */
export const phase3Api = {
  // Multi-Branch Trustee Command Center
  getCommandCenter: () => apiRequest('/api/v1/trust/command-center'),
  createCapex: (payload) => apiRequest('/api/v1/trust/capex', { method: 'POST', body: payload }),
  approveCapex: (id) => apiRequest(`/api/v1/trust/capex/${encodeURIComponent(id)}/approve`, { method: 'POST' }),
  rejectCapex: (id, reason = '') => apiRequest(`/api/v1/trust/capex/${encodeURIComponent(id)}/reject`, { method: 'POST', body: { reason } }),
  trigger7pmDigest: (digestDate, recipient, consentGranted = false) =>
    apiRequest('/api/v1/trust/digest/trigger', { method: 'POST', body: { digestDate, recipient, consentGranted } }),

  // DPDP Act 2023 Portal
  getDpdpOverview: () => apiRequest('/api/v1/dpdp/overview'),
  upsertDpo: (payload) => apiRequest('/api/v1/dpdp/dpo', { method: 'PUT', body: payload }),
  submitDsar: (payload) => apiRequest('/api/v1/dpdp/dsar', { method: 'POST', body: payload }),
  resolveDsar: (id, status, resolutionNote) =>
    apiRequest(`/api/v1/dpdp/dsar/${encodeURIComponent(id)}`, { method: 'PATCH', body: { status, resolutionNote } }),
  getStudentDataSummary: (studentId) =>
    apiRequest(`/api/v1/dpdp/students/${encodeURIComponent(studentId)}/data-summary`),
  reportBreach: (payload) => apiRequest('/api/v1/dpdp/breaches', { method: 'POST', body: payload }),
}
