import { apiRequest } from './client'

/**
 * Contract-first client for Sprint 12 (Phase 2 Close / Full School OS Gate — QLV2-76 / WBS 8.8):
 * Library barcode circulation/fines, Hostel rooms/mess passes, Uniform/Book Vendor PO & GRN stock updates.
 * (RFID/biometric punches ingest server-to-server via HMAC-signed POST /api/v1/campus/webhooks/rfid.)
 */
export const campusModulesApi = {
  getOverview: () => apiRequest('/api/v1/campus/overview'),
  // Library
  addBook: (payload) => apiRequest('/api/v1/campus/library/books', { method: 'POST', body: payload }),
  issueBook: (payload) => apiRequest('/api/v1/campus/library/loans/issue', { method: 'POST', body: payload }),
  returnBook: (loanId, returnDate, finePerDayPaise = 500) =>
    apiRequest(`/api/v1/campus/library/loans/${encodeURIComponent(loanId)}/return`, {
      method: 'POST',
      body: { returnDate, finePerDayPaise },
    }),
  reserveBook: (payload) =>
    apiRequest('/api/v1/campus/library/reservations', { method: 'POST', body: payload }),
  cancelReservation: (id) =>
    apiRequest(`/api/v1/campus/library/reservations/${encodeURIComponent(id)}/cancel`, { method: 'POST' }),
  decideReservation: (id, approve, studentId = null) =>
    apiRequest(`/api/v1/campus/library/reservations/${encodeURIComponent(id)}/decision`, {
      method: 'POST',
      body: { approve, studentId },
    }),

  // Hostel
  createHostelRoom: (payload) => apiRequest('/api/v1/campus/hostel/rooms', { method: 'POST', body: payload }),
  allocateBed: (payload) => apiRequest('/api/v1/campus/hostel/allocations', { method: 'POST', body: payload }),
  vacateBed: (allocationId) =>
    apiRequest(`/api/v1/campus/hostel/allocations/${encodeURIComponent(allocationId)}/vacate`, { method: 'POST' }),

  // Store Vendors, POs & GRNs
  createVendor: (payload) => apiRequest('/api/v1/campus/store/vendors', { method: 'POST', body: payload }),
  createPo: (payload) => apiRequest('/api/v1/campus/store/purchase-orders', { method: 'POST', body: payload }),
  approvePo: (poId) =>
    apiRequest(`/api/v1/campus/store/purchase-orders/${encodeURIComponent(poId)}/approve`, { method: 'POST' }),
  postGrn: (poId, idempotencyKey, lines) =>
    apiRequest(`/api/v1/campus/store/purchase-orders/${encodeURIComponent(poId)}/grns`, {
      method: 'POST',
      body: { idempotencyKey, lines },
    }),

  // RFID / Biometric Device Registry
  registerRfidDevice: (payload) => apiRequest('/api/v1/campus/rfid/devices', { method: 'POST', body: payload }),
}
