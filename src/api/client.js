/**
 * Contract-first API client for quantumleap-backend (SEOM Gate 2 — Thin Vertical Slice #1).
 * When VITE_DEMO_MODE === 'false', real JWT + HttpOnly refresh cookie + REST endpoints are used.
 * When VITE_DEMO_MODE is unset or 'true' (GitHub Pages sales sandbox), local mock state runs cleanly.
 */
export const IS_DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true'
export const API_BASE = import.meta.env.VITE_API_BASE_URL ?? ''

let accessToken = null
let inflightRefresh = null

export function setAccessToken(token) {
  accessToken = token || null
}

export function getAccessToken() {
  return accessToken
}

async function parseResponseSafe(res) {
  const text = await res.text()
  if (!text) return null
  const ct = (res.headers.get('content-type') || '').toLowerCase()
  if (ct.includes('json') || text.trim().startsWith('{') || text.trim().startsWith('[')) {
    try {
      return JSON.parse(text)
    } catch {
      return null
    }
  }
  return null
}

export async function apiRequest(path, { method = 'GET', body, headers: extraHeaders, signal, retryOn401 = true } = {}) {
  const headers = { 'Content-Type': 'application/json', ...(extraHeaders || {}) }
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    signal,
    credentials: 'include', // Sends HttpOnly SameSite=Strict refresh cookie
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  if (res.status === 401 && retryOn401 && path !== '/api/v1/auth/refresh' && path !== '/api/v1/auth/staff/login') {
    const refreshed = await tryRefreshSession()
    if (refreshed) {
      return apiRequest(path, { method, body, headers: extraHeaders, signal, retryOn401: false })
    }
  }

  const payload = await parseResponseSafe(res)
  if (!res.ok) {
    const err = new Error(payload?.detail || payload?.title || `Request failed (${res.status})`)
    err.status = res.status
    err.problem = payload
    throw err
  }
  return payload
}

export async function apiDownloadFile(path, fallbackName = 'export.csv', retryOn401 = true) {
  const headers = {}
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`
  const res = await fetch(`${API_BASE}${path}`, { method: 'GET', headers, credentials: 'include' })
  if (res.status === 401 && retryOn401) {
    const refreshed = await tryRefreshSession()
    if (refreshed) return apiDownloadFile(path, fallbackName, false)
  }
  if (!res.ok) {
    const payload = await parseResponseSafe(res)
    const err = new Error(payload?.detail || payload?.title || `Download failed (${res.status})`)
    err.status = res.status
    throw err
  }
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fallbackName
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return { size: blob.size, rows: res.headers.get('X-Export-Row-Count') }
}

export async function tryRefreshSession() {
  try {
    if (localStorage.getItem('ql_has_session') !== '1') return null
  } catch {
    return null
  }
  if (inflightRefresh) return inflightRefresh
  inflightRefresh = (async () => {
    try {
      const data = await apiRequest('/api/v1/auth/refresh', { method: 'POST', retryOn401: false })
      if (data?.accessToken) {
        setAccessToken(data.accessToken)
        try { localStorage.setItem('ql_has_session', '1') } catch {}
        return data
      }
      try { localStorage.removeItem('ql_has_session') } catch {}
    } catch {
      setAccessToken(null)
      try { localStorage.removeItem('ql_has_session') } catch {}
    } finally {
      inflightRefresh = null
    }
    return null
  })()
  return inflightRefresh
}

const markSessionHint = (res) => {
  if (res?.accessToken) {
    try { localStorage.setItem('ql_has_session', '1') } catch {}
    try { if (typeof window !== 'undefined' && 'BroadcastChannel' in window) new window.BroadcastChannel('ql_auth').postMessage({ type: 'LOGIN', userId: res?.user?.id || null }) } catch {}
  }
  return res
}

export const authApi = {
  staffLogin: (tenantCode, email, password, totpCode) =>
    apiRequest('/api/v1/auth/staff/login', {
      method: 'POST',
      body: { tenantCode, email, password, totpCode: totpCode || undefined },
      retryOn401: false,
    }).then(markSessionHint),
  requestParentOtp: (tenantCode, phone) =>
    apiRequest('/api/v1/auth/parent/otp/request', { method: 'POST', body: { tenantCode, phone }, retryOn401: false }),
  verifyParentOtp: (tenantCode, phone, otp) =>
    apiRequest('/api/v1/auth/parent/otp/verify', { method: 'POST', body: { tenantCode, phone, otp }, retryOn401: false }).then(markSessionHint),
  logout: () => apiRequest('/api/v1/auth/logout', { method: 'POST', retryOn401: false }).finally(() => {
    setAccessToken(null)
    try { localStorage.removeItem('ql_has_session') } catch {}
    try { if (typeof window !== 'undefined' && 'BroadcastChannel' in window) new window.BroadcastChannel('ql_auth').postMessage({ type: 'LOGOUT' }) } catch {}
  }),
  me: () => apiRequest('/api/v1/auth/me'),
}

export const attendanceApi = {
  listClasses: () => apiRequest('/api/v1/attendance/classes'),
  getRoster: (sectionId, date) =>
    apiRequest(`/api/v1/attendance/classes/${sectionId}/roster${date ? `?date=${encodeURIComponent(date)}` : ''}`),
  submitRollCall: (sectionId, date, items) =>
    apiRequest(`/api/v1/attendance/classes/${sectionId}/roll-call`, { method: 'PUT', body: { date, items } }),
  listStudentsMini: () => apiRequest('/api/v1/attendance/students-mini'),
  myChildren: () => apiRequest('/api/v1/attendance/parent/my-children'),
}
