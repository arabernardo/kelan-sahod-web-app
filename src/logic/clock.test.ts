
import { describe, expect, it } from 'vitest'

import {
  manilaDate,
  pretendDate,
  todayFor,
} from './clock'

const NOW = new Date('2026-12-15T04:00:00Z')

describe('Philippine clock', () => {
  it('returns the current Philippine date', () => {
    expect(manilaDate(NOW)).toBe('2026-12-15')
  })

  it('returns the correct date before Manila midnight', () => {
    const before = new Date(
      '2026-12-15T15:59:59Z',
    )

    expect(manilaDate(before)).toBe('2026-12-15')
  })

  it('returns the next date at Manila midnight', () => {
    const midnight = new Date(
      '2026-12-15T16:00:00Z',
    )

    expect(manilaDate(midnight)).toBe('2026-12-16')
  })

  it('handles the Philippine year boundary', () => {
    const newYear = new Date(
      '2026-12-31T16:00:00Z',
    )

    expect(manilaDate(newYear)).toBe('2027-01-01')
  })
})

describe('Development date simulation', () => {
  it('parses a valid simulated date', () => {
    expect(
      pretendDate('?today=2026-12-18'),
    ).toBe('2026-12-18')
  })

  it('rejects an invalid simulated date', () => {
    expect(
      pretendDate('?today=2026-02-30'),
    ).toBeNull()
  })

  it('returns null when no override exists', () => {
    expect(pretendDate('')).toBeNull()
  })

  it('allows simulation when explicitly enabled', () => {
    expect(
      todayFor(NOW, '?today=2026-12-18', true),
    ).toBe('2026-12-18')
  })

  it('ignores simulation when explicitly disabled', () => {
    expect(
      todayFor(NOW, '?today=2026-12-18', false),
    ).toBe('2026-12-15')
  })

  it('disables simulation by default', () => {
    expect(
      todayFor(NOW, '?today=2026-12-18'),
    ).toBe('2026-12-15')
  })

  it('falls back to the real date for invalid overrides', () => {
    expect(
      todayFor(NOW, '?today=invalid', true),
    ).toBe('2026-12-15')
  })

  it('returns the real date when no override exists', () => {
    expect(
      todayFor(NOW, '', true),
    ).toBe('2026-12-15')
  })
})
