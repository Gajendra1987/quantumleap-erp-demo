// White-label dynamic theme engine (Tailwind v4 CSS custom properties)

export const BRAND_PRESETS = [
  { id: 'quantum-indigo', schoolName: 'Vidya Education Trust', tagline: 'CBSE · ICSE · IB Group', crest: 'QL', affiliation: 'CBSE #1130482 · Pune', primary: '#3730A3', label: 'Trust Indigo' },
  { id: 'royal-emerald', schoolName: 'Emerald Valley Academy', tagline: 'Global K-12 Learning', crest: 'EV', affiliation: 'CBSE #1130914 · Bengaluru', primary: '#047857', label: 'Royal Emerald' },
  { id: 'maroon-heritage', schoolName: 'Heritage Public School', tagline: 'Est. 1984 · Excellence', crest: 'HP', affiliation: 'CISCE #MA148 · Mumbai', primary: '#881337', label: 'Heritage Maroon' },
  { id: 'oxford-navy', schoolName: 'National Scholars High', tagline: 'Empowering Young Minds', crest: 'NS', affiliation: 'CBSE #2130445 · Jaipur', primary: '#1E3A8A', label: 'Oxford Navy' },
  { id: 'saffron-vidya', schoolName: 'Saraswati Vidya Mandir', tagline: 'Values & Innovation', crest: 'SV', affiliation: 'CBSE #1030712 · Indore', primary: '#B45309', label: 'Vidya Amber' },
  { id: 'teal-horizon', schoolName: 'Horizon IB World School', tagline: 'Inquiry · Action · Impact', crest: 'HZ', affiliation: 'IB World #061842 · Hyderabad', primary: '#0F766E', label: 'Horizon Teal' },
]

export const DEFAULT_BRAND = BRAND_PRESETS[0]

function hexToRgb(hex) {
  const clean = (hex || '#3730A3').replace('#', '')
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean
  const num = parseInt(full, 16)
  if (Number.isNaN(num)) return { r: 55, g: 48, b: 163 }
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 }
}

function mixHex(hex, targetRgb, weight) {
  const c = hexToRgb(hex)
  const r = Math.round(c.r + (targetRgb.r - c.r) * weight)
  const g = Math.round(c.g + (targetRgb.g - c.g) * weight)
  const b = Math.round(c.b + (targetRgb.b - c.b) * weight)
  return `#${[r, g, b].map((x) => Math.max(0, Math.min(255, x)).toString(16).padStart(2, '0')).join('')}`
}

function relLuminance(hex) {
  const { r, g, b } = hexToRgb(hex)
  const chan = [r, g, b].map((v) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * chan[0] + 0.7152 * chan[1] + 0.0722 * chan[2]
}

export function contrastRatio(hexA, hexB = '#FFFFFF') {
  const l1 = relLuminance(hexA)
  const l2 = relLuminance(hexB)
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  return (lighter + 0.05) / (darker + 0.05)
}

export function applyBrandTheme(brand) {
  if (typeof document === 'undefined') return
  const primary = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(brand?.primary || '') ? brand.primary : '#3730A3'
  const white = { r: 255, g: 255, b: 255 }
  const dark = { r: 15, g: 23, b: 42 }
  const root = document.documentElement.style

  // Override Tailwind v4 indigo ramp so EVERY themed button, ring, active pill & chart adapts live!
  const ramp = {
    50: mixHex(primary, white, 0.92),
    100: mixHex(primary, white, 0.83),
    200: mixHex(primary, white, 0.68),
    300: mixHex(primary, white, 0.48),
    400: mixHex(primary, white, 0.26),
    500: mixHex(primary, white, 0.1),
    600: primary,
    700: primary,
    800: mixHex(primary, dark, 0.2),
    900: mixHex(primary, dark, 0.38),
    950: mixHex(primary, dark, 0.56),
  }
  Object.entries(ramp).forEach(([step, hex]) => {
    root.setProperty(`--color-indigo-${step}`, hex)
  })
  root.setProperty('--color-brand', primary)
  root.setProperty('--color-brand-hover', ramp[800])
  root.setProperty('--color-brand-soft', ramp[50])

  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', primary)
}
