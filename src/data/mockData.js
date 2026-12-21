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
  { id: 'principal', label: 'Principal', role: 'Academic Director', module: 'principal', defaultDensity: 'comfort', desc: 'Campus pulse, exceptions & academics' },
  { id: 'accountant', label: 'Accountant', role: 'Head Accountant', module: 'finance', defaultDensity: 'compact', desc: 'F8 counter, Students, GST & Tally' },
  { id: 'counsellor', label: 'Counsellor', role: 'Admissions Head', module: 'crm', defaultDensity: 'comfort', desc: 'New enquiry, drips, KYC & enrol' },
  { id: 'teacher', label: 'Teacher', role: 'Grade 7A Class Teacher', module: 'teacher', defaultDensity: 'comfort', desc: '10-sec offline attendance & diary' },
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
  { id: 'ADM-101', name: 'Aarav Sharma', grade: '7', sec: 'A', campus: 'pune', guardian: 'Rajesh Sharma', phone: '+91 98765 43210', pending: 18500, busZone: 'Zone B', rte: false, gstClass: 'exempt_999293', tuition: 15000, bus: 3500, fine: 0, concession: 'Sibling 0%', status: 'P', daysOverdue: 12, siblingGroup: 'SHARMA-1', paidTotal: 45000, active: true, apaar: 'AP-8821-01', pen: 'PEN-10192', attendancePct: 94.2, busRoute: 'R-04' },
  { id: 'ADM-102', name: 'Diya Sharma', grade: '3', sec: 'B', campus: 'pune', guardian: 'Rajesh Sharma', phone: '+91 98765 43210', pending: 14000, busZone: 'Zone B', rte: false, gstClass: 'exempt_999293', tuition: 10500, bus: 3500, fine: 0, concession: 'Sibling 25% Tuition', status: 'P', daysOverdue: 12, siblingGroup: 'SHARMA-1', paidTotal: 31500, active: true, apaar: 'AP-8821-02', pen: 'PEN-10193', attendancePct: 96.5, busRoute: 'R-04' },
  { id: 'ADM-103', name: 'Vihaan Kulkarni', grade: '7', sec: 'A', campus: 'pune', guardian: 'Suresh Kulkarni', phone: '+91 91234 56789', pending: 0, rteDue: 18000, busZone: 'Zone A', rte: true, gstClass: 'exempt_999293', tuition: 0, bus: 0, fine: 0, concession: 'RTE Sec. 12(1)(c)', status: 'P', daysOverdue: 0, paidTotal: 0, active: true, apaar: '', pen: 'PEN-10194', attendancePct: 91.0, busRoute: 'R-01' },
  { id: 'ADM-104', name: 'Ananya Iyer', grade: '7', sec: 'A', campus: 'pune', guardian: 'Venkat Iyer', phone: '+91 98450 12345', pending: 24500, busZone: 'Zone C', rte: false, gstClass: 'exempt_999293', tuition: 20000, bus: 4000, fine: 500, concession: 'None', status: 'L', daysOverdue: 46, leaveNote: 'Family wedding (Pre-approved)', paidTotal: 25000, active: true, apaar: 'AP-8821-04', pen: 'PEN-10195', attendancePct: 89.5, busRoute: 'R-07' },
  { id: 'ADM-105', name: 'Kabir Verma', grade: '7', sec: 'A', campus: 'jaipur', guardian: 'Anil Verma', phone: '+91 99887 76655', pending: 9200, busZone: 'None', rte: false, gstClass: 'exempt_999293', tuition: 9000, bus: 0, fine: 200, concession: 'Staff Ward 50%', status: 'P', daysOverdue: 34, paidTotal: 38000, active: true, apaar: '', pen: '', attendancePct: 95.8, busRoute: 'Self' },
  { id: 'ADM-106', name: 'Meera Patel', grade: '7', sec: 'A', campus: 'pune', guardian: 'Hitesh Patel', phone: '+91 98200 11223', pending: 16000, busZone: 'Zone A', rte: false, gstClass: 'exempt_999293', tuition: 13000, bus: 2800, fine: 200, concession: 'None', status: 'P', daysOverdue: 22, paidTotal: 42000, active: true, apaar: 'AP-8821-06', pen: 'PEN-10197', attendancePct: 97.1, busRoute: 'R-01' },
  { id: 'ADM-107', name: 'Rohan Gupta', grade: '7', sec: 'A', campus: 'indore', guardian: 'Manoj Gupta', phone: '+91 98111 22334', pending: 31000, busZone: 'Zone C', rte: false, gstClass: 'exempt_999293', tuition: 25000, bus: 4500, fine: 1500, concession: 'None', status: 'P', daysOverdue: 94, paidTotal: 15000, active: true, apaar: '', pen: 'PEN-10198', attendancePct: 83.4, busRoute: 'R-07' },
  { id: 'ADM-108', name: 'Zoya Khan', grade: '3', sec: 'B', campus: 'jaipur', guardian: 'Tariq Khan', phone: '+91 97654 32109', pending: 12500, busZone: 'Zone B', rte: false, gstClass: 'exempt_999293', tuition: 9500, bus: 3000, fine: 0, concession: 'Merit 15%', status: 'P', daysOverdue: 68, paidTotal: 37500, active: true, apaar: 'AP-8821-08', pen: 'PEN-10199', attendancePct: 92.6, busRoute: 'R-04' },
]

export const INITIAL_WAIVERS = [
  { id: 'WV-201', studentId: 'ADM-107', studentName: 'Rohan Gupta (7A)', campus: 'Indore City', amount: 1500, reason: 'Medical hospitalization — parent submitted discharge sheet', requestedBy: 'S. Deshmukh (Clerk)', status: 'pending', createdAt: '10 mins ago' },
  { id: 'WV-202', studentId: 'ADM-104', studentName: 'Ananya Iyer (7A)', campus: 'Pune Main', amount: 500, reason: 'Bank NEFT delayed 2 days past grace window', requestedBy: 'P. Nair (Accountant)', status: 'pending', createdAt: '42 mins ago' },
]

export const INITIAL_RECEIPTS = [
  { id: 'rcpt-seed-1', receiptNo: 'QL-26-4021', studentId: 'ADM-106', studentName: 'Meera Patel', amount: 16000, tuitionAmt: 13200, busAmt: 2800, mode: 'UPI', ref: 'UTR63519081234', date: todayISO(), gstClass: 'exempt_999293', trust: 'Vidya Education Trust', bounced: false, cancelled: false, isSeed: true },
  { id: 'rcpt-seed-2', receiptNo: 'QL-26-4020', studentId: 'ADM-105', studentName: 'Kabir Verma', amount: 9200, tuitionAmt: 9200, busAmt: 0, mode: 'Cheque', ref: 'HDFC #441092', date: todayISO(), gstClass: 'exempt_999293', trust: 'Vidya Education Trust', bounced: false, cancelled: false, isSeed: true },
  { id: 'rcpt-seed-3', receiptNo: 'QL-TX-0891', studentId: 'ADM-101', studentName: 'Aarav Sharma', amount: 2950, tuitionAmt: 0, busAmt: 0, mode: 'UPI', ref: 'UTR63510019283', date: todayISO(), gstClass: 'taxable', trust: 'Campus Uniforms & Books Co. (18% GST)', bounced: false, cancelled: false, isSeed: true },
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
  { id: 'DR-1', grade: '7A', subject: 'Mathematics', title: 'Linear Equations — Ex 4.2 (Q1 to Q6)', meta: '7A · Today, 2:15 PM · Compressed photo 118 KB', consentRequired: false, ack: 34, total: 42 },
  { id: 'DR-2', grade: 'All', subject: 'Science', title: 'Annual Science Fair Consent Form', meta: 'All Grade 7 · Yesterday · Consent required', consentRequired: true, ack: 39, total: 42 },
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
  { id: 'ST-01', name: 'Mrs. Sunita Verma', role: 'PGT Maths', regime: 'New', basic: 48000, hra: 19200, pf: 1800, esi: 0, pt: 200, tds: 3200 },
  { id: 'ST-02', name: 'Mr. Vikram Singh', role: 'Lab Assistant', regime: 'Old', basic: 14500, hra: 3500, pf: 1740, esi: 135, pt: 150, tds: 0 },
  { id: 'ST-03', name: 'Ramesh Yadav', role: 'Bus Driver (R-04)', regime: 'New', basic: 12000, hra: 2500, pf: 1440, esi: 109, pt: 0, tds: 0 },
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
}

export const INITIAL_WA_OUTBOX = [
  { id: 'WA-1', to: 'Hitesh Patel (+91 98200 11223)', template: 'fee_receipt_ready', channel: 'Push ₹0.00', body: '✅ Receipt #QL-26-4021 ready for Meera Patel (₹16,000 paid via UPI). GST Exempt SAC 999293.', ts: '2:15 PM' },
  { id: 'WA-2', to: 'Neha Joshi (+91 98220 44551)', template: 'admission_drip_v1', channel: 'WA Utility ₹0.12', body: '👋 Thank you for enquiring for Advait Joshi (Grade 1). Here is our brochure & campus tour slot link!', ts: '11:11 AM' },
]

export const INITIAL_RTE_CLAIMS = [
  { id: 'RTE-26-Q1', period: 'Q1 (Apr–Jun 2026)', students: 28, amount: 504000, status: 'Settled' },
  { id: 'RTE-26-Q2', period: 'Q2 (Jul–Sep 2026)', students: 28, amount: 504000, status: 'Submitted' },
]

export const DEMO_INITIAL_STATE = {
  workingDate: todayISO(),
  students: INITIAL_STUDENTS,
  waivers: INITIAL_WAIVERS,
  receipts: INITIAL_RECEIPTS,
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
  dpdpConsents: { erpCore: true, waAlerts: true, academicAlerts: true },
  circularsAck: { 'DR-2': true },
  nudgedBuckets: [],
  tallySyncedAt: null,
  crmOnlyMode: false,
  auditLogs: [
    { id: 'AL-1', ts: 'Today, 02:15 PM', actor: 'P. Nair (Accountant)', action: 'Collected ₹16,000 (UPI) for Meera Patel (#QL-26-4021)' },
    { id: 'AL-2', ts: 'Today, 01:42 PM', actor: 'S. Deshmukh (Clerk)', action: 'Requested ₹1,500 fine waiver for Rohan Gupta (WV-201)' },
  ],
}
