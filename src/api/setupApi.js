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

  listRoutes: () => apiRequest('/api/v1/setup/routes'),
  createRoute: (payload) => apiRequest('/api/v1/setup/routes', { method: 'POST', body: payload }),
  deactivateRoute: (id) => apiRequest(`/api/v1/setup/routes/${id}/deactivate`, { method: 'PATCH' }),

  listStaff: () => apiRequest('/api/v1/setup/staff'),
  createStaff: (payload) => apiRequest('/api/v1/setup/staff', { method: 'POST', body: payload }),

  listStoreSkus: () => apiRequest('/api/v1/setup/store-skus'),
  createStoreSku: (payload) => apiRequest('/api/v1/setup/store-skus', { method: 'POST', body: payload }),

  listExamTerms: () => apiRequest('/api/v1/setup/exam-terms'),
  setTermLock: (id, locked) => apiRequest(`/api/v1/setup/exam-terms/${id}/lock`, { method: 'PATCH', body: { locked } }),

  listUsers: () => apiRequest('/api/v1/setup/users'),
  setUserActive: (id, active) => apiRequest(`/api/v1/setup/users/${id}/active`, { method: 'PATCH', body: { active } }),
}
