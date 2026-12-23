import { describe, expect, it } from 'vitest'
import { addDays } from './civil'
import { adjustPayday, monthHolidays } from './payday'
import {
  computedHolidays,
  easterSunday,
  EMBEDDED_MOVABLE_JSON,
  embeddedMovable,
  fixedHolidays,
  Holidays,
  movableMissingForYear,
  parseMovable,
  resolve,
  usableRemote,
  validateRemote,
  type Holiday,
  type MovableFile,
} from './holidays'

const file = (updated: string | null, entries: Array<[string, string]>): MovableFile => ({
  updated,
  holidays: entries.map(([date, name]) => ({ date, name })),
})

describe('recurring holidays', () => {
  it('has all eleven fixed holidays for any year', () => {
    const list = fixedHolidays(2031)
    expect(list).toHaveLength(11)
    expect(list).toContainEqual({ date: '2031-12-30', name: 'Rizal Day' })
  })

  it('computes Easter for known years', () => {
    const known: Array<[number, string]> = [
      [2000, '2000-04-23'],
      [2019, '2019-04-21'],
      [2024, '2024-03-31'],
      [2025, '2025-04-20'],
      [2026, '2026-04-05'],
      [2027, '2027-03-28'],
      [2028, '2028-04-16'],
      [2029, '2029-04-01'],
      [2030, '2030-04-21'],
    ]
    for (const [year, date] of known) expect(easterSunday(year), `Easter ${year}`).toBe(date)
  })

  it('covers Holy Week and National Heroes Day', () => {
    const find = (year: number, name: string) => computedHolidays(year).find((h) => h.name === name)?.date
    expect(find(2026, 'Maundy Thursday')).toBe('2026-04-02')
    expect(find(2026, 'Good Friday')).toBe('2026-04-03')
    expect(find(2026, 'Black Saturday')).toBe('2026-04-04')
    expect(find(2026, 'National Heroes Day')).toBe('2026-08-31')
    expect(find(2027, 'Maundy Thursday')).toBe('2027-03-25')
    expect(find(2027, 'Good Friday')).toBe('2027-03-26')
    expect(find(2027, 'Black Saturday')).toBe('2027-03-27')
    expect(find(2027, 'National Heroes Day')).toBe('2027-08-30')
  })

  it('needs no JSON at all for a far-future year', () => {
    const h = Holidays.build(2035, 2035, [])
    expect(h.nameOn('2035-12-25')).toBe('Christmas Day')
    expect(h.nameOn('2035-08-27')).toBe('National Heroes Day')
    expect(h.nameOn(addDays(easterSunday(2035), -2))).toBe('Good Friday')
    expect(h.nameOn('2035-03-03')).toBeNull()
  })
})

describe('Holidays', () => {
  it('merges fixed and proclaimed holidays and spans years', () => {
    const movable: Holiday[] = [{ date: '2026-04-03', name: 'Good Friday' }]
    const h = Holidays.build(2025, 2027, movable)
    expect(h.nameOn('2026-04-03')).toBe('Good Friday')
    expect(h.nameOn('2025-12-25')).toBe('Christmas Day')
    expect(h.nameOn('2027-01-01')).toBe("New Year's Day")
    expect(h.nameOn('2026-03-03')).toBeNull()
  })

  it('lets the proclaimed list add to the recurring ones', () => {
    const h = Holidays.build(2026, 2026, [{ date: '2026-12-24', name: 'Christmas Eve' }])
    expect(h.nameOn('2026-12-24')).toBe('Christmas Eve')
    expect(h.nameOn('2026-12-25')).toBe('Christmas Day')
  })

  it('the first entry wins on duplicate dates', () => {
    const h = new Holidays([
      { date: '2026-01-01', name: 'First' },
      { date: '2026-01-01', name: 'Second' },
    ])
    expect(h.nameOn('2026-01-01')).toBe('First')
  })

  it('lists holidays in a month in date order', () => {
    const h = Holidays.build(2026, 2026, [{ date: '2026-12-24', name: 'Christmas Eve' }])
    expect(h.inMonth(2026, 12)).toEqual([
      { date: '2026-12-08', name: 'Feast of the Immaculate Conception' },
      { date: '2026-12-24', name: 'Christmas Eve' },
      { date: '2026-12-25', name: 'Christmas Day' },
      { date: '2026-12-30', name: 'Rizal Day' },
      { date: '2026-12-31', name: 'Last Day of the Year' },
    ])
    expect(h.inMonth(2026, 3)).toEqual([])
  })

  it('matches names ignoring case and edge spaces', () => {
    const h = new Holidays([{ date: '2027-02-06', name: '  chinese new year ' }])
    expect(h.isNamed('2027-02-06', 'Chinese New Year')).toBe(true)
    expect(h.isNamed('2027-02-06', 'Eid')).toBe(false)
    expect(h.isNamed('2027-02-07', 'Chinese New Year')).toBe(false)
  })

  it('detects a year with no proclaimed entry', () => {
    const movable: Holiday[] = [{ date: '2026-04-03', name: 'Good Friday' }]
    expect(movableMissingForYear(movable, 2026)).toBe(false)
    expect(movableMissingForYear(movable, 2030)).toBe(true)
  })
})

describe('the built-in list (src/data/holidays.json)', () => {
  it('is valid and passes the same check as a download', () => {
    const embedded = embeddedMovable()
    expect(embedded.holidays.length).toBeGreaterThan(0)
    expect(validateRemote(embedded)).toBeNull()
    expect(usableRemote(EMBEDDED_MOVABLE_JSON)).not.toBeNull()
  })

  it.each([2026, 2027])('includes proclaimed Christmas Eve and All Souls Day in %i', (year) => {
    const h = Holidays.build(year, year, embeddedMovable().holidays)
    expect(h.nameOn(`${year}-11-02`)).toBe("All Souls' Day")
    expect(monthHolidays(`${year}-12-23`, h)).toContainEqual(
      expect.objectContaining({ date: `${year}-12-24`, name: 'Christmas Eve', state: 'upcoming' }),
    )
    expect(adjustPayday(`${year}-12-25`, h).actualDate).toBe(`${year}-12-23`)
  })

  it('has no duplicate dates', () => {
    const dates = embeddedMovable().holidays.map((h) => h.date)
    expect(new Set(dates).size).toBe(dates.length)
  })

  it('lists the Chinese New Year the seasonal theme depends on', () => {
    const names = embeddedMovable().holidays.map((h) => h.name)
    expect(names).toContain('Chinese New Year')
  })
})

describe('parseMovable', () => {
  it('ignores unknown fields', () => {
    const parsed = parseMovable('{"_readme":"x","updated":"2026-12-01","holidays":[{"date":"2026-12-24","name":"Christmas Eve"}],"todoVerify":[1]}')
    expect(parsed.updated).toBe('2026-12-01')
    expect(parsed.holidays).toEqual([{ date: '2026-12-24', name: 'Christmas Eve' }])
  })

  it('accepts a list without "updated" or "holidays" (validateRemote then refuses it)', () => {
    expect(parseMovable('{}')).toEqual({ updated: null, holidays: [] })
  })

  it('throws for anything unusable', () => {
    expect(() => parseMovable('{ nope')).toThrow()
    expect(() => parseMovable('[]')).toThrow()
    expect(() => parseMovable('null')).toThrow()
    expect(() => parseMovable('{"updated":"2026-13-01"}')).toThrow()
    expect(() => parseMovable('{"updated":5}')).toThrow()
    expect(() => parseMovable('{"holidays":"x"}')).toThrow()
    expect(() => parseMovable('{"holidays":[{"date":"2026-02-30","name":"X"}]}')).toThrow()
    expect(() => parseMovable('{"holidays":[{"date":"2026-02-20","name":5}]}')).toThrow()
    expect(() => parseMovable('{"holidays":[null]}')).toThrow()
  })
})

describe('validateRemote', () => {
  it('accepts a good file', () => {
    expect(validateRemote(file('2026-12-01', [['2026-12-24', 'Christmas Eve']]))).toBeNull()
  })

  it('rejects bad files', () => {
    expect(validateRemote(file(null, [['2026-12-24', 'X']]))).not.toBeNull()
    expect(validateRemote(file('2026-12-01', []))).not.toBeNull()
    expect(validateRemote(file('2026-12-01', [['1999-01-02', 'Old']]))).not.toBeNull()
    expect(validateRemote(file('2026-12-01', [['2101-01-02', 'Far']]))).not.toBeNull()
    expect(validateRemote(file('2026-12-01', [['2026-12-24', '   ']]))).not.toBeNull()
    expect(validateRemote(file('2026-12-01', [['2026-12-24', 'x'.repeat(81)]]))).not.toBeNull()
    const many = Array.from({ length: 501 }, () => ['2026-12-24', 'X'] as [string, string])
    expect(validateRemote(file('2026-12-01', many))).not.toBeNull()
  })

  it('counts a name by characters, not bytes', () => {
    expect(validateRemote(file('2026-12-01', [['2026-12-24', 'é'.repeat(80)]]))).toBeNull()
  })
})

describe('resolve', () => {
  const builtIn = () => file('2026-11-26', [['2026-04-03', 'Good Friday']])

  it('prefers a newer downloaded list', () => {
    const { list, source } = resolve(builtIn(), file('2026-12-01', [['2026-12-24', 'Christmas Eve']]))
    expect(source).toBe('remote')
    expect(list.holidays[0].name).toBe('Christmas Eve')
  })

  it('counts an equally old downloaded list as remote', () => {
    expect(resolve(builtIn(), file('2026-11-26', [['2026-04-03', 'Good Friday']])).source).toBe('remote')
  })

  it('an app update beats an older download', () => {
    const { list, source } = resolve(builtIn(), file('2026-10-01', [['2026-10-02', 'Old']]))
    expect(source).toBe('embedded')
    expect(list.holidays[0].name).toBe('Good Friday')
  })

  it('uses the built-in list when nothing was downloaded', () => {
    expect(resolve(builtIn(), null).source).toBe('embedded')
  })
})

describe('usableRemote', () => {
  it('gives null for broken or invalid text, and the list for a good one', () => {
    expect(usableRemote('{ nope')).toBeNull()
    expect(usableRemote('')).toBeNull()
    expect(usableRemote('{}')).toBeNull()
    expect(usableRemote('{"updated":"2026-12-01","holidays":[{"date":"2026-12-24","name":"Christmas Eve"}]}')).not.toBeNull()
  })
})
