import { DEFAULT_BRAND } from './brandTheme'

// Indian currency formatters (en-IN Lakhs / Crores grouping)
export const formatINR = (num) => {
  const n = Number(num || 0)
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: n % 1 === 0 ? 0 : 2,
  }).format(n)
}

export const formatCompactINR = (num) => {
  const n = Number(num || 0)
  if (Math.abs(n) >= 10000000) return `₹${(n / 10000000).toFixed(2)} Cr`
  if (Math.abs(n) >= 100000) return `₹${(n / 100000).toFixed(2)} L`
  return formatINR(n)
}

export const todayISO = () => new Date().toISOString().slice(0, 10)

export const normalizeIndianPhone = (raw = '') => {
  const digits = raw.replace(/\D/g, '')
  const tail = digits.length >= 10 ? digits.slice(-10) : digits
  if (tail.length === 10) return `+91 ${tail.slice(0, 5)} ${tail.slice(5)}`
  return raw.trim()
}

export const xmlEscape = (str = '') =>
  String(str)
    // Strip illegal XML 1.0 control characters (\x00-\x08, \x0B, \x0C, \x0E-\x1F)
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')

// CWE-1236 safe RFC-4180 CSV cell formatter (neutralizes formula prefixes incl. leading whitespace & \n)
export const csvCell = (val = '') => {
  const s = String(val ?? '')
  const safe = /^[\s]*[=+\-@\t\r\n]/.test(s) ? `'${s}` : s
  return `"${safe.replace(/"/g, '""')}"`
}

// Download UTF-8 CSV with Excel BOM (\uFEFF) so ₹ symbol renders cleanly on Windows Excel
export const downloadCsvUtf8 = (content, filename) => {
  const blob = new Blob([`\uFEFF${content}`], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

// Cryptographically random numeric string (zero Math.random / zero hex-stripping collisions)
export const safeDigits = (len = 6) => {
  try {
    const arr = new Uint8Array(len)
    crypto.getRandomValues(arr)
    return Array.from(arr, (b) => b % 10).join('')
  } catch {
    return String(Date.now()).slice(-len).padStart(len, '0')
  }
}

// Cryptographically random short ID (never Math.random)
export const safeId = (prefix = 'ID') => {
  try {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return `${prefix}-${crypto.randomUUID().slice(0, 8)}`
    }
    const buf = new Uint32Array(1)
    crypto.getRandomValues(buf)
    return `${prefix}-${Date.now().toString(36)}-${buf[0].toString(36)}`
  } catch {
    return `${prefix}-${Date.now().toString(36)}`
  }
}

export const maskPhone = (raw = '') => {
  const d = raw.replace(/\D/g, '')
  const tail = d.length >= 10 ? d.slice(-10) : d
  if (tail.length === 10) return `+91 ${tail.slice(0, 2)}••• ••${tail.slice(8)}`
  return raw ? '••••••••' : '—'
}

// Statutory Indian Payroll calculator (FY 2025-26 / 2026-27 New & Old Regime slabs, 87A + marginal relief, 4% cess, ESIC Math.ceil)
export const computePayrollRow = ({ basic, hra, regime = 'New' }) => {
  const b = Math.max(0, Number(basic) || 0)
  const h = hra === '' || hra === null || hra === undefined ? Math.round(b * 0.4) : Math.max(0, Number(hra) || 0)
  const gross = b + h
  const pf = Math.min(1800, Math.round(b * 0.12))
  const employerPf = Math.min(1800, Math.round(b * 0.12))
  const esi = gross <= 21000 ? Math.ceil(gross * 0.0075) : 0
  const employerEsi = gross <= 21000 ? Math.ceil(gross * 0.0325) : 0
  const pt = gross <= 7500 ? 0 : gross <= 10000 ? 175 : 200
  const annualGross = gross * 12

  const calcSlabTax = (income, slabs) => {
    let tax = 0
    for (const [lo, hi, rate] of slabs) {
      if (income > lo) tax += (Math.min(income, hi) - lo) * rate
    }
    return tax
  }

  let annualTax = 0
  if (regime === 'Old') {
    const taxable = Math.max(0, annualGross - 50000)
    const raw = calcSlabTax(taxable, [
      [250000, 500000, 0.05],
      [500000, 1000000, 0.20],
      [1000000, Infinity, 0.30],
    ])
    annualTax = taxable <= 500000 ? 0 : raw
  } else {
    const taxable = Math.max(0, annualGross - 75000)
    const raw = calcSlabTax(taxable, [
      [400000, 800000, 0.05],
      [800000, 1200000, 0.10],
      [1200000, 1600000, 0.15],
      [1600000, 2000000, 0.20],
      [2000000, 2400000, 0.25],
      [2400000, Infinity, 0.30],
    ])
    if (taxable <= 1200000) {
      annualTax = 0
    } else {
      // Sec. 87A marginal relief: tax cannot exceed income over ₹12L
      annualTax = Math.min(raw, taxable - 1200000)
    }
  }
  const tds = Math.round((annualTax * 1.04) / 12)
  return { basic: b, hra: h, gross, pf, employerPf, esi, employerEsi, pt, tds, net: gross - pf - esi - pt - tds }
}

export const stripClassSuffix = (name = '') => String(name || '').replace(/\s*\([^)]*\)\s*$/, '').trim()

export const campusIdFromName = (name = '', campusMaster = null) => {
  const n = String(name || '').toLowerCase()
  if (Array.isArray(campusMaster) && campusMaster.length) {
    const match = campusMaster.find((c) => c.id.toLowerCase() === n || c.name.toLowerCase() === n || n.includes(c.name.toLowerCase()) || n.includes(c.short.toLowerCase()))
    if (match) return match.id
  }
  if (n.includes('jaipur')) return 'jaipur'
  if (n.includes('indore')) return 'indore'
  return 'pune'
}

export const resolveCampusName = (campusIdOrName = '', campusMaster = []) => {
  const found = (campusMaster || []).find((c) => c.id === campusIdOrName || c.name === campusIdOrName)
  return found ? found.name : (campusIdOrName === 'jaipur' ? 'Jaipur North' : campusIdOrName === 'indore' ? 'Indore City' : 'Pune Main')
}

export const isValidPan = (pan = '') => !pan || /^[A-Z]{5}[0-9]{4}[A-Z]$/i.test(pan.trim())

export const phoneDigits10 = (raw = '') => {
  const d = raw.replace(/\D/g, '')
  return d.length >= 10 ? d.slice(-10) : d
}

// RFC-4180 compliant CSV line parser (handles quoted commas like "Sharma, Rajesh" or "₹18,500")
export const parseCsvLine = (line) => {
  const out = []
  let cur = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') { cur += '"'; i++ }
      else inQuotes = !inQuotes
    } else if (ch === ',' && !inQuotes) {
      out.push(cur.trim())
      cur = ''
    } else {
      cur += ch
    }
  }
  out.push(cur.trim())
  return out
}

export const SAMPLE_ENTAB_CSV = `GR_NUM,STUD_NAME,CLASS,SEC,FATHER_NAME,FATHER_MOB,BAL_DUE_Q3,BUS_ZONE,IS_RTE_FLAG
EN-401,"Rathore, Vikram",6,A,"Rathore, Mahendra",9829011223,"₹16,500",Zone B,N
EN-402,"Jain, Mahi",4,B,"Jain, Sanjay",+91 98290 11223,"12,000",Zone B,N
EN-403,"Shaikh, Ayaan",1,A,"Shaikh, Imran",9764012345,0,Zone A,Y
EN-404,"Menon, Kavya",8,A,"Menon, Suresh",09845099887,"21,500",Zone C,N
EN-405,"Bhatia, Pranav",5,C,"Bhatia, Rohit",9811155667,"9,800",None,N`

export const PERSONAS = [
  { id: 'trustee', label: 'Trustee', role: 'Managing Trustee', module: 'trustee', defaultDensity: 'comfort', desc: 'Cash flow, ROI calculator & approvals' },
  { id: 'principal', label: 'Principal', role: 'Academic Director', module: 'principal', defaultDensity: 'comfort', desc: 'Campus pulse, KPIs & reports' },
  { id: 'accountant', label: 'Accountant', role: 'Head Accountant', module: 'finance', defaultDensity: 'compact', desc: 'F8 counter, Students, GST & Tally' },
  { id: 'counsellor', label: 'Counsellor', role: 'Admissions Head', module: 'crm', defaultDensity: 'comfort', desc: 'New enquiry, drips, KYC & enrol' },
  { id: 'teacher', label: 'Teacher', role: 'Mrs. Sunita Verma (7A, 3B)', module: 'teacher', defaultDensity: 'comfort', desc: 'Attendance, My KPIs, My Classes & marks' },
  { id: 'parent', label: 'Parent', role: 'Rajesh Sharma (2 Kids)', module: 'parent', defaultDensity: 'comfort', desc: '1-tap UPI, HPC report, bus & DPDP' },
]

export const CAMPUS_NAMES = ['Pune Main', 'Jaipur North', 'Indore City']

export const CAMPUSES = [
  { id: 'all', name: 'All 3 Campuses', short: 'All 3', board: 'CBSE / ICSE', students: 3420, collected: 148200000, target: 162000000, pendingParent: 11200000, rteGovtDue: 2600000, attendancePct: 93.4, openLeads: 184, conversionPct: 31.2, surplusPerStudent: 14800, status: 'Healthy' },
  { id: 'pune', name: 'Pune Main (CBSE)', short: 'Pune Main', board: 'CBSE', students: 1480, collected: 74200000, target: 79000000, pendingParent: 3800000, rteGovtDue: 1200000, attendancePct: 95.1, openLeads: 82, conversionPct: 36.4, surplusPerStudent: 18400, status: 'Healthy' },
  { id: 'jaipur', name: 'Jaipur North (ICSE)', short: 'Jaipur North', board: 'ICSE', students: 1120, collected: 48600000, target: 54000000, pendingParent: 4400000, rteGovtDue: 900000, attendancePct: 92.8, openLeads: 64, conversionPct: 29.8, surplusPerStudent: 13200, status: 'Watch' },
  { id: 'indore', name: 'Indore City (CBSE)', short: 'Indore City', board: 'CBSE', students: 820, collected: 25400000, target: 29000000, pendingParent: 3000000, rteGovtDue: 500000, attendancePct: 90.6, openLeads: 38, conversionPct: 24.5, surplusPerStudent: 9600, status: 'Action' },
]

export const INITIAL_STUDENTS = [
  { id: 'ADM-101', name: 'Aarav Sharma', grade: '7', sec: 'A', campus: 'pune', guardian: 'Rajesh Sharma', phone: '+91 98765 43210', pending: 18500, advanceBalance: 0, bounceFeeDue: 0, busZone: 'Zone B', lastBilledBusZone: 'Zone B', rte: false, gstClass: 'exempt_999293', tuition: 15000, bus: 3500, fine: 0, concession: 'Sibling 0%', status: 'P', daysOverdue: 12, siblingGroup: 'SHARMA-1', paidTotal: 45000, active: true, apaar: 'AP-8821-01', pen: 'PEN-10192', attendancePct: 94.2, busRoute: 'R-04' },
  { id: 'ADM-102', name: 'Diya Sharma', grade: '3', sec: 'B', campus: 'pune', guardian: 'Rajesh Sharma', phone: '+91 98765 43210', pending: 14000, advanceBalance: 0, bounceFeeDue: 0, busZone: 'Zone B', lastBilledBusZone: 'Zone B', rte: false, gstClass: 'exempt_999293', tuition: 10500, bus: 3500, fine: 0, concession: 'Sibling 25% Tuition', status: 'P', daysOverdue: 12, siblingGroup: 'SHARMA-1', paidTotal: 31500, active: true, apaar: 'AP-8821-02', pen: 'PEN-10193', attendancePct: 96.5, busRoute: 'R-04' },
  { id: 'ADM-103', name: 'Vihaan Kulkarni', grade: '7', sec: 'A', campus: 'pune', guardian: 'Suresh Kulkarni', phone: '+91 91234 56789', pending: 0, advanceBalance: 0, bounceFeeDue: 0, rteDue: 18000, busZone: 'Zone A', lastBilledBusZone: 'Zone A', rte: true, gstClass: 'exempt_999293', tuition: 0, bus: 0, fine: 0, concession: 'RTE Sec. 12(1)(c)', status: 'P', daysOverdue: 0, paidTotal: 0, active: true, apaar: '', pen: 'PEN-10194', attendancePct: 91.0, busRoute: 'R-01' },
  { id: 'ADM-104', name: 'Ananya Iyer', grade: '7', sec: 'A', campus: 'pune', guardian: 'Venkat Iyer', phone: '+91 98450 12345', pending: 24500, advanceBalance: 0, bounceFeeDue: 0, busZone: 'Zone C', lastBilledBusZone: 'Zone C', rte: false, gstClass: 'exempt_999293', tuition: 20000, bus: 4000, fine: 500, concession: 'None', status: 'L', daysOverdue: 46, leaveNote: 'Family wedding (Pre-approved)', paidTotal: 25000, active: true, apaar: 'AP-8821-04', pen: 'PEN-10195', attendancePct: 89.5, busRoute: 'R-07' },
  { id: 'ADM-105', name: 'Kabir Verma', grade: '7', sec: 'A', campus: 'jaipur', guardian: 'Anil Verma', phone: '+91 99887 76655', pending: 0, advanceBalance: 0, bounceFeeDue: 0, busZone: 'None', lastBilledBusZone: 'None', rte: false, gstClass: 'exempt_999293', tuition: 0, bus: 0, fine: 0, concession: 'Staff Ward 50%', status: 'P', daysOverdue: 0, paidTotal: 47200, active: true, apaar: '', pen: '', attendancePct: 95.8, busRoute: 'Self' },
  { id: 'ADM-106', name: 'Meera Patel', grade: '7', sec: 'A', campus: 'pune', guardian: 'Hitesh Patel', phone: '+91 98200 11223', pending: 0, advanceBalance: 0, bounceFeeDue: 0, busZone: 'Zone A', lastBilledBusZone: 'Zone A', rte: false, gstClass: 'exempt_999293', tuition: 0, bus: 0, fine: 0, concession: 'None', status: 'P', daysOverdue: 0, paidTotal: 58000, active: true, apaar: 'AP-8821-06', pen: 'PEN-10197', attendancePct: 97.1, busRoute: 'R-01' },
  { id: 'ADM-107', name: 'Rohan Gupta', grade: '7', sec: 'A', campus: 'indore', guardian: 'Manoj Gupta', phone: '+91 98111 22334', pending: 31000, advanceBalance: 0, bounceFeeDue: 0, busZone: 'Zone C', lastBilledBusZone: 'Zone C', rte: false, gstClass: 'exempt_999293', tuition: 25000, bus: 4500, fine: 1500, concession: 'None', status: 'P', daysOverdue: 94, paidTotal: 15000, active: true, apaar: '', pen: 'PEN-10198', attendancePct: 83.4, busRoute: 'R-07' },
  { id: 'ADM-108', name: 'Zoya Khan', grade: '3', sec: 'B', campus: 'jaipur', guardian: 'Tariq Khan', phone: '+91 97654 32109', pending: 12500, advanceBalance: 0, bounceFeeDue: 0, busZone: 'Zone B', lastBilledBusZone: 'Zone B', rte: false, gstClass: 'exempt_999293', tuition: 9500, bus: 3000, fine: 0, concession: 'Merit 15%', status: 'P', daysOverdue: 68, paidTotal: 37500, active: true, apaar: 'AP-8821-08', pen: 'PEN-10199', attendancePct: 92.6, busRoute: 'R-04' },
]

export const INITIAL_WAIVERS = [
  { id: 'WV-201', studentId: 'ADM-107', studentName: 'Rohan Gupta (7A)', campus: 'Indore City', amount: 1500, reason: 'Medical hospitalization — parent submitted discharge sheet', requestedBy: 'S. Deshmukh (Clerk)', status: 'pending', createdAt: '10 mins ago' },
  { id: 'WV-202', studentId: 'ADM-104', studentName: 'Ananya Iyer (7A)', campus: 'Pune Main', amount: 500, reason: 'Bank NEFT delayed 2 days past grace window', requestedBy: 'P. Nair (Accountant)', status: 'pending', createdAt: '42 mins ago' },
]

export const INITIAL_RECEIPTS = [
  { id: 'rcpt-seed-1', receiptNo: 'TRUST-26-4021', studentId: 'ADM-106', studentName: 'Meera Patel', campus: 'pune', amount: 16000, fineAmt: 200, tuitionAmt: 13000, busAmt: 2800, mode: 'UPI', ref: 'UTR63519081234', date: todayISO(), gstClass: 'exempt_999293', trust: 'Vidya Education Trust', bounced: false, cancelled: false, isSeed: true },
  { id: 'rcpt-seed-2', receiptNo: 'TRUST-26-4020', studentId: 'ADM-105', studentName: 'Kabir Verma', campus: 'jaipur', amount: 9200, fineAmt: 200, tuitionAmt: 9000, busAmt: 0, mode: 'Cheque', ref: 'HDFC #441092', date: todayISO(), gstClass: 'exempt_999293', trust: 'Vidya Education Trust', bounced: false, cancelled: false, isSeed: true },
  { id: 'rcpt-seed-3', receiptNo: 'STORE-26-0891', studentId: 'ADM-101', studentName: 'Aarav Sharma', campus: 'pune', amount: 2672.5, fineAmt: 0, tuitionAmt: 0, busAmt: 0, lineItems: [{ code: 'BK-GR7-SET', name: 'Grade 7 Textbook Pack', hsn: '4901', gstPct: 0, baseAmt: 1450, gstAmt: 0, totalAmt: 1450 }, { code: 'UN-SHRT-M', name: 'School Shirt (Medium)', hsn: '6205', gstPct: 5, baseAmt: 650, gstAmt: 32.5, totalAmt: 682.5 }, { code: 'NB-PACK-12', name: 'Ruled Notebooks (Set of 12)', hsn: '4820', gstPct: 12, baseAmt: 482.14, gstAmt: 57.86, totalAmt: 540 }], mode: 'UPI', ref: 'UTR63510019283', date: todayISO(), gstClass: 'taxable', trust: 'Campus Uniforms & Books Co. (Store GSTIN)', bounced: false, cancelled: false, isSeed: true },
]

export const INITIAL_LEADS = [
  { id: 'LD-301', childName: 'Advait Joshi', grade: 'Grade 1', parent: 'Neha Joshi', phone: '+91 98220 44551', source: 'Meta Ads', stage: 'New', slaOverdue: true, siblingMatch: false, kyc: { birth: 'verified', tc: 'na', marks: 'na' }, campus: 'Pune Main', updated: '3h 15m ago', notes: [{ ts: 'Today 11:10 AM', text: 'Lead captured from Meta Form — brochure sent on WA.' }] },
  { id: 'LD-302', childName: 'Ishani Rao', grade: 'Grade 6', parent: 'Kiran Rao', phone: '+91 98801 77882', source: 'WhatsApp CTWA', stage: 'Contacted', slaOverdue: false, siblingMatch: true, kyc: { birth: 'verified', tc: 'pending', marks: 'verified' }, campus: 'Pune Main', updated: '25m ago', notes: [{ ts: 'Today 1:40 PM', text: 'Spoke with mother — wants Saturday campus tour.' }] },
  { id: 'LD-303', childName: 'Reyansh Mehta', grade: 'Nursery', parent: 'Priya Mehta', phone: '+91 98250 11990', source: 'Walk-In QR', stage: 'Tour Booked', slaOverdue: false, siblingMatch: false, kyc: { birth: 'pending', tc: 'na', marks: 'na' }, campus: 'Jaipur North', tourSlot: 'Tomorrow, 10:30 AM', updated: '1h ago', notes: [{ ts: 'Today 12:30 PM', text: 'Walk-in QR scanned; tour booked for 10:30 AM.' }] },
  { id: 'LD-304', childName: 'Saanvi Nair', grade: 'Grade 4', parent: 'Deepak Nair', phone: '+91 97400 55661', source: 'Website', stage: 'Offered', slaOverdue: false, siblingMatch: false, kyc: { birth: 'verified', tc: 'verified', marks: 'verified' }, campus: 'Pune Main', updated: '12m ago', notes: [{ ts: 'Today 2:00 PM', text: 'All KYC verified; seat offer sent.' }] },
  { id: 'LD-305', childName: 'Arjun Malhotra', grade: 'Grade 9', parent: 'Vivek Malhotra', phone: '+91 98100 33442', source: 'Meta Ads', stage: 'Offered', slaOverdue: true, siblingMatch: false, kyc: { birth: 'verified', tc: 'reupload', marks: 'verified' }, campus: 'Indore City', updated: '5h ago', notes: [{ ts: 'Yesterday', text: 'TC photo blurry — requested re-upload.' }] },
]

export const CASHFLOW_SERIES = [
  { month: 'Jan', inflow: 185, outflow: 92 },
  { month: 'Feb', inflow: 142, outflow: 95 },
  { month: 'Mar', inflow: 268, outflow: 118 },
]

export const INITIAL_DIARY = [
  { id: 'DR-1', grade: '7A', audience: 'parents', subject: 'Mathematics', title: 'Linear Equations — Ex 4.2 (Q1 to Q6)', meta: '7A · Today, 2:15 PM · Compressed photo 118 KB', consentRequired: false, ack: 34, total: 42 },
  { id: 'DR-2', grade: '7A', audience: 'parents', subject: 'Science', title: 'Annual Science Fair Consent Form', meta: 'Grade 7A · Yesterday · Consent required', consentRequired: true, ack: 39, total: 42 },
  { id: 'DR-3', grade: '3B', audience: 'parents', subject: 'English', title: 'Reading Log — Story Book Chapter 2', meta: 'Grade 3B · Today, 1:10 PM · Text note', consentRequired: false, ack: 28, total: 36 },
]

export const SUB_CANDIDATES = [
  { id: 'T1', name: 'Ms. Kavita Rao', subject: 'Mathematics', load: '3/6 periods today', match: '98% Match', free: true },
  { id: 'T2', name: 'Mr. Sandeep Joshi', subject: 'Physics', load: '2/6 periods today', match: '86% Match', free: true },
  { id: 'T3', name: 'Mrs. Pooja Sen', subject: 'English', load: '5/6 periods today', match: 'Avoid (High fatigue)', free: false },
]

export const INITIAL_FEE_CONFIG = {
  tuitionBase: 15000,
  busZones: { None: 0, 'Zone A': 2800, 'Zone B': 3500, 'Zone C': 4500 },
  siblingDiscountPct: 25,
  graceDays: 10,
  lateFinePerDay: 50,
  maxFineCap: 1500,
  waiverApprovalLimit: 200,
}

export const BUS_ROUTES = [
  { id: 'R-01', name: 'Kothrud → Main Campus', driver: 'S. Pawar', vehicle: 'MH-12-PQ-4410', seats: '38/42', eta: 'On Campus', fcExpiry: '14 Aug 2027', status: 'Healthy', safetyAlert: false },
  { id: 'R-04', name: 'Baner Road → Main Campus', driver: 'Ramesh Yadav', vehicle: 'MH-12-PQ-8821', seats: '40/42', eta: '1.1 km (~4 min)', fcExpiry: '09 Feb 2027', status: 'Watch', safetyAlert: false },
  { id: 'R-07', name: 'Wakad West → Main Campus', driver: 'M. Shaikh', vehicle: 'MH-12-PQ-9902', seats: '34/40', eta: '2.8 km (~9 min)', fcExpiry: '28 Dec 2026', status: 'Action', safetyAlert: false },
]

export const MIGRATION_PRESETS = {
  Entab: [
    { raw: 'GR_NUM', mapped: 'admission_no', conf: '99% Auto', sample: 'EN-401' },
    { raw: 'STUD_NAME', mapped: 'full_name', conf: '99% Auto', sample: 'Rathore, Vikram' },
    { raw: 'FATHER_MOB', mapped: 'phone_e164', conf: '97% Auto', sample: '+91 9829011223' },
    { raw: 'BAL_DUE_Q3', mapped: 'opening_balance', conf: '95% Auto', sample: '₹16,500' },
    { raw: 'IS_RTE_FLAG', mapped: 'is_rte_quota', conf: '92% Review', sample: 'Y -> rte_govt' },
  ],
  Fedena: [
    { raw: 'admission_number', mapped: 'admission_no', conf: '100% Auto', sample: 'ADM-101' },
    { raw: 'guardian_contact', mapped: 'phone_e164', conf: '96% Auto', sample: '+91 9876543210' },
    { raw: 'batch_name', mapped: 'grade_section', conf: '94% Auto', sample: '7 - A' },
    { raw: 'unpaid_fees', mapped: 'opening_balance', conf: '98% Auto', sample: '₹18,500' },
  ],
  NextOS: [
    { raw: 'REG_ID', mapped: 'admission_no', conf: '98% Auto', sample: 'NX-4421' },
    { raw: 'PUPIL_NAME', mapped: 'full_name', conf: '99% Auto', sample: 'Ananya Iyer' },
    { raw: 'PRIMARY_CONTACT', mapped: 'phone_e164', conf: '95% Auto', sample: '+91 9845012345' },
    { raw: 'DUE_AMOUNT', mapped: 'opening_balance', conf: '97% Auto', sample: '₹24,500' },
  ],
  Excel: [
    { raw: 'GR#', mapped: 'admission_no', conf: '96% Auto', sample: 'ADM-101' },
    { raw: 'F.Name', mapped: 'guardian_name', conf: '94% Auto', sample: 'Rajesh Sharma' },
    { raw: 'Mob 1', mapped: 'phone_e164', conf: '93% Review', sample: '09845012345 -> +91' },
    { raw: 'Pending Fee', mapped: 'opening_balance', conf: '99% Auto', sample: '₹18,500' },
  ],
}

export const INITIAL_STAFF = [
  { id: 'ST-01', name: 'Mrs. Sunita Verma', role: 'PGT Maths', regime: 'New', basic: 48000, hra: 19200, pf: 1800, employerPf: 1800, esi: 0, employerEsi: 0, pt: 200, tds: 0, pan: 'ABCPV1234K', bankAcc: '501004410992', ifsc: 'HDFC0000123' },
  { id: 'ST-02', name: 'Mr. Vikram Singh', role: 'Lab Assistant', regime: 'Old', basic: 14500, hra: 3500, pf: 1740, employerPf: 1740, esi: 135, employerEsi: 585, pt: 200, tds: 0, pan: 'ABCPS5678L', bankAcc: '501004411004', ifsc: 'HDFC0000123' },
  { id: 'ST-03', name: 'Ramesh Yadav', role: 'Bus Driver (R-04)', regime: 'New', basic: 12000, hra: 2500, pf: 1440, employerPf: 1440, esi: 109, employerEsi: 472, pt: 200, tds: 0, pan: 'ABCPY9012M', bankAcc: '501004411882', ifsc: 'HDFC0000123' },
]

export const INITIAL_VISITORS = [
  { id: 'VS-101', name: 'Arun Mehta', phone: '+91 98230 11220', purpose: 'Uniform Vendor Delivery', host: 'Admin Office', timeIn: '10:40 AM', status: 'Inside' },
]

export const INITIAL_MARKS = {
  'ADM-101': { score: 88, remark: 'Strong problem-solver; active in math club.' },
  'ADM-102': { score: 94, remark: 'Consistent curiosity and neat workbook.' },
  'ADM-103': { score: 79, remark: 'Improving steadily on word problems.' },
  'ADM-104': { score: 91, remark: 'Excellent peer mentor during group labs.' },
  'ADM-105': { score: 83, remark: 'Participates well; review geometry theorems.' },
  'ADM-106': { score: 92, remark: 'Exemplary accuracy and consistent preparation.' },
  'ADM-107': { score: 61, remark: 'Needs guided concept recaps and regular homework check-ins.' },
  'ADM-108': { score: 74, remark: 'Steady effort; strengthen daily reading & mental math practice.' },
}

export const INITIAL_WA_OUTBOX = [
  { id: 'WA-1', to: 'Hitesh Patel (+91 98200 11223)', template: 'fee_receipt_ready', channel: 'Push ₹0.00', body: '✅ Receipt #TRUST-26-4021 ready for Meera Patel (₹16,000 paid via UPI). GST Exempt SAC 999293.', ts: '2:15 PM' },
  { id: 'WA-2', to: 'Neha Joshi (+91 98220 44551)', template: 'admission_drip_v1', channel: 'WA Utility ₹0.12', body: '👋 Thank you for enquiring for Advait Joshi (Grade 1). Here is our brochure & campus tour slot link!', ts: '11:11 AM' },
]

export const INITIAL_RTE_CLAIMS = [
  { id: 'RTE-26-Q1', period: 'Q1 (Apr–Jun 2026)', students: 28, amount: 504000, status: 'Settled' },
  { id: 'RTE-26-Q2', period: 'Q2 (Jul–Sep 2026)', students: 28, amount: 504000, status: 'Submitted' },
]

// Single-source academic marksheet generator (guarantees consistency across Marksheet Register & Printable HPC!)
export const TERM_MULTIPLIERS = { 'PT-1': 0.94, 'Half-Yearly': 1.0, 'Pre-Board': 0.98, 'Annual': 1.03 }

export function computeStudentSubjects(student, markObj, board = 'CBSE', term = 'Half-Yearly', subjectMarks = {}, subjectsMaster = null) {
  const baseMath = markObj?.score ?? 80
  const mult = TERM_MULTIPLIERS[term] ?? 1.0
  const seed = (student?.id || 'ADM-101').split('').reduce((a, c) => a + c.charCodeAt(0), 0)
  const clamp = (v) => Math.min(99, Math.max(45, Math.round(v)))
  const override = (subj) => {
    const rec = subjectMarks?.[`${term}::${subj}::${student?.id}`]
    return rec && typeof rec.score === 'number' ? rec.score : null
  }
  const offsetMap = {
    Mathematics: 0,
    Science: ((seed + 1) % 9) - 4,
    English: ((seed + 3) % 11) - 4,
    'Social Studies': ((seed + 5) % 11) - 6,
    '2nd Language': ((seed + 7) % 9) - 3,
  }
  const gradeOf = (n) => {
    if (board === 'IB') return n >= 90 ? '7' : n >= 82 ? '6' : n >= 74 ? '5' : n >= 64 ? '4' : '3'
    if (board === 'ICSE') return n >= 90 ? 'A+' : n >= 80 ? 'A' : n >= 70 ? 'B+' : n >= 60 ? 'B' : 'C'
    return n >= 91 ? 'A1' : n >= 81 ? 'A2' : n >= 71 ? 'B1' : n >= 61 ? 'B2' : n >= 51 ? 'C1' : 'C2'
  }
  const list = Array.isArray(subjectsMaster) && subjectsMaster.length
    ? subjectsMaster
    : [
        { name: 'Mathematics', maxMarks: 100 },
        { name: 'Science', maxMarks: 100 },
        { name: 'English', maxMarks: 100 },
        { name: 'Social Studies', maxMarks: 100 },
        { name: '2nd Language', maxMarks: 100 },
      ]
  const subjects = list.map((item, idx) => {
    const name = typeof item === 'string' ? item : item.name
    const maxM = Number(item?.maxMarks) || 100
    const off = offsetMap[name] !== undefined ? offsetMap[name] : (((seed + idx * 3) % 11) - 5)
    const raw = override(name) ?? clamp((baseMath + off) * mult)
    const total = Math.min(maxM, Math.max(0, raw))
    const pt = Math.round(total * 0.2)
    return { name, pt, hy: total - pt, total, maxMarks: maxM, grade: gradeOf(Math.round((total / maxM) * 100)) }
  })
  const totalMarks = subjects.reduce((s, x) => s + x.total, 0)
  const maxMarks = Math.max(1, subjects.reduce((s, x) => s + x.maxMarks, 0))
  const pct = Math.round((totalMarks / maxMarks) * 1000) / 10
  return { subjects, totalMarks, maxMarks, pct, overallGrade: gradeOf(pct), status: pct >= 85 ? 'Distinction' : pct >= 40 ? 'Pass' : 'Compartment' }
}

// 3-Horizon Student KPI Profiles (Short: 7-30d, Medium: Term, Long: 1-3 yrs)
export const STUDENT_KPI_META = {
  'ADM-101': { short: { attStreak: 14, hwPct: 92, quizAvg: 87, trend: [82, 84, 86, 88] }, medium: { termDelta: +4.2, competencyPct: 86, coScholastic: '4.5/5', trend: [79, 82, 85, 88] }, long: { growthIdx: 112, years: [76, 82, 88], boardReadiness: 'High', retentionRisk: 'Low', portfolioItems: 14 }, tier: 'Thriving' },
  'ADM-102': { short: { attStreak: 22, hwPct: 98, quizAvg: 95, trend: [91, 93, 94, 95] }, medium: { termDelta: +5.1, competencyPct: 94, coScholastic: '4.9/5', trend: [88, 90, 92, 94] }, long: { growthIdx: 118, years: [84, 89, 94], boardReadiness: 'High', retentionRisk: 'Low', portfolioItems: 19 }, tier: 'Thriving' },
  'ADM-103': { short: { attStreak: 6, hwPct: 76, quizAvg: 78, trend: [72, 74, 77, 79] }, medium: { termDelta: +6.4, competencyPct: 78, coScholastic: '4.0/5', trend: [68, 72, 75, 79] }, long: { growthIdx: 116, years: [65, 73, 79], boardReadiness: 'On Track', retentionRisk: 'Low', portfolioItems: 9 }, tier: 'On Track' },
  'ADM-104': { short: { attStreak: 2, hwPct: 88, quizAvg: 90, trend: [89, 90, 88, 91] }, medium: { termDelta: +1.8, competencyPct: 89, coScholastic: '4.6/5', trend: [86, 88, 89, 91] }, long: { growthIdx: 108, years: [84, 88, 91], boardReadiness: 'High', retentionRisk: 'Low', portfolioItems: 16 }, tier: 'On Track' },
  'ADM-105': { short: { attStreak: 11, hwPct: 84, quizAvg: 81, trend: [80, 79, 82, 83] }, medium: { termDelta: +0.5, competencyPct: 80, coScholastic: '4.1/5', trend: [81, 82, 82, 83] }, long: { growthIdx: 104, years: [79, 81, 83], boardReadiness: 'On Track', retentionRisk: 'Low', portfolioItems: 11 }, tier: 'On Track' },
  'ADM-106': { short: { attStreak: 19, hwPct: 96, quizAvg: 92, trend: [88, 90, 91, 92] }, medium: { termDelta: +3.6, competencyPct: 91, coScholastic: '4.8/5', trend: [85, 87, 89, 91] }, long: { growthIdx: 114, years: [82, 86, 91], boardReadiness: 'High', retentionRisk: 'Low', portfolioItems: 17 }, tier: 'Thriving' },
  'ADM-107': { short: { attStreak: 1, hwPct: 54, quizAvg: 61, trend: [74, 68, 63, 61] }, medium: { termDelta: -8.6, competencyPct: 62, coScholastic: '3.2/5', trend: [75, 70, 66, 61] }, long: { growthIdx: 86, years: [78, 72, 61], boardReadiness: 'At Risk', retentionRisk: 'High', portfolioItems: 4 }, tier: 'Needs Support' },
  'ADM-108': { short: { attStreak: 5, hwPct: 72, quizAvg: 75, trend: [78, 76, 74, 73] }, medium: { termDelta: -2.4, competencyPct: 74, coScholastic: '3.9/5', trend: [79, 77, 76, 74] }, long: { growthIdx: 96, years: [78, 76, 74], boardReadiness: 'Watch', retentionRisk: 'Medium', portfolioItems: 8 }, tier: 'Watch' },
}

// 3-Horizon Teacher KPI Profiles (fair value-add focus, NOT punitive raw scores!)
export const TEACHER_KPI_DATA = [
  {
    id: 'TK-1', name: 'Mrs. Sunita Verma', dept: 'Mathematics (PGT)', subject: 'Mathematics', expYrs: 11,
    homeroom: '7A', assignedClasses: ['7A', '3B'],
    short: { attOnTime: 100, marksSlaHrs: 18, hwFeedbackPct: 96, subFairness: '3 / mo', trend: [92, 94, 96, 98], labels: ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4'], target: 95 },
    medium: { syllabusPct: 94, ptmPct: 95, parentNps: 78, classDelta: +4.8, trend: [86, 89, 92, 94], labels: ['Q1', 'Q2', 'Q3', 'Now'], target: 90 },
    long: { valueAddPts: +5.4, years: [84, 89, 94], labels: ['2024', '2025', '2026'], pdHours: 48, tetVerified: true, retentionProb: '96%', target: 90 },
    tips: [
      { id: 't1-1', horizon: 'short', title: 'Keep morning attendance streak', detail: '100% submitted before 8:25 AM — maintain via offline tap mode.', impact: '+2% SLA buffer' },
      { id: 't1-2', horizon: 'medium', title: 'Close 2% gap on 3B Maths mastery', detail: 'Pair top-quartile 7A peer mentors with 2 watch-list learners.', impact: '+3.1 pts delta' },
      { id: 't1-3', horizon: 'long', title: 'Finish final 2 NEP PD hours', detail: '1 DIKSHA micro-module completes your 50-hr annual UDISE+ goal.', impact: '50/50 PD hrs' },
    ],
    tier: 'Exemplary',
  },
  {
    id: 'TK-2', name: 'Ms. Kavita Rao', dept: 'Mathematics (TGT)', subject: 'Mathematics', expYrs: 6,
    homeroom: '3B', assignedClasses: ['3B', '7A'],
    short: { attOnTime: 98, marksSlaHrs: 22, hwFeedbackPct: 93, subFairness: '4 / mo', trend: [89, 91, 93, 95], labels: ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4'], target: 95 },
    medium: { syllabusPct: 91, ptmPct: 92, parentNps: 74, classDelta: +3.9, trend: [83, 86, 89, 91], labels: ['Q1', 'Q2', 'Q3', 'Now'], target: 90 },
    long: { valueAddPts: +4.6, years: [80, 86, 91], labels: ['2024', '2025', '2026'], pdHours: 42, tetVerified: true, retentionProb: '93%', target: 90 },
    tips: [
      { id: 't2-1', horizon: 'short', title: 'Shave 4 hrs off Marks SLA', detail: 'Use bulk CSV paste after unit quizzes to beat the 18-hr benchmark.', impact: '18h SLA' },
      { id: 't2-2', horizon: 'medium', title: 'Add parent micro-updates for Watch students', detail: 'Send 1 WA check-in per fortnight for students with negative delta.', impact: '+6 Parent NPS' },
      { id: 't2-3', horizon: 'long', title: 'Complete 8 remaining PD hours', detail: 'Target competency-based question design workshop.', impact: '50/50 PD hrs' },
    ],
    tier: 'Exemplary',
  },
  {
    id: 'TK-3', name: 'Mr. Sandeep Joshi', dept: 'Physics (PGT)', subject: 'Science', expYrs: 8,
    homeroom: null, assignedClasses: ['7A'],
    short: { attOnTime: 94, marksSlaHrs: 30, hwFeedbackPct: 86, subFairness: '5 / mo', trend: [86, 85, 88, 89], labels: ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4'], target: 95 },
    medium: { syllabusPct: 88, ptmPct: 87, parentNps: 66, classDelta: +2.1, trend: [82, 84, 86, 88], labels: ['Q1', 'Q2', 'Q3', 'Now'], target: 90 },
    long: { valueAddPts: +2.8, years: [82, 85, 88], labels: ['2024', '2025', '2026'], pdHours: 34, tetVerified: true, retentionProb: '89%', target: 90 },
    tips: [
      { id: 't3-1', horizon: 'short', title: 'Bring HW feedback above 90%', detail: 'Batch quick audio/tag feedback on Friday lab sheets.', impact: '+5% feedback' },
      { id: 't3-2', horizon: 'medium', title: 'Recover 2% syllabus pace', detail: 'Use 1 flipped-video recap before the next practical period.', impact: '90% target' },
      { id: 't3-3', horizon: 'long', title: 'Log 16 PD hrs before March', detail: 'Lab safety & NEP HPC rubric training count toward UDISE+.', impact: '50/50 PD hrs' },
    ],
    tier: 'On Track',
  },
  {
    id: 'TK-4', name: 'Mrs. Pooja Sen', dept: 'English (TGT)', subject: 'English', expYrs: 5,
    homeroom: null, assignedClasses: ['7A', '3B'],
    short: { attOnTime: 86, marksSlaHrs: 44, hwFeedbackPct: 79, subFairness: '7 / mo (High)', trend: [84, 82, 79, 80], labels: ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4'], target: 95 },
    medium: { syllabusPct: 78, ptmPct: 81, parentNps: 54, classDelta: -0.6, trend: [82, 80, 79, 78], labels: ['Q1', 'Q2', 'Q3', 'Now'], target: 90 },
    long: { valueAddPts: +0.4, years: [79, 78, 78], labels: ['2024', '2025', '2026'], pdHours: 16, tetVerified: true, retentionProb: '76%', target: 90 },
    tips: [
      { id: 't4-1', horizon: 'short', title: 'Request substitution rebalancing', detail: '7 subs/mo is above peer cap (4/mo) — flag in Auto-Substitution.', impact: '-3 hrs load' },
      { id: 't4-2', horizon: 'medium', title: 'Use template remarks for essays', detail: 'Cuts marks SLA from 44h to <24h and stabilizes parent NPS.', impact: '-20h SLA' },
      { id: 't4-3', horizon: 'long', title: 'Pair with a Peer Mentor', detail: 'Monthly 30-min co-planning to lift student reading delta positive.', impact: '+2.0 pts delta' },
    ],
    tier: 'Coaching Needed',
  },
  {
    id: 'TK-5', name: 'Mr. R. Kulkarni', dept: 'Social Studies (TGT)', subject: 'Social Studies', expYrs: 4,
    homeroom: null, assignedClasses: ['7A'],
    short: { attOnTime: 82, marksSlaHrs: 49, hwFeedbackPct: 74, subFairness: '6 / mo', trend: [79, 78, 76, 75], labels: ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4'], target: 95 },
    medium: { syllabusPct: 74, ptmPct: 76, parentNps: 48, classDelta: -1.4, trend: [79, 77, 75, 74], labels: ['Q1', 'Q2', 'Q3', 'Now'], target: 90 },
    long: { valueAddPts: -0.8, years: [76, 75, 74], labels: ['2024', '2025', '2026'], pdHours: 12, tetVerified: false, retentionProb: '71%', target: 90 },
    tips: [
      { id: 't5-1', horizon: 'short', title: 'Enable 8:20 AM push reminder', detail: 'Lifts on-time attendance submission from 82% toward 95%.', impact: '+13% SLA' },
      { id: 't5-2', horizon: 'medium', title: 'Check in with 2 high-risk 7A students', detail: 'Short 5-min recap call with parents improves term retention.', impact: '+2.2 pts delta' },
      { id: 't5-3', horizon: 'long', title: 'Upload TET certificate & plan PD track', detail: 'Unlocks compliance check and structured NEP growth plan.', impact: 'UDISE+ ready' },
    ],
    tier: 'Needs Support',
  },
]

export const DEMO_INITIAL_STATE = {
  brand: DEFAULT_BRAND,
  workingDate: todayISO(),
  publishedTerms: ['PT-1'],
  teacherGoals: {},
  customTeacherGoals: {},
  students: INITIAL_STUDENTS,
  waivers: INITIAL_WAIVERS,
  receipts: INITIAL_RECEIPTS,
  subjectMarks: {},
  leads: INITIAL_LEADS,
  diary: INITIAL_DIARY,
  leaves: [
    { id: 'LV-1', studentId: 'ADM-104', studentName: 'Ananya Iyer (7A)', dates: '21–22 Dec', reason: 'Family wedding in Chennai', status: 'approved' },
  ],
  marks: INITIAL_MARKS,
  staff: INITIAL_STAFF,
  visitors: INITIAL_VISITORS,
  routes: BUS_ROUTES,
  feeConfig: INITIAL_FEE_CONFIG,
  substitutions: [
    { id: 'SUB-1', absentTeacher: 'Mr. A. Sharma', period: 'Period 2', grade: '7A', subject: 'Mathematics', assignedTo: null },
  ],
  rteClaims: INITIAL_RTE_CLAIMS,
  waOutbox: INITIAL_WA_OUTBOX,
  ptmBookings: [],
  dpdpConsents: { erpCore: true, waAlerts: false, academicAlerts: false },
  circularsAck: { 'ADM-101:DR-2': true },
  nudgedBuckets: [],
  tallySyncedAt: null,
  crmOnlyMode: false,
  campusTargets: [
    { id: 'pune', name: 'Pune Main (CBSE)', targetFeeCr: 7.9, surplusGoal: 18400, seatTarget: 1480 },
    { id: 'jaipur', name: 'Jaipur North (ICSE)', targetFeeCr: 5.4, surplusGoal: 13200, seatTarget: 1120 },
    { id: 'indore', name: 'Indore City (CBSE)', targetFeeCr: 2.9, surplusGoal: 9600, seatTarget: 820 },
  ],
  capexRequests: [
    { id: 'CPX-101', title: 'Solar Rooftop 40 kW Phase-2', campus: 'Pune Main', amount: 1850000, requestedBy: 'Campus Admin', rationale: 'Cuts monthly electricity bill by ₹1.1L/mo; 17-month payback.', status: 'pending', attachments: [] },
    { id: 'CPX-102', title: '12 Interactive Smart Panels (Grade 6–8)', campus: 'Jaipur North', amount: 1420000, requestedBy: 'Principal', rationale: 'Required for NEP 2020 experiential classrooms before April admission tours.', status: 'pending', attachments: [] },
  ],
  observations: [
    { id: 'OBS-1', teacherId: 'TK-3', teacherName: 'Mr. Sandeep Joshi', cls: '7A · Physics', rating: 'Good', note: 'Strong conceptual questioning during force lab; tighten exit-ticket recap in final 5 min.', ts: '22 Dec 2026', attachments: [] },
  ],
  principalActions: [
    { id: 'ACT-1', title: 'Renew Bus R-07 Fitness Certificate (FC)', owner: 'Transport Head', due: '2026-12-28', priority: 'High', done: false },
    { id: 'ACT-2', title: 'Publish Half-Yearly CBSE HPC Marksheets', owner: 'Exam Cell', due: '2026-12-29', priority: 'Medium', done: false },
    { id: 'ACT-3', title: 'Complete 3 remaining UDISE+ APAAR/PEN fixes', owner: 'Office Clerk', due: '2026-12-30', priority: 'Low', done: true },
  ],
  calendarEvents: [
    { id: 'CAL-1', date: '2026-12-26', title: 'Term-1 PTM (Grades 1–10)', type: 'PTM', scope: 'All Campuses' },
    { id: 'CAL-2', date: '2027-01-01', title: 'Winter Break Re-opening', type: 'Notice', scope: 'All Campuses' },
    { id: 'CAL-3', date: '2027-01-26', title: 'Republic Day Flag Hoisting', type: 'Holiday', scope: 'All Campuses' },
  ],
  auditLogs: [
    { id: 'AL-1', ts: 'Today, 02:15 PM', actor: 'P. Nair (Accountant)', action: 'Collected ₹16,000 (UPI) for Meera Patel (#TRUST-26-4021)' },
    { id: 'AL-2', ts: 'Today, 01:42 PM', actor: 'S. Deshmukh (Clerk)', action: 'Requested ₹1,500 fine waiver for Rohan Gupta (WV-201)' },
  ],
  campusMaster: [
    { id: 'pune', name: 'Pune Main', short: 'Pune Main', board: 'CBSE', affiliation: 'CBSE #1130482', gstin: '27AABCV1234F1Z5', trustBank: 'HDFC Trust A/C ••4410', storeBank: 'HDFC Store A/C ••9921', seatCapacity: 1480, targetFeeCr: 7.9, collectedSeed: 74200000, pendingParentSeed: 3800000, rteGovtDue: 1200000, attendancePct: 95.1, openLeads: 82, conversionPct: 36.4, surplusPerStudent: 18400, status: 'Healthy', active: true },
    { id: 'jaipur', name: 'Jaipur North', short: 'Jaipur North', board: 'ICSE', affiliation: 'CISCE #RJ0142', gstin: '08AABCV1234F1Z8', trustBank: 'ICICI Trust A/C ••7732', storeBank: 'ICICI Store A/C ••3108', seatCapacity: 1120, targetFeeCr: 5.4, collectedSeed: 48600000, pendingParentSeed: 4400000, rteGovtDue: 900000, attendancePct: 92.8, openLeads: 64, conversionPct: 29.8, surplusPerStudent: 13200, status: 'Watch', active: true },
    { id: 'indore', name: 'Indore City', short: 'Indore City', board: 'CBSE', affiliation: 'CBSE #1030891', gstin: '23AABCV1234F1Z2', trustBank: 'Axis Trust A/C ••6104', storeBank: 'Axis Store A/C ••5502', seatCapacity: 820, targetFeeCr: 2.9, collectedSeed: 25400000, pendingParentSeed: 3000000, rteGovtDue: 500000, attendancePct: 90.6, openLeads: 38, conversionPct: 24.5, surplusPerStudent: 9600, status: 'Action', active: true },
  ],
  classSections: [
    { id: 'CS-7A', grade: '7', sec: 'A', campus: 'Pune Main', board: 'CBSE', room: 'B-204', capacity: 42, classTeacher: 'Mrs. Sunita Verma' },
    { id: 'CS-3B', grade: '3', sec: 'B', campus: 'Pune Main', board: 'CBSE', room: 'A-108', capacity: 38, classTeacher: 'Ms. Kavita Rao' },
    { id: 'CS-8A', grade: '8', sec: 'A', campus: 'Jaipur North', board: 'ICSE', room: 'C-301', capacity: 40, classTeacher: 'Mr. Sandeep Joshi' },
    { id: 'CS-1A', grade: '1', sec: 'A', campus: 'Indore City', board: 'CBSE', room: 'A-102', capacity: 35, classTeacher: 'Mrs. Pooja Sen' },
  ],
  subjectsMaster: [
    { id: 'SUBJ-1', name: 'Mathematics', code: 'MATH', category: 'Core', maxMarks: 100 },
    { id: 'SUBJ-2', name: 'Science', code: 'SCI', category: 'Core', maxMarks: 100 },
    { id: 'SUBJ-3', name: 'English', code: 'ENG', category: 'Core', maxMarks: 100 },
    { id: 'SUBJ-4', name: 'Social Studies', code: 'SST', category: 'Core', maxMarks: 100 },
    { id: 'SUBJ-5', name: '2nd Language', code: 'LANG2', category: 'Core', maxMarks: 100 },
  ],
  feeHeads: [
    { id: 'FH-1', name: 'Tuition Fee', sacHsn: '999293', gstClass: 'Exempt (0%)', entity: 'Education Trust A/C', amount: 15000, freq: 'Quarterly' },
    { id: 'FH-2', name: 'Bus Transport', sacHsn: '999294', gstClass: 'Exempt (0%)', entity: 'Infra Society A/C', amount: 3500, freq: 'Quarterly' },
    { id: 'FH-3', name: 'Science & Computer Lab Fee', sacHsn: '999293', gstClass: 'Exempt (0%)', entity: 'Education Trust A/C', amount: 2200, freq: 'Annual' },
    { id: 'FH-4', name: 'Caution Deposit (Refundable)', sacHsn: 'N/A', gstClass: 'Non-Taxable Liability', entity: 'Education Trust A/C', amount: 10000, freq: 'One-Time' },
    { id: 'FH-5', name: 'Uniform & Books Bundle', sacHsn: '4901 / 6209', gstClass: '0% / 5–12% Slab', entity: 'Store Co. (GSTIN)', amount: 2950, freq: 'Annual' },
  ],
  storeSkus: [
    { id: 'SKU-1', code: 'BK-GR7-SET', name: 'Grade 7 Textbook Pack', hsn: '4901', gstPct: 0, price: 1450, stock: 112 },
    { id: 'SKU-2', code: 'UN-SHRT-M', name: 'School Shirt (Medium)', hsn: '6205', gstPct: 5, price: 650, stock: 84 },
    { id: 'SKU-3', code: 'UN-BLZR-L', name: 'Winter Blazer (Senior)', hsn: '6203', gstPct: 12, price: 1850, stock: 42 },
    { id: 'SKU-4', code: 'NB-PACK-12', name: 'Ruled Notebooks (Set of 12)', hsn: '4820', gstPct: 12, price: 540, stock: 210 },
  ],
  examTermsMaster: [
    { id: 'EX-1', name: 'PT-1', board: 'All Boards', weightagePct: 20, maxMarks: 100, locked: true },
    { id: 'EX-2', name: 'Half-Yearly', board: 'All Boards', weightagePct: 30, maxMarks: 100, locked: false },
    { id: 'EX-3', name: 'Pre-Board', board: 'CBSE / ICSE', weightagePct: 10, maxMarks: 100, locked: false },
    { id: 'EX-4', name: 'Annual', board: 'All Boards', weightagePct: 40, maxMarks: 100, locked: false },
  ],
  usersMaster: [
    { id: 'USR-1', name: 'Rajendra Kulkarni', email: 'trustee@vidyatrust.edu.in', role: 'Trustee', campus: 'All Campuses', status: 'Active', lastActive: 'Today, 08:12 AM' },
    { id: 'USR-2', name: 'Dr. Meenakshi Deshmukh', email: 'principal@vidyatrust.edu.in', role: 'Principal', campus: 'Pune Main', status: 'Active', lastActive: 'Today, 08:25 AM' },
    { id: 'USR-3', name: 'Prakash Nair', email: 'accounts@vidyatrust.edu.in', role: 'Accountant', campus: 'All Campuses', status: 'Active', lastActive: 'Today, 09:04 AM' },
    { id: 'USR-4', name: 'Ankita Joshi', email: 'admissions@vidyatrust.edu.in', role: 'Counsellor', campus: 'Pune Main', status: 'Active', lastActive: 'Today, 09:18 AM' },
    { id: 'USR-5', name: 'Mrs. Sunita Verma', email: 'sunita.verma@vidyatrust.edu.in', role: 'Teacher', campus: 'Pune Main', status: 'Active', lastActive: 'Today, 08:22 AM' },
    { id: 'USR-6', name: 'Rajesh Sharma', email: '+91 98765 43210', role: 'Parent', campus: 'Pune Main', status: 'Active', lastActive: 'Yesterday, 07:45 PM' },
  ],
}
