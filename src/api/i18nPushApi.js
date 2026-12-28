import { apiRequest } from './client'

/**
 * Contract-first client for Sprint 14 (QLV2-79 & QLV2-83):
 * Vernacular i18n preferences/templates (EN/HI/MR/TA/TE/KN/GU) & Mobile Push Device Registry (MOCK-009).
 */
export const i18nPushApi = {
  listLanguages: () => apiRequest('/api/v1/i18n/languages'),
  getPreference: () => apiRequest('/api/v1/i18n/preference'),
  setPreference: (langCode) => apiRequest('/api/v1/i18n/preference', { method: 'PUT', body: { langCode } }),
  upsertTemplate: (payload) => apiRequest('/api/v1/i18n/templates', { method: 'PUT', body: payload }),
  renderTemplate: (code, lang = 'en') =>
    apiRequest(`/api/v1/i18n/templates/${encodeURIComponent(code)}/render?lang=${encodeURIComponent(lang)}`),

  listMyDevices: () => apiRequest('/api/v1/push/devices'),
  registerDevice: (payload) => apiRequest('/api/v1/push/devices', { method: 'POST', body: payload }),
  deactivateDevice: (id) => apiRequest(`/api/v1/push/devices/${encodeURIComponent(id)}/deactivate`, { method: 'POST' }),
  sendTestPush: (title, body) => apiRequest('/api/v1/push/send-test', { method: 'POST', body: { title, body } }),
}
