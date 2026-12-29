import { apiRequest } from './client'

/**
 * Contract-first client for Sprint 9 (Phase 2 — QLV2-64, 65, 66, 69, 70):
 * Statutory Payroll, Binary Payslip PDFs, NEFT Advice, Form 24Q, 3-Horizon KPIs, Timetable & Auto-Sub, Principal Loops.
 */
export const sprint9Api = {
  // Payroll & Exports (QLV2-69, QLV2-70)
  listPayrollRuns: () => apiRequest('/api/v1/payroll/runs'),
  createPayrollRun: (fyCode, monthYear) => apiRequest('/api/v1/payroll/runs', { method: 'POST', body: { fyCode, monthYear } }),
  lockPayrollRun: (runId) => apiRequest(`/api/v1/payroll/runs/${encodeURIComponent(runId)}/lock`, { method: 'POST' }),
  listPayrollLines: (runId) => apiRequest(`/api/v1/payroll/runs/${encodeURIComponent(runId)}/lines`),
  getPayslipPdfUrl: (lineId) => `/api/v1/payroll/lines/${encodeURIComponent(lineId)}/payslip.pdf`,
  getNeftAdviceUrl: (runId) => `/api/v1/payroll/runs/${encodeURIComponent(runId)}/neft-advice.csv`,
  getForm24QUrl: (runId) => `/api/v1/payroll/runs/${encodeURIComponent(runId)}/form-24q.csv`,

  // 3-Horizon KPIs (QLV2-64, QLV2-171, QLV2-172)
  getTeacherKpi: (teacherId) => apiRequest(`/api/v1/kpis/teachers/${encodeURIComponent(teacherId)}`),
  getSectionStudentKpis: (sectionId) => apiRequest(`/api/v1/kpis/sections/${encodeURIComponent(sectionId)}/students`),
  getMyClassesStudentKpis: () => apiRequest('/api/v1/kpis/my-classes/students'),
  sendStudentCheckIn: (studentId, horizon = 'MEDIUM') =>
    apiRequest(`/api/v1/kpis/students/${encodeURIComponent(studentId)}/check-in`, { method: 'POST', body: { horizon } }),
  addKpiGoal: (payload) => apiRequest('/api/v1/kpis/goals', { method: 'POST', body: payload }),
  toggleKpiGoal: (goalId, completed) => apiRequest(`/api/v1/kpis/goals/${encodeURIComponent(goalId)}`, { method: 'PATCH', body: { completed } }),

  // Timetable & Clash-Free Auto-Substitution (QLV2-65, QLV2-170)
  saveTimetableSlot: (payload) => apiRequest('/api/v1/timetable/slots', { method: 'PUT', body: payload }),
  saveWeekTimetableSlot: (payload) => apiRequest('/api/v1/timetable/week-slots', { method: 'PUT', body: payload }),
  copyWeekTimetable: (payload) => apiRequest('/api/v1/timetable/copy-week', { method: 'POST', body: payload }),
  listSectionTimetable: (sectionId, weekStart = '') =>
    apiRequest(`/api/v1/timetable/sections/${encodeURIComponent(sectionId)}${weekStart ? `?weekStart=${encodeURIComponent(weekStart)}` : ''}`),
  findFreeSubstitutes: (date, day, periodNo, absentTeacherId, sectionId = '', subjectId = '') => {
    const params = new URLSearchParams({ date, day, periodNo: String(periodNo), absentTeacherId })
    if (sectionId) params.set('sectionId', sectionId)
    if (subjectId) params.set('subjectId', subjectId)
    return apiRequest(`/api/v1/timetable/substitutes/free?${params.toString()}`)
  },
  autoAssignSubstitution: (payload) => apiRequest('/api/v1/timetable/substitutions/auto-assign', { method: 'POST', body: payload }),

  // Principal Loops (QLV2-66)
  listTeachers: () => apiRequest('/api/v1/principal/teachers'),
  getLoopsOverview: () => apiRequest('/api/v1/principal/loops-overview'),
  addObservation: (payload) => apiRequest('/api/v1/principal/observations', { method: 'POST', body: payload }),
  listObservations: () => apiRequest('/api/v1/principal/observations'),
  createPtmSlot: (payload) => apiRequest('/api/v1/principal/ptm-slots', { method: 'POST', body: payload }),
  bookPtmSlot: (slotId, studentId, notes) => apiRequest(`/api/v1/ptm-slots/${encodeURIComponent(slotId)}/book`, { method: 'POST', body: { studentId, notes } }),
  addCalendarEvent: (payload) => apiRequest('/api/v1/principal/calendar', { method: 'POST', body: payload }),
  addActionItem: (payload) => apiRequest('/api/v1/principal/actions', { method: 'POST', body: payload }),
  toggleActionItem: (id, completed) => apiRequest(`/api/v1/principal/actions/${encodeURIComponent(id)}`, { method: 'PATCH', body: { completed } }),
}
