import { apiRequest } from './client'

/**
 * Contract-first client for Sprint 2 Setup Masters (8 unified tabs + SoD enforcement).
 */
export const setupApi = {
  listCampuses: () => apiRequest('/api/v1/setup/campuses'),
  saveCampus: (payload) => apiRequest('/api/v1/setup/campuses', { method: 'POST', body: payload }),

  listSubjects: () => apiRequest('/api/v1/setup/subjects'),
  createSubject: (payload) => apiRequest('/api/v1/setup/subjects', { method: 'POST', body: payload }),
  deactivateSection: (id) => apiRequest(`/api/v1/setup/sections/${id}/deactivate`, { method: 'PATCH' }),

  listFeeHeads: () => apiRequest('/api/v1/setup/fee-heads'),
  createFeeHead: (payload) => apiRequest('/api/v1/setup/fee-heads', { method: 'POST', body: payload }),
  listBusZones: () => apiRequest('/api/v1/setup/bus-zones'),
  createBusZone: (payload) => apiRequest('/api/v1/setup/bus-zones', { method: 'POST', body: payload }),
  updateBusZone: (id, payload) => apiRequest(`/api/v1/setup/bus-zones/${encodeURIComponent(id)}`, { method: 'PATCH', body: payload }),

  listRoutes: () => apiRequest('/api/v1/setup/routes'),
  createRoute: (payload) => apiRequest('/api/v1/setup/routes', { method: 'POST', body: payload }),
  updateRoute: (id, payload) => apiRequest(`/api/v1/setup/routes/${encodeURIComponent(id)}`, { method: 'PATCH', body: payload }),
  deactivateRoute: (id) => apiRequest(`/api/v1/setup/routes/${id}/deactivate`, { method: 'PATCH' }),

  listStaff: () => apiRequest('/api/v1/setup/staff'),
  createStaff: (payload) => apiRequest('/api/v1/setup/staff', { method: 'POST', body: payload }),
  updateStaff: (id, payload) => apiRequest(`/api/v1/setup/staff/${encodeURIComponent(id)}`, { method: 'PATCH', body: payload }),
  deactivateStaff: (id) => apiRequest(`/api/v1/setup/staff/${encodeURIComponent(id)}/deactivate`, { method: 'PATCH' }),

  listStoreSkus: () => apiRequest('/api/v1/setup/store-skus'),
  createStoreSku: (payload) => apiRequest('/api/v1/setup/store-skus', { method: 'POST', body: payload }),

  listExamTerms: () => apiRequest('/api/v1/setup/exam-terms'),
  createExamTerm: (payload) => apiRequest('/api/v1/setup/exam-terms', { method: 'POST', body: payload }),
  updateExamTerm: (id, payload) => apiRequest(`/api/v1/setup/exam-terms/${encodeURIComponent(id)}`, { method: 'PATCH', body: payload }),
  deactivateExamTerm: (id) => apiRequest(`/api/v1/setup/exam-terms/${encodeURIComponent(id)}/deactivate`, { method: 'PATCH' }),
  setTermLock: (id, locked) => apiRequest(`/api/v1/setup/exam-terms/${id}/lock`, { method: 'PATCH', body: { locked } }),
  listGradingScales: () => apiRequest('/api/v1/setup/grading-scales'),
  upsertGradingScale: (payload) => apiRequest('/api/v1/setup/grading-scales', { method: 'PUT', body: payload }),

  listUsers: () => apiRequest('/api/v1/setup/users'),
  createUser: (payload) => apiRequest('/api/v1/setup/users', { method: 'POST', body: payload }),
  updateUserRole: (id, roleCode) => apiRequest(`/api/v1/setup/users/${encodeURIComponent(id)}/role`, { method: 'PATCH', body: { roleCode } }),
  setUserActive: (id, active) => apiRequest(`/api/v1/setup/users/${id}/active`, { method: 'PATCH', body: { active } }),
}
