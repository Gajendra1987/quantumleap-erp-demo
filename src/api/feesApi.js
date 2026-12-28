import { apiRequest } from './client'

/**
 * Contract-first client for Sprint 4 Double-Entry Fee Engine, HSN GST Store Cart & Waiver Maker-Checker.
 */
export const feesApi = {
  getOverview: () => apiRequest('/api/v1/fees/overview'),
  billStudent: (payload) => apiRequest('/api/v1/fees/bill', { method: 'POST', body: payload }),
  collectExemptFee: (payload, idempotencyKey) => apiRequest('/api/v1/fees/collect', {
    method: 'POST', body: payload, headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined,
  }),
  collectStoreCart: (payload, idempotencyKey) => apiRequest('/api/v1/fees/store/sale', {
    method: 'POST', body: payload, headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined,
  }),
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
  cancelReceipt: (receiptNo, reason, idempotencyKey) =>
    apiRequest(`/api/v1/fees/receipts/${encodeURIComponent(receiptNo)}/cancel`, {
      method: 'POST', body: { reason }, headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined,
    }),
  bounceCheque: (receiptNo, reason, bounceFeePaise = 50000, idempotencyKey) =>
    apiRequest(`/api/v1/fees/receipts/${encodeURIComponent(receiptNo)}/bounce`, {
      method: 'POST',
      body: { bounceFeePaise, reason },
      headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined,
    }),
  getPrintableReceiptPath: (receiptNo, format = 'a4') =>
    `/api/v1/fees/receipts/${encodeURIComponent(receiptNo)}/print?format=${encodeURIComponent(format)}`,
  getTallyXmlPath: (from, to) => `/api/v1/fees/exports/tally-xml?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
  getReceiptsCsvPath: (from, to) => `/api/v1/fees/exports/receipts-csv?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
}
