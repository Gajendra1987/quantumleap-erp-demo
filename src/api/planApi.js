import { apiRequest } from './client'

export const planApi = {
  getCurrent: () => apiRequest('/api/v1/plan/current'),
  listUpgradeRequests: () => apiRequest('/api/v1/plan/upgrade-requests'),
  requestUpgrade: (body) => apiRequest('/api/v1/plan/upgrade-requests', { method: 'POST', body }),
}
