import { apiRequest } from './client'

/**
 * Contract-first client for Sprint 3 SIS & Admissions CRM + Wedge Flag.
 */
export const crmApi = {
  listSections: () => apiRequest('/api/v1/crm/sections'),
  listLeads: (stage) => apiRequest(`/api/v1/crm/leads${stage ? `?stage=${encodeURIComponent(stage)}` : ''}`),
  createLead: (payload) => apiRequest('/api/v1/crm/leads', { method: 'POST', body: payload }),
  updateKyc: (id, kycStatusJson, siblingVerified) =>
    apiRequest(`/api/v1/crm/leads/${id}/kyc`, { method: 'PATCH', body: { kycStatusJson, siblingVerified } }),
  updateStage: (id, stage, lostReason = '') =>
    apiRequest(`/api/v1/crm/leads/${id}/stage`, { method: 'PATCH', body: { stage, lostReason } }),
  bookTour: (payload) => apiRequest('/api/v1/crm/tours', { method: 'POST', body: payload }),
  enrolLead: (id, sectionId) => apiRequest(`/api/v1/crm/leads/${id}/enrol`, { method: 'POST', body: { sectionId } }),
  getFunnel: () => apiRequest('/api/v1/crm/funnel'),
  setWedgeMode: (crmOnlyMode) => apiRequest('/api/v1/crm/wedge-mode', { method: 'PATCH', body: { crmOnlyMode } }),
}
