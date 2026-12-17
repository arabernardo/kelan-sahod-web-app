import { describe, expect, it } from 'vitest'
import { manilaDate, pretendDate, todayFor } from './clock'
import { parseAppearance, parseLanguage, parseSeasonalTheme, resolveMode } from './prefs'

describe('saved settings', () => {
  it('fall back to the defaults', () => {
    expect(parseLanguage(undefined)).toBe('tl')
    expect(parseLanguage('fr')).toBe('tl')
    expect(parseLanguage('en')).toBe('en')
    expect(parseSeasonalTheme(undefined)).toBe(true)
    expect(parseSeasonalTheme('no')).toBe(true)
    expect(parseSeasonalTheme(false)).toBe(false)
    expect(parseAppearance(null)).toBe('system')
    expect(parseAppearance('blue')).toBe('system')
    expect(parseAppearance('dark')).toBe('dark')
  })
})

describe('resolveMode', () => {
  it('follows the device only for "system"', () => {
    expect(resolveMode('system', true)).toBe('dark')
    expect(resolveMode('system', false)).toBe('light')
    expect(resolveMode('light', true)).toBe('light')
    expect(resolveMode('dark', false)).toBe('dark')
  })
})

describe('Manila date', () => {
  it('uses the Philippine calendar day, not UTC', () => {
    expect(manilaDate(new Date('2026-12-03T17:00:00Z'))).toBe('2026-12-04') // 01:00 in Manila
    expect(manilaDate(new Date('2026-12-03T15:59:00Z'))).toBe('2026-12-03')
    expect(manilaDate(new Date('2026-12-31T16:00:00Z'))).toBe('2027-01-01')
  })

  it('?today= overrides, but only with a real date', () => {
    expect(pretendDate('?today=2026-12-15')).toBe('2026-12-15')
    expect(pretendDate('?today=2026-02-30')).toBeNull()
    expect(pretendDate('?today=soon')).toBeNull()
    expect(pretendDate('')).toBeNull()
    const now = new Date('2026-12-03T03:00:00Z')
    expect(todayFor(now, '?today=2027-02-05', true)).toBe('2027-02-05')
    expect(todayFor(now, '?today=nope', true)).toBe('2026-12-03')
  })
})
