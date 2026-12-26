import { apiRequest } from './client'

/**
 * Contract-first client for Sprint 4 Double-Entry Fee Engine, HSN GST Store Cart & Waiver Maker-Checker.
 */
export const feesApi = {
  billStudent: (payload) => apiRequest('/api/v1/fees/bill', { method: 'POST', body: payload }),
  collectExemptFee: (payload) => apiRequest('/api/v1/fees/collect', { method: 'POST', body: payload }),
  collectStoreCart: (payload) => apiRequest('/api/v1/fees/store/sale', { method: 'POST', body: payload }),
  getStudentLedger: (studentId) => apiRequest(`/api/v1/fees/students/${studentId}/ledger`),
  requestWaiver: (studentId, amountPaise, reason) =>
    apiRequest('/api/v1/fees/waivers', { method: 'POST', body: { studentId, amountPaise, reason } }),
  decideWaiver: (id, approve, note) =>
    apiRequest(`/api/v1/fees/waivers/${id}/decision`, { method: 'POST', body: { approve, note } }),
  getTrialBalance: () => apiRequest('/api/v1/fees/trial-balance'),
  applyBusZoneDifferential: (studentId, newZoneCode, oldTariffPaise, newTariffPaise) =>
    apiRequest('/api/v1/fees/bus-zone-differential', {
      method: 'POST',
      body: { studentId, newZoneCode, oldTariffPaise, newTariffPaise },
    }),
}
