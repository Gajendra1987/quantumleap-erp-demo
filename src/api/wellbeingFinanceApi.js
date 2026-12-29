import { apiRequest } from './client'

/**
 * Customer-Feedback Remediation API Client (V20):
 * - QLV2-138: Confidential Student Wellbeing & Discipline Cases
 * - QLV2-145: Operating Expense Vouchers (Maker-Checker SoD) & Advance Refunds
 * - QLV2-141: Principal 8:30 AM Morning Cockpit
 */
export const wellbeingFinanceApi = {
  // Student Wellbeing & Discipline
  listWellbeingCases: () => apiRequest('/api/v1/wellbeing/cases'),
  createWellbeingCase: (payload) => apiRequest('/api/v1/wellbeing/cases', { method: 'POST', body: payload }),
  updateWellbeingStatus: (id, status) =>
    apiRequest(`/api/v1/wellbeing/cases/${id}/status`, { method: 'PATCH', body: { status } }),

  // Operating Expense Vouchers & Student Advance Refunds
  listExpenses: () => apiRequest('/api/v1/finance/expenses'),
  createExpense: (payload) => apiRequest('/api/v1/finance/expenses', { method: 'POST', body: payload }),
  approveExpense: (id) => apiRequest(`/api/v1/finance/expenses/${id}/approve`, { method: 'POST' }),
  listRefunds: () => apiRequest('/api/v1/finance/refunds'),
  createRefund: (payload) => apiRequest('/api/v1/finance/refunds', { method: 'POST', body: payload }),

  // Principal 8:30 AM Morning Cockpit & Campus-Wide At-Risk / Coaching Overview
  getMorningCockpit: () => apiRequest('/api/v1/principal/morning-cockpit'),
  getAtRiskOverview: () => apiRequest('/api/v1/principal/at-risk-overview'),

  // 1:1 Teacher <-> Parent Direct Messages (Quiet Hours, zero phone exposure)
  listMessageContacts: () => apiRequest('/api/v1/messages/contacts'),
  listMessages: (peerUserId = '') =>
    apiRequest(`/api/v1/messages${peerUserId ? `?peerUserId=${encodeURIComponent(peerUserId)}` : ''}`),
  sendMessage: (payload) => apiRequest('/api/v1/messages', { method: 'POST', body: payload }),
}
