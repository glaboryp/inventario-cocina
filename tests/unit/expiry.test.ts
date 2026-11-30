import { describe, expect, it, vi } from 'vitest'
import { addMonths, daysBetween, defaultExpiry, expiryStatus, formatDate, todayLocal } from '../../shared/utils/expiry'

const T = '2026-11-30'

describe('expiry', () => {
  it('status', () => {
    expect(expiryStatus('2026-11-29', T)).toBe('expired')
    expect(expiryStatus('2026-11-30', T)).toBe('soon')
    expect(expiryStatus('2027-01-29', T)).toBe('soon')
    expect(expiryStatus('2027-01-30', T)).toBe('ok')
    expect(expiryStatus(null, T)).toBe(null)
  })
  it('adds months', () => {
    expect(addMonths('2026-12-31', 2)).toBe('2027-02-28')
    expect(defaultExpiry('2026-03-12')).toBe('2027-03-12')
    expect(defaultExpiry('2028-02-29')).toBe('2029-02-28')
  })
  it('today uses local components', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 10, 30, 0, 30))
    expect(todayLocal()).toBe('2026-11-30')
    vi.useRealTimers()
  })
})

describe('daysBetween', () => {
  it('ignores DST changes', () => {
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2)
    expect(daysBetween('2026-10-24', '2026-10-26')).toBe(2)
  })
  it('handles same day, negative and year boundary', () => {
    expect(daysBetween('2026-11-30', '2026-11-30')).toBe(0)
    expect(daysBetween('2026-11-30', '2026-10-07')).toBe(-54)
    expect(daysBetween('2026-12-30', '2027-01-02')).toBe(3)
  })
})

describe('formatDate', () => {
  it('formats dd/mm/yyyy and null', () => {
    expect(formatDate('2026-10-07')).toBe('07/10/2026')
    expect(formatDate(null)).toBe('—')
  })
})
