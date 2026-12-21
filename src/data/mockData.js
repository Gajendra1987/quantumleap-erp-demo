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

// Externalized ICU-ready string bundle (English active; ready for hi/mr/ta/te/kn/gu in Phase 3)
export const EN_STRINGS = {
  brandName: 'QuantumLeap',
  tagline: 'Zero-Training School OS',
  collectFee: 'Collect Fee',
  pendingDues: 'Pending Dues',
  syncTally: 'Sync to Tally',
  assignSub: 'Assign Substitute',
  requestWaiver: 'Request Fine Waiver',
  sendWhatsApp: 'Send WhatsApp Alert',
}

export const PERSONAS = [
  { id: 'trustee', label: 'Trustee', role: 'Managing Trustee', module: 'trustee', defaultDensity: 'comfort', desc: '60-sec cash flow, aging & approvals' },
  { id: 'principal', label: 'Principal', role: 'Academic Director', module: 'teacher', defaultDensity: 'comfort', desc: 'Attendance, HPC, subs & UDISE+' },
  { id: 'accountant', label: 'Accountant', role: 'Head Accountant', module: 'finance', defaultDensity: 'compact', desc: 'F8 counter, GST split & Tally XML' },
  { id: 'counsellor', label: 'Counsellor', role: 'Admissions Head', module: 'crm', defaultDensity: 'comfort', desc: 'Leads, WA drips, KYC & enrol' },
  { id: 'teacher', label: 'Teacher', role: 'Grade 7A Class Teacher', module: 'teacher', defaultDensity: 'comfort', desc: '10-sec offline attendance & diary' },
  { id: 'parent', label: 'Parent', role: 'Rajesh Sharma (2 Kids)', module: 'parent', defaultDensity: 'comfort', desc: '1-tap UPI pay, bus ETA & diary' },
]

export const CAMPUSES = [
  { id: 'all', name: 'All 3 Campuses', board: 'CBSE / ICSE', students: 3420, collected: 148200000, target: 162000000, pendingParent: 11200000, rteGovtDue: 2600000, attendancePct: 93.4, openLeads: 184, conversionPct: 31.2, surplusPerStudent: 14800, status: 'Healthy' },
  { id: 'pune', name: 'Pune Main (CBSE)', board: 'CBSE', students: 1480, collected: 74200000, target: 79000000, pendingParent: 3800000, rteGovtDue: 1200000, attendancePct: 95.1, openLeads: 82, conversionPct: 36.4, surplusPerStudent: 18400, status: 'Healthy' },
  { id: 'jaipur', name: 'Jaipur North (ICSE)', board: 'ICSE', students: 1120, collected: 48600000, target: 54000000, pendingParent: 4400000, rteGovtDue: 900000, attendancePct: 92.8, openLeads: 64, conversionPct: 29.8, surplusPerStudent: 13200, status: 'Watch' },
  { id: 'indore', name: 'Indore City (CBSE)', board: 'CBSE', students: 820, collected: 25400000, target: 29000000, pendingParent: 3000000, rteGovtDue: 500000, attendancePct: 90.6, openLeads: 38, conversionPct: 24.5, surplusPerStudent: 9600, status: 'Action' },
]

export const INITIAL_STUDENTS = [
  { id: 'ADM-101', name: 'Aarav Sharma', grade: '7', sec: 'A', campus: 'pune', guardian: 'Rajesh Sharma', phone: '+91 98765 43210', pending: 18500, busZone: 'Zone B', rte: false, gstClass: 'exempt_999293', tuition: 15000, bus: 3500, fine: 0, concession: 'Sibling 0%', status: 'P', daysOverdue: 12, siblingGroup: 'SHARMA-1', paidTotal: 45000 },
  { id: 'ADM-102', name: 'Diya Sharma', grade: '3', sec: 'B', campus: 'pune', guardian: 'Rajesh Sharma', phone: '+91 98765 43210', pending: 14000, busZone: 'Zone B', rte: false, gstClass: 'exempt_999293', tuition: 10500, bus: 3500, fine: 0, concession: 'Sibling 25% Tuition', status: 'P', daysOverdue: 12, siblingGroup: 'SHARMA-1', paidTotal: 31500 },
  { id: 'ADM-103', name: 'Vihaan Kulkarni', grade: '7', sec: 'A', campus: 'pune', guardian: 'Suresh Kulkarni', phone: '+91 91234 56789', pending: 0, rteDue: 18000, busZone: 'Zone A', rte: true, gstClass: 'exempt_999293', tuition: 0, bus: 0, fine: 0, concession: 'RTE Sec. 12(1)(c)', status: 'P', daysOverdue: 0, paidTotal: 0 },
  { id: 'ADM-104', name: 'Ananya Iyer', grade: '7', sec: 'A', campus: 'pune', guardian: 'Venkat Iyer', phone: '+91 98450 12345', pending: 24500, busZone: 'Zone C', rte: false, gstClass: 'exempt_999293', tuition: 20000, bus: 4000, fine: 500, concession: 'None', status: 'L', daysOverdue: 46, leaveNote: 'Family wedding (Pre-approved)', paidTotal: 25000 },
  { id: 'ADM-105', name: 'Kabir Verma', grade: '7', sec: 'A', campus: 'jaipur', guardian: 'Anil Verma', phone: '+91 99887 76655', pending: 9200, busZone: 'None', rte: false, gstClass: 'exempt_999293', tuition: 9000, bus: 0, fine: 200, concession: 'Staff Ward 50%', status: 'P', daysOverdue: 34, paidTotal: 38000 },
  { id: 'ADM-106', name: 'Meera Patel', grade: '7', sec: 'A', campus: 'pune', guardian: 'Hitesh Patel', phone: '+91 98200 11223', pending: 16000, busZone: 'Zone A', rte: false, gstClass: 'exempt_999293', tuition: 13000, bus: 2800, fine: 200, concession: 'None', status: 'P', daysOverdue: 22, paidTotal: 42000 },
  { id: 'ADM-107', name: 'Rohan Gupta', grade: '7', sec: 'A', campus: 'indore', guardian: 'Manoj Gupta', phone: '+91 98111 22334', pending: 31000, busZone: 'Zone C', rte: false, gstClass: 'exempt_999293', tuition: 25000, bus: 4500, fine: 1500, concession: 'None', status: 'P', daysOverdue: 94, paidTotal: 15000 },
  { id: 'ADM-108', name: 'Zoya Khan', grade: '7', sec: 'A', campus: 'jaipur', guardian: 'Tariq Khan', phone: '+91 97654 32109', pending: 12500, busZone: 'Zone B', rte: false, gstClass: 'exempt_999293', tuition: 9500, bus: 3000, fine: 0, concession: 'Merit 15%', status: 'P', daysOverdue: 68, paidTotal: 37500 },
]

export const INITIAL_WAIVERS = [
  { id: 'WV-201', studentId: 'ADM-107', studentName: 'Rohan Gupta (7A)', campus: 'Indore City', amount: 1500, reason: 'Medical hospitalization — parent submitted discharge sheet', requestedBy: 'S. Deshmukh (Clerk)', status: 'pending', createdAt: '10 mins ago' },
  { id: 'WV-202', studentId: 'ADM-104', studentName: 'Ananya Iyer (7A)', campus: 'Pune Main', amount: 500, reason: 'Bank NEFT delayed 2 days past grace window', requestedBy: 'P. Nair (Accountant)', status: 'pending', createdAt: '42 mins ago' },
]

export const INITIAL_RECEIPTS = [
  { receiptNo: 'QL-26-4021', studentId: 'ADM-106', studentName: 'Meera Patel', amount: 16000, mode: 'UPI', ref: 'UTR63519081234', date: '2026-12-21', gstClass: 'exempt_999293', trust: 'Vidya Education Trust', bounced: false },
  { receiptNo: 'QL-26-4020', studentId: 'ADM-105', studentName: 'Kabir Verma', amount: 9200, mode: 'Cheque', ref: 'HDFC #441092', date: '2026-12-21', gstClass: 'exempt_999293', trust: 'Vidya Education Trust', bounced: false },
  { receiptNo: 'QL-TX-0891', studentId: 'ADM-101', studentName: 'Aarav Sharma', amount: 2950, mode: 'UPI', ref: 'UTR63510019283', date: '2026-12-20', gstClass: 'taxable', trust: 'Campus Uniforms & Books Co. (18% GST)', bounced: false },
]

export const INITIAL_LEADS = [
  { id: 'LD-301', childName: 'Advait Joshi', grade: 'Grade 1', parent: 'Neha Joshi', phone: '+91 98220 44551', source: 'Meta Ads', stage: 'New', slaOverdue: true, siblingMatch: false, kyc: { birth: 'verified', tc: 'na', marks: 'na' }, campus: 'Pune Main', updated: '3h 15m ago' },
  { id: 'LD-302', childName: 'Ishani Rao', grade: 'Grade 6', parent: 'Kiran Rao', phone: '+91 98801 77882', source: 'WhatsApp CTWA', stage: 'Contacted', slaOverdue: false, siblingMatch: true, kyc: { birth: 'verified', tc: 'pending', marks: 'verified' }, campus: 'Pune Main', updated: '25m ago' },
  { id: 'LD-303', childName: 'Reyansh Mehta', grade: 'Nursery', parent: 'Priya Mehta', phone: '+91 98250 11990', source: 'Walk-In QR', stage: 'Tour Booked', slaOverdue: false, siblingMatch: false, kyc: { birth: 'pending', tc: 'na', marks: 'na' }, campus: 'Jaipur North', tourSlot: 'Tomorrow, 10:30 AM', updated: '1h ago' },
  { id: 'LD-304', childName: 'Saanvi Nair', grade: 'Grade 4', parent: 'Deepak Nair', phone: '+91 97400 55661', source: 'Website', stage: 'Offered', slaOverdue: false, siblingMatch: false, kyc: { birth: 'verified', tc: 'verified', marks: 'verified' }, campus: 'Pune Main', updated: '12m ago' },
  { id: 'LD-305', childName: 'Arjun Malhotra', grade: 'Grade 9', parent: 'Vivek Malhotra', phone: '+91 98100 33442', source: 'Meta Ads', stage: 'Offered', slaOverdue: true, siblingMatch: false, kyc: { birth: 'verified', tc: 'reupload', marks: 'verified' }, campus: 'Indore City', updated: '5h ago' },
]

export const CASHFLOW_SERIES = [
  { month: 'Jan', inflow: 185, outflow: 92 },
  { month: 'Feb', inflow: 142, outflow: 95 },
  { month: 'Mar', inflow: 268, outflow: 118 },
]

export const INITIAL_DIARY = [
  { id: 'DR-1', subject: 'Mathematics', title: 'Linear Equations — Ex 4.2 (Q1 to Q6)', meta: '7A · Today, 2:15 PM · Compressed photo 118 KB', ack: 34, total: 42 },
  { id: 'DR-2', subject: 'Science', title: 'Annual Science Fair Consent Form', meta: 'All Grade 7 · Yesterday · Consent required', ack: 39, total: 42 },
]

export const SUB_CANDIDATES = [
  { id: 'T1', name: 'Ms. Kavita Rao', subject: 'Mathematics', load: '3/6 periods today', match: '98% Match', free: true },
  { id: 'T2', name: 'Mr. Sandeep Joshi', subject: 'Physics', load: '2/6 periods today', match: '86% Match', free: true },
  { id: 'T3', name: 'Mrs. Pooja Sen', subject: 'English', load: '5/6 periods today', match: 'Avoid (High fatigue)', free: false },
]

export const TALLY_MAPPING = [
  { head: 'Tuition Fee', ledger: 'Tuition Fee Income (Exempt)', wing: 'Primary / Secondary', gst: 'Exempt (999293)', amount: 342000 },
  { head: 'Bus Transport', ledger: 'Transport Fee Society A/C', wing: 'Fleet Operations', gst: 'Exempt (999294)', amount: 88500 },
  { head: 'Uniform & Books', ledger: 'Ancillary Sales Taxable', wing: 'Campus Store', gst: 'Taxable (18% GST)', amount: 52000 },
]

export const MIGRATION_PRESETS = {
  Entab: [
    { raw: 'GR_NUM', mapped: 'admission_no', conf: '99% Auto', sample: 'ADM-101' },
    { raw: 'STUD_NAME', mapped: 'full_name', conf: '99% Auto', sample: 'Aarav Sharma' },
    { raw: 'FATHER_MOB', mapped: 'phone_e164', conf: '97% Auto', sample: '+91 9876543210' },
    { raw: 'BAL_DUE_Q3', mapped: 'opening_balance', conf: '95% Auto', sample: '₹18,500' },
    { raw: 'IS_RTE_FLAG', mapped: 'is_rte_quota', conf: '92% Review', sample: 'Y -> rte_govt' },
  ],
  Fedena: [
    { raw: 'admission_number', mapped: 'admission_no', conf: '100% Auto', sample: 'ADM-101' },
    { raw: 'guardian_contact', mapped: 'phone_e164', conf: '96% Auto', sample: '+91 9876543210' },
    { raw: 'batch_name', mapped: 'grade_section', conf: '94% Auto', sample: '7 - A' },
    { raw: 'unpaid_fees', mapped: 'opening_balance', conf: '98% Auto', sample: '₹18,500' },
  ],
  Excel: [
    { raw: 'GR#', mapped: 'admission_no', conf: '96% Auto', sample: 'ADM-101' },
    { raw: 'F.Name', mapped: 'guardian_name', conf: '94% Auto', sample: 'Rajesh Sharma' },
    { raw: 'Mob 1', mapped: 'phone_e164', conf: '93% Review', sample: '09845012345 -> +91' },
    { raw: 'Pending Fee', mapped: 'opening_balance', conf: '99% Auto', sample: '₹18,500' },
  ],
}

export const PAYROLL_SAMPLE = [
  { name: 'Mrs. Sunita Verma', role: 'PGT Maths', basic: 48000, hra: 19200, pf: 1800, esi: 0, pt: 200, tds: 3200, net: 62000 },
  { name: 'Mr. Vikram Singh', role: 'Lab Assistant', basic: 14500, hra: 3500, pf: 1740, esi: 135, pt: 150, tds: 0, net: 15975 },
  { name: 'Ramesh Yadav', role: 'Bus Driver (R-04)', basic: 12000, hra: 2500, pf: 1440, esi: 109, pt: 0, tds: 0, net: 12951 },
]

export const UDISE_ITEMS = [
  { field: 'APAAR ID (One Nation One Student)', pct: 91, missing: 132, tag: 'Action' },
  { field: 'PEN (Permanent Education No.)', pct: 98, missing: 28, tag: 'Healthy' },
  { field: 'RTE 12(1)(c) Category Flags', pct: 100, missing: 0, tag: 'Healthy' },
  { field: 'Teacher TET & Training Hours', pct: 94, missing: 6, tag: 'Watch' },
]

export const DEMO_INITIAL_STATE = {
  students: INITIAL_STUDENTS,
  waivers: INITIAL_WAIVERS,
  receipts: INITIAL_RECEIPTS,
  leads: INITIAL_LEADS,
  diary: INITIAL_DIARY,
  leaves: [
    { id: 'LV-1', studentId: 'ADM-104', studentName: 'Ananya Iyer (7A)', dates: '21–22 Dec', reason: 'Family wedding in Chennai', status: 'approved' },
  ],
  circularsAck: { 'DR-2': true },
  nudgedBuckets: [],
  tallySyncedAt: null,
  crmOnlyMode: false,
}
