/**
 * Shared Indian K-12 formatting & fiscal-year utilities (QLV2-131 / Wave D).
 */
export function fmtINR(paise) {
  const num = Number(paise || 0)
  const hasPaise = Math.abs(Math.round(num) % 100) !== 0
  return `₹${(num / 100).toLocaleString('en-IN', {
    minimumFractionDigits: hasPaise ? 2 : 0,
    maximumFractionDigits: 2,
  })}`
}

export function maskPhone(phone) {
  if (!phone) return '—'
  const d = String(phone).replace(/\D/g, '')
  return d.length >= 4 ? `+91 ••••••${d.slice(-4)}` : '••••'
}

export function formatSectionLabel(label = '') {
  return String(label || '')
    .replace(/^Grade\s+Nursery([A-Z])$/i, 'Nursery $1')
    .replace(/^Grade\s+(LKG|UKG|KG)([A-Z])$/i, '$1 $2')
}

export function formatPrivacyCode(code = '') {
  return String(code || '').replace(/^DSAR-/i, 'PRV-')
}

export function cleanDisplayName(name = '') {
  return String(name || '').replace(/\s*\(Synthetic\)\s*/gi, '').trim()
}

/**
 * Returns the active Indian Financial Year (April 1 – March 31) dynamically for a given date.
 */
export function getCurrentIndianFY(date = new Date()) {
  const year = date.getFullYear()
  const month = date.getMonth() + 1 // 1..12
  const startYear = month >= 4 ? year : year - 1
  const endYearShort = String(startYear + 1).slice(-2)
  return {
    fyCode: `${startYear}-${endYearShort}`,
    fromDate: `${startYear}-04-01`,
    toDate: `${startYear + 1}-03-31`,
    currentMonth: `${year}-${String(month).padStart(2, '0')}`,
  }
}

/**
 * Natural Indian K-12 class ordering: Nursery -> LKG -> UKG -> 1A..12Z (fixes QLV2-146).
 */
export function sortSectionsNaturally(sections = []) {
  const rank = (lbl = '') => {
    const s = String(lbl).toUpperCase().trim()
    if (s.includes('NURSERY')) return -3
    if (s.includes('LKG')) return -2
    if (s.includes('UKG') || s.includes('KG')) return -1
    const m = s.match(/(\d+)/)
    return m ? Number(m[1]) : 99
  }
  return [...sections].sort((a, b) => {
    const ra = rank(a?.label || a)
    const rb = rank(b?.label || b)
    if (ra !== rb) return ra - rb
    return String(a?.label || a).localeCompare(String(b?.label || b))
  })
}

export const CRM_STAGE_ORDER = { NEW: 1, CONTACTED: 2, TOUR: 3, KYC: 4, ENROLLED: 5, LOST: 6 }

export const DEFAULT_TIME_ZONE = 'Asia/Kolkata'
export const DEFAULT_TZ_LABEL = 'IST'

/**
 * Formats an ISO timestamp in the school's active timezone with an explicit timezone label (QLV2-169).
 */
export function formatDateTimeWithTz(iso, timeZone = DEFAULT_TIME_ZONE, tzLabel = DEFAULT_TZ_LABEL) {
  if (!iso) return '—'
  try {
    const dt = new Date(iso)
    if (Number.isNaN(dt.getTime())) return String(iso)
    const formatted = dt.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      timeZone,
    })
    return `${formatted} ${tzLabel}`
  } catch {
    return String(iso)
  }
}

export function formatTimeRangeWithTz(range = '', tzLabel = DEFAULT_TZ_LABEL) {
  const s = String(range || '').trim()
  if (!s) return ''
  return s.toUpperCase().includes(tzLabel) ? s : `${s} ${tzLabel}`
}

export function localDateTimeIsoWithOffset(dateStr, hhmm = '10:00', offset = '+05:30') {
  if (!dateStr) return null
  return `${dateStr}T${hhmm}:00${offset}`
}

/**
 * Returns YYYY-MM-DD in Asia/Kolkata (IST) regardless of browser/UTC clock (QLV2-185).
 */
export function getTodayIstIso(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: DEFAULT_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)
  const y = parts.find((p) => p.type === 'year')?.value
  const m = parts.find((p) => p.type === 'month')?.value
  const d = parts.find((p) => p.type === 'day')?.value
  return `${y}-${m}-${d}`
}
