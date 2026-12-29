import { apiRequest } from './client'

/**
 * Contract-first client for Sprint 6 (April Pilot Gate):
 * Rich Diary/Circulars, Leaves, Parent Super-App Summary, DPDP Consents, Scoped Outbox & Search.
 */
export const portalApi = {
  listDiary: () => apiRequest('/api/v1/diary'),
  createDiary: (payload) => apiRequest('/api/v1/diary', { method: 'POST', body: payload }),
  ackDiary: (id, studentId) => apiRequest(`/api/v1/diary/${id}/ack`, { method: 'POST', body: { studentId } }),

  listLeaves: () => apiRequest('/api/v1/leaves'),
  submitLeave: (payload) => apiRequest('/api/v1/leaves', { method: 'POST', body: payload }),
  decideLeave: (id, approve) => apiRequest(`/api/v1/leaves/${id}/decision`, { method: 'POST', body: { approve } }),

  getParentSummary: () => apiRequest('/api/v1/parent/summary'),
  getParentReceipts: () => apiRequest('/api/v1/parent/receipts'),
  getPaymentInfo: () => apiRequest('/api/v1/parent/payment-info'),
  testCheckout: (payload) => apiRequest('/api/v1/parent/payments/test-checkout', { method: 'POST', body: payload }),
  getSchoolLife: () => apiRequest('/api/v1/parent/school-life'),
  getMarksheetDetail: (studentId, termId = '') =>
    apiRequest(`/api/v1/parent/children/${studentId}/marksheet-detail${termId ? `?termId=${encodeURIComponent(termId)}` : ''}`),
  setConsent: (studentId, purpose, granted) =>
    apiRequest('/api/v1/notify/consents', { method: 'PUT', body: { studentId, purpose, granted } }),
  listOutbox: () => apiRequest('/api/v1/notify/outbox'),
  searchStudents: (q) => apiRequest(`/api/v1/search?q=${encodeURIComponent(q)}`),
}
