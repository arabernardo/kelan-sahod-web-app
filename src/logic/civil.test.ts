import { describe, expect, it } from 'vitest'
import {
  addDays,
  compareDates,
  daysBetween,
  daysInMonth,
  lastWeekdayOfMonth,
  makeDate,
  parseDate,
  weekdayOf,
} from './civil'

describe('parseDate', () => {
  it('reads real calendar dates', () => {
    expect(parseDate('2026-11-27')).toBe('2026-11-27')
    expect(parseDate('  2026-11-27\n')).toBe('2026-11-27')
    expect(parseDate('2028-02-29')).toBe('2028-02-29') // leap day
  })

  it('rejects anything else', () => {
    for (const bad of [
      '',
      'today',
      '27-11-2026',
      '2026/11/27',
      '2026-13-01',
      '2026-02-30',
      '2027-02-29',
      '2026-11-27 10:00',
      '2026-1-5',
      '2026-00-10',
      '2026-10-00',
    ]) {
      expect(parseDate(bad), bad).toBeNull()
    }
  })
})

describe('makeDate', () => {
  it('pads and validates', () => {
    expect(makeDate(2026, 3, 4)).toBe('2026-03-04')
    expect(makeDate(2026, 2, 29)).toBeNull()
    expect(makeDate(2024, 2, 29)).toBe('2024-02-29')
    expect(makeDate(2026, 4, 31)).toBeNull()
    expect(makeDate(2026, 12, 31)).toBe('2026-12-31')
    expect(makeDate(2026.5, 1, 1)).toBeNull()
  })
})

describe('addDays and daysBetween', () => {
  it('cross month and year boundaries', () => {
    expect(addDays('2025-12-31', 1)).toBe('2026-01-01')
    expect(addDays('2026-01-01', -1)).toBe('2025-12-31')
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29')
    expect(addDays('2026-02-28', 1)).toBe('2026-03-01')
    expect(addDays('2026-12-03', 0)).toBe('2026-12-03')
  })

  it('count calendar days, including over leap days and daylight-saving changes', () => {
    expect(daysBetween('2026-12-03', '2026-12-15')).toBe(12)
    expect(daysBetween('2026-12-15', '2026-12-03')).toBe(-12)
    expect(daysBetween('2024-02-28', '2024-03-01')).toBe(2)
    expect(daysBetween('2026-03-07', '2026-03-09')).toBe(2) // US clocks change on Mar 8 2026
    expect(daysBetween('2026-10-24', '2026-10-26')).toBe(2) // EU clocks change on Oct 25 2026
  })
})

describe('weekdayOf', () => {
  it('numbers Monday as 1 and Sunday as 7', () => {
    expect(weekdayOf('2025-11-15')).toBe(6) // Saturday
    expect(weekdayOf('2025-12-15')).toBe(1) // Monday
    expect(weekdayOf('2026-02-15')).toBe(7) // Sunday
    expect(weekdayOf('2026-02-28')).toBe(6)
    expect(weekdayOf('2032-02-29')).toBe(7)
    expect(weekdayOf('2028-12-31')).toBe(7)
    expect(weekdayOf('2026-02-01')).toBe(7)
    expect(weekdayOf('1970-01-01')).toBe(4) // Thursday
    expect(weekdayOf('1969-12-31')).toBe(3) // before the epoch
  })
})

describe('daysInMonth and lastWeekdayOfMonth', () => {
  it('know short months and leap years', () => {
    expect(daysInMonth(2026, 2)).toBe(28)
    expect(daysInMonth(2024, 2)).toBe(29)
    expect(daysInMonth(2100, 2)).toBe(28)
    expect(daysInMonth(2026, 4)).toBe(30)
    expect(daysInMonth(2026, 12)).toBe(31)
  })

  it('finds the last Monday of August (National Heroes Day)', () => {
    expect(lastWeekdayOfMonth(2024, 8, 1)).toBe('2024-08-26')
    expect(lastWeekdayOfMonth(2025, 8, 1)).toBe('2025-08-25')
    expect(lastWeekdayOfMonth(2026, 8, 1)).toBe('2026-08-31')
    expect(lastWeekdayOfMonth(2027, 8, 1)).toBe('2027-08-30')
    expect(lastWeekdayOfMonth(2026, 12, 4)).toBe('2026-12-31') // December, a Thursday
  })
})

describe('compareDates', () => {
  it('orders ISO dates', () => {
    expect(compareDates('2026-01-01', '2026-01-02')).toBe(-1)
    expect(compareDates('2026-01-02', '2026-01-01')).toBe(1)
    expect(compareDates('2026-01-01', '2026-01-01')).toBe(0)
    expect(['2026-12-01', '2025-12-31', '2026-02-01'].sort(compareDates)).toEqual([
      '2025-12-31',
      '2026-02-01',
      '2026-12-01',
    ])
  })
})
