import { describe, it, expect } from 'vitest'
import { fmtINR, maskPhone, getCurrentIndianFY } from './formatters.js'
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
