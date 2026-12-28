import { apiRequest } from './client'

/**
 * Contract-first client for Sprint 15 (Phase 3 — QLV2-80, QLV2-81, QLV2-82):
 * Enterprise SAML/OIDC SSO & Silo DB, Embedded NBFC Fee-EMI (MOCK-010), Explainable AI Risk & Paper Helper (MOCK-011).
 */
export const enterpriseAiApi = {
  getEnterpriseOverview: () => apiRequest('/api/v1/enterprise/overview'),
  upsertSso: (payload) => apiRequest('/api/v1/enterprise/sso', { method: 'PUT', body: payload }),
  upsertDbRouting: (payload) => apiRequest('/api/v1/enterprise/db-routing', { method: 'PUT', body: payload }),

  quoteEmi: (principalPaise, tenureMonths, annualRateBps = 1200) =>
    apiRequest(`/api/v1/fees/emi/quote?principalPaise=${principalPaise}&tenureMonths=${tenureMonths}&annualRateBps=${annualRateBps}`),
  applyEmi: (payload) => apiRequest('/api/v1/fees/emi/apply', { method: 'POST', body: payload }),

  getEarlyWarningRisks: () => apiRequest('/api/v1/ai/early-warning'),
  setAiRiskOptOut: (studentId, optedOut, reason) =>
    apiRequest(`/api/v1/ai/early-warning/opt-out/${encodeURIComponent(studentId)}`, { method: 'PUT', body: { optedOut, reason } }),
  generateQuestionPaper: (payload) => apiRequest('/api/v1/ai/assistants/question-paper', { method: 'POST', body: payload }),
}
