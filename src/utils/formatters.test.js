import { describe, it, expect } from 'vitest'
import { fmtINR, maskPhone, getCurrentIndianFY, formatDateTimeWithTz, formatTimeRangeWithTz, localDateTimeIsoWithOffset, getTodayIstIso } from './formatters.js'
import { xmlEscape, csvCell } from '../data/mockData.js'

describe('formatters (QLV2-131)', () => {
  it('formats paise into Indian INR notation accurately', () => {
    expect(fmtINR(0)).toBe('₹0')
    expect(fmtINR(1950000)).toBe('₹19,500')
    expect(fmtINR(125050)).toBe('₹1,250.50')
  })

  it('masks phone numbers leaving only last 4 digits', () => {
    expect(maskPhone('+919876543210')).toBe('+91 ••••••3210')
    expect(maskPhone('')).toBe('—')
    expect(maskPhone('12')).toBe('••••')
  })

  it('computes dynamic Indian FY (April 1 – March 31)', () => {
    expect(getCurrentIndianFY(new Date('2026-12-28'))).toEqual({
      fyCode: '2026-27',
      fromDate: '2026-04-01',
      toDate: '2027-03-31',
      currentMonth: '2026-12',
    })
    expect(getCurrentIndianFY(new Date('2027-02-15'))).toEqual({
      fyCode: '2026-27',
      fromDate: '2026-04-01',
      toDate: '2027-03-31',
      currentMonth: '2027-02',
    })
    expect(getCurrentIndianFY(new Date('2027-04-01'))).toEqual({
      fyCode: '2027-28',
      fromDate: '2027-04-01',
      toDate: '2028-03-31',
      currentMonth: '2027-04',
    })
  })
})

describe('CWE-1236 CSV & XML 1.0 escaping (mockData.js)', () => {
  it('escapes XML special characters and strips invalid control chars', () => {
    expect(xmlEscape('Aarav & Co <"7A">\u0000')).toBe('Aarav &amp; Co &lt;&quot;7A&quot;&gt;')
  })

  it('neutralizes spreadsheet formula-injection payloads', () => {
    expect(csvCell('=CMD|calc')).toMatch(/^"'=/)
    expect(csvCell('  @SUM(A1)')).toMatch(/^"'/)
    expect(csvCell('+1+1')).toMatch(/^"'\+/)
    expect(csvCell('Normal Student')).toBe('"Normal Student"')
  })
})

describe('timezone formatting (QLV2-169)', () => {
  it('formats ISO timestamps explicitly in IST', () => {
    const out = formatDateTimeWithTz('2026-12-29T11:30:00Z')
    expect(out).toContain('IST')
    expect(out).toContain('5:00')
    expect(formatDateTimeWithTz('')).toBe('—')
  })

  it('appends IST suffix cleanly to period ranges without duplicating', () => {
    expect(formatTimeRangeWithTz('08:30–09:15')).toBe('08:30–09:15 IST')
    expect(formatTimeRangeWithTz('08:30–09:15 IST')).toBe('08:30–09:15 IST')
  })

  it('preserves explicit IST offset for follow-up datetimes instead of UTC Z', () => {
    expect(localDateTimeIsoWithOffset('2026-12-30')).toBe('2026-12-30T10:00:00+05:30')
    expect(localDateTimeIsoWithOffset('')).toBeNull()
  })

  it('computes today ISO date in Asia/Kolkata across UTC midnight boundary (QLV2-185)', () => {
    expect(getTodayIstIso(new Date('2026-12-29T20:00:00Z'))).toBe('2026-12-30')
    expect(getTodayIstIso(new Date('2026-12-29T18:29:00Z'))).toBe('2026-12-29')
  })
})
