import { apiRequest } from './client'

/**
 * Contract-first client for Sprint 11 (QLV2-75): 48-Hour AI CSV Migration Studio (10k+ rows).
 */
export const migrationApi = {
  listBatches: () => apiRequest('/api/v1/migrations/batches'),
  dryRunCsv: (payload) => apiRequest('/api/v1/migrations/csv/dry-run', { method: 'POST', body: payload }),
  commitBatch: (batchId, queueWaLaunchBlast = false) =>
    apiRequest(`/api/v1/migrations/${encodeURIComponent(batchId)}/commit`, { method: 'POST', body: { queueWaLaunchBlast } }),
  rollbackBatch: (batchId, reason) =>
    apiRequest(`/api/v1/migrations/${encodeURIComponent(batchId)}/rollback`, { method: 'POST', body: { reason } }),
}
