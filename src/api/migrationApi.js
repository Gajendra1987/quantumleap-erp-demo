import { apiRequest } from './client'

/**
 * Contract-first client for Sprint 11 (QLV2-75) & Sprint Fix 7 (QLV2-178):
 * 48-Hour Multi-Master CSV Migration Studio (all 15 onboarding sheets 00–14).
 */
export const migrationApi = {
  listBatches: () => apiRequest('/api/v1/migrations/batches'),
  getChecklist: () => apiRequest('/api/v1/migrations/checklist'),
  getTemplateUrl: (entityType) => `/api/v1/migrations/templates/${encodeURIComponent(entityType)}.csv`,
  dryRunCsv: (payload) => apiRequest('/api/v1/migrations/csv/dry-run', { method: 'POST', body: payload }),
  commitBatch: (batchId, queueWaLaunchBlast = false) =>
    apiRequest(`/api/v1/migrations/${encodeURIComponent(batchId)}/commit`, { method: 'POST', body: { queueWaLaunchBlast } }),
  rollbackBatch: (batchId, reason) =>
    apiRequest(`/api/v1/migrations/${encodeURIComponent(batchId)}/rollback`, { method: 'POST', body: { reason } }),
  masterDryRun: (payload) => apiRequest('/api/v1/migrations/master/dry-run', { method: 'POST', body: payload }),
  masterCommit: (batchId) => apiRequest(`/api/v1/migrations/master/${encodeURIComponent(batchId)}/commit`, { method: 'POST' }),
}
