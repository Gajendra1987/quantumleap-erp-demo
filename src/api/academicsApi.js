import { apiRequest } from './client'

/**
 * Contract-first client for Sprint 7 (Phase 2 — QLV2-60, 61, 68):
 * Academic-Year Rollover State Machine, Dynamic Subject Marks Grid & Server Term Locking,
 * and CBSE / ICSE / IB Grading Engine & Register Export.
 */
export const academicsApi = {
  // Academic Years & Rollover State Machine (QLV2-68)
  listAcademicYears: () => apiRequest('/api/v1/academic-years'),
  createAcademicYear: (payload) => apiRequest('/api/v1/academic-years', { method: 'POST', body: payload }),
  activateAcademicYear: (id) => apiRequest(`/api/v1/academic-years/${id}/activate`, { method: 'POST' }),
  previewRollover: (payload) => apiRequest('/api/v1/academic-years/rollover/preview', { method: 'POST', body: payload }),
  commitRollover: (payload) => apiRequest('/api/v1/academic-years/rollover/commit', { method: 'POST', body: payload }),
  rollbackRollover: (runId, reason) =>
    apiRequest(`/api/v1/academic-years/rollover/${runId}/rollback`, { method: 'POST', body: { reason } }),

  // Dynamic Subject Marks Grid & Server Term Locking (QLV2-60)
  getMarksGrid: (termId, subjectId, sectionId) =>
    apiRequest(`/api/v1/marks/grid?termId=${encodeURIComponent(termId)}&subjectId=${encodeURIComponent(subjectId)}&sectionId=${encodeURIComponent(sectionId)}`),
  upsertMarks: (payload) => apiRequest('/api/v1/marks/grid', { method: 'PUT', body: payload }),
  lockTerm: (termId) => apiRequest(`/api/v1/marks/terms/${termId}/lock`, { method: 'POST' }),
  unlockTerm: (termId, reason) =>
    apiRequest(`/api/v1/marks/terms/${termId}/unlock`, { method: 'POST', body: { reason } }),

  // CBSE / ICSE / IB Grading Engine & Register (QLV2-61)
  getGradingScale: (board) => apiRequest(`/api/v1/reports/grading-scales/${encodeURIComponent(board)}`),
  getRegister: (sectionId, termId, board) => {
    const qs = new URLSearchParams({ sectionId, termId, ...(board ? { board } : {}) })
    return apiRequest(`/api/v1/reports/register?${qs.toString()}`)
  },
  getRegisterCsvUrl: (sectionId, termId, board) => {
    const qs = new URLSearchParams({ sectionId, termId, ...(board ? { board } : {}) })
    return `/api/v1/reports/register.csv?${qs.toString()}`
  },
  getParentChildMarksheet: (studentId, termId) =>
    apiRequest(`/api/v1/parent/children/${encodeURIComponent(studentId)}/marksheet?termId=${encodeURIComponent(termId)}`),
}
