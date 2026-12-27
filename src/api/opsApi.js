import { apiRequest } from './client'

/**
 * Contract-first client for Sprint 10 (Phase 2 — QLV2-71..74):
 * Early-Pickup Gate OTP, Visitors, Transport GPS/FC Alerts, UDISE+ APAAR/PEN & RTE 12(1)(c) Claims.
 */
export const opsApi = {
  getOverview: () => apiRequest('/api/v1/ops/overview'),
  issueGatePass: (payload) => apiRequest('/api/v1/ops/gate-passes', { method: 'POST', body: payload }),
  verifyGatePass: (id, otp) => apiRequest(`/api/v1/ops/gate-passes/${encodeURIComponent(id)}/verify`, { method: 'POST', body: { otp } }),
  checkInVisitor: (payload) => apiRequest('/api/v1/ops/visitors', { method: 'POST', body: payload }),
  checkOutVisitor: (id) => apiRequest(`/api/v1/ops/visitors/${encodeURIComponent(id)}/check-out`, { method: 'POST' }),
  sendGpsPing: (payload) => apiRequest('/api/v1/ops/transport/gps-pings', { method: 'POST', body: payload }),
  raiseSafetyAlert: (routeId, message) => apiRequest(`/api/v1/ops/transport/routes/${encodeURIComponent(routeId)}/safety-alert`, { method: 'POST', body: { message } }),
  scanFcExpiry: (withinDays = 30) => apiRequest(`/api/v1/ops/transport/scan-fc-expiry?withinDays=${withinDays}`, { method: 'POST' }),
  updateUdise: (studentId, apaarId, penNo) => apiRequest(`/api/v1/ops/compliance/students/${encodeURIComponent(studentId)}/udise`, { method: 'PATCH', body: { apaarId, penNo } }),
  createRteClaim: (payload) => apiRequest('/api/v1/ops/compliance/rte-claims', { method: 'POST', body: payload }),
  advanceRteClaim: (id, status, portalRef) => apiRequest(`/api/v1/ops/compliance/rte-claims/${encodeURIComponent(id)}`, { method: 'PATCH', body: { status, portalRef } }),
}
