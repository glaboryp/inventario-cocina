import { describe, expect, it, vi } from 'vitest'
import { addMonths, defaultExpiry, expiryStatus, todayLocal } from '../../shared/utils/expiry'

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
