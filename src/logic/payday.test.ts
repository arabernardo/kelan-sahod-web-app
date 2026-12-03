import { describe, expect, it } from 'vitest'
import { Holidays, type Holiday } from './holidays'
import {
  adjustPayday,
  monthHolidays,
  nextPayday,
  nominalPayday,
  paydayInfo,
  previousPayday,
  scheduleProblem,
} from './payday'
import type { Schedule } from '../types'

const S1531: Schedule = { firstDay: 15, secondDay: 31 }
const cal = (extra: Holiday[] = []) => Holidays.build(2024, 2031, extra)
const status = { missingForYear: false, verifiedRecently: false, updated: '2026-12-02', source: 'embedded' as const }

describe('scheduleProblem', () => {
  it('accepts valid schedules and rejects bad ones', () => {
    expect(scheduleProblem(S1531)).toBeNull()
    expect(scheduleProblem({ firstDay: 1, secondDay: 2 })).toBeNull()
    expect(scheduleProblem({ firstDay: 0, secondDay: 15 })).not.toBeNull()
    expect(scheduleProblem({ firstDay: 15, secondDay: 32 })).not.toBeNull()
    expect(scheduleProblem({ firstDay: 15, secondDay: 15 })).not.toBeNull()
    expect(scheduleProblem({ firstDay: 1.5, secondDay: 15 })).not.toBeNull()
  })
})

describe('nominalPayday', () => {
  it('clamps to the last day of short months', () => {
    expect(nominalPayday(2026, 2, 31)).toBe('2026-02-28')
    expect(nominalPayday(2028, 2, 31)).toBe('2028-02-29')
    expect(nominalPayday(2026, 4, 31)).toBe('2026-04-30')
    expect(nominalPayday(2026, 12, 31)).toBe('2026-12-31')
  })
})

describe('adjustPayday', () => {
  it('keeps a working day', () => {
    const p = adjustPayday('2026-12-15', cal()) // Tuesday
    expect(p.actualDate).toBe('2026-12-15')
    expect(p.wasAdjusted).toBe(false)
    expect(p.reasons).toEqual([])
  })

  it('moves a Saturday back to Friday', () => {
    const p = adjustPayday('2025-11-15', cal())
    expect(p.actualDate).toBe('2025-11-14')
    expect(p.actualWeekday).toBe(5)
    expect(p.reasons.map((r) => r.kind)).toEqual(['saturday'])
  })

  it('moves a Sunday back to Friday', () => {
    const p = adjustPayday('2026-02-15', cal())
    expect(p.actualDate).toBe('2026-02-13')
    expect(p.reasons.map((r) => r.kind)).toEqual(['sunday', 'saturday'])
  })

  it('never moves forward: Monday holiday goes back over the weekend', () => {
    const p = adjustPayday('2026-08-31', cal()) // National Heroes Day, Monday
    expect(p.actualDate).toBe('2026-08-28')
    expect(p.reasons).toHaveLength(3)
    expect(p.reasons[0]).toMatchObject({ kind: 'holiday', date: '2026-08-31', name: 'National Heroes Day' })
  })

  it('Dec 31 2028 (a Sunday and a holiday) moves earlier', () => {
    const p = adjustPayday('2028-12-31', cal())
    expect(p.actualDate < '2028-12-31').toBe(true)
    expect(p.wasAdjusted).toBe(true)
  })

  it('skips consecutive holidays', () => {
    const extra: Holiday[] = [{ date: '2026-04-02', name: 'Maundy Thursday' }]
    const p = adjustPayday('2026-04-03', cal(extra)) // Good Friday
    expect(p.actualDate).toBe('2026-04-01')
  })
})

describe('nextPayday', () => {
  it('is today when today is payday', () => {
    const { payday, daysLeft } = nextPayday('2026-12-15', S1531, cal())
    expect(payday.actualDate).toBe('2026-12-15')
    expect(daysLeft).toBe(0)
  })

  it('counts days to the next one', () => {
    const { payday, daysLeft } = nextPayday('2026-12-03', S1531, cal())
    expect(payday.actualDate).toBe('2026-12-15')
    expect(daysLeft).toBe(12)
  })

  it('picks a payday that was moved earlier into this month', () => {
    // Nominal Nov 15 2025 is Saturday, actual is Nov 14. Today Nov 14 -> payday today.
    expect(nextPayday('2025-11-14', S1531, cal()).daysLeft).toBe(0)
    // Today Nov 15 -> next is month end.
    expect(nextPayday('2025-11-15', S1531, cal()).payday.actualDate).toBe('2025-11-28')
  })

  it('rolls into January', () => {
    const { payday } = nextPayday('2026-12-31', { firstDay: 5, secondDay: 20 }, cal())
    expect(payday.actualDate).toBe('2027-01-05')
  })

  it('a day-1 payday can be adjusted into the previous month', () => {
    const { payday } = nextPayday('2026-12-20', { firstDay: 1, secondDay: 15 }, cal())
    // Jan 1 is a holiday and a Friday, so it moves back to Dec 31 (holiday) ... Dec 29
    expect(payday.nominalDate).toBe('2027-01-01')
    expect(payday.actualDate < '2027-01-01').toBe(true)
  })

  it('31 and 15 in a 30-day month', () => {
    const { payday } = nextPayday('2026-04-16', S1531, cal())
    expect(payday.nominalDate).toBe('2026-04-30')
    expect(payday.actualDate).toBe('2026-04-30')
  })

  it('collapsed 29/31 in February never repeats a date', () => {
    const dates: string[] = []
    let day = '2026-02-01'
    for (let i = 0; i < 6; i += 1) {
      const { payday } = nextPayday(day, { firstDay: 29, secondDay: 31 }, cal())
      dates.push(payday.actualDate)
      const [y, m, d] = payday.actualDate.split('-').map(Number)
      day = new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10)
    }
    expect(new Set(dates).size).toBe(dates.length)
  })
})

describe('previousPayday', () => {
  it('is strictly before today', () => {
    expect(previousPayday('2026-12-15', S1531, cal()).actualDate).toBe('2026-11-27') // Nov 30 is Bonifacio Day
    expect(previousPayday('2026-12-16', S1531, cal()).actualDate).toBe('2026-12-15')
  })
})

describe('paydayInfo', () => {
  it('progress goes from 0 to 1 across the cycle', () => {
    expect(paydayInfo('2026-12-01', S1531, cal(), status).progress).toBeCloseTo(4 / 18, 5) // previous payday Nov 27, next Dec 15
    expect(paydayInfo('2026-12-15', S1531, cal(), status).progress).toBe(1)
    expect(paydayInfo('2026-12-16', S1531, cal(), status).progress).toBeLessThan(0.1)
  })

  it('shows the outdated hint only within 10 days and when not verified', () => {
    expect(paydayInfo('2026-12-10', S1531, cal(), status).holidayListMayBeOutdated).toBe(true)
    expect(paydayInfo('2026-12-04', S1531, cal(), status).holidayListMayBeOutdated).toBe(false) // 11 days
    expect(paydayInfo('2026-12-10', S1531, cal(), { ...status, verifiedRecently: true }).holidayListMayBeOutdated).toBe(false)
  })

  it('carries list status and season', () => {
    const info = paydayInfo('2026-12-03', S1531, cal(), { ...status, missingForYear: true })
    expect(info.holidayDataMissingForYear).toBe(true)
    expect(info.holidayListUpdated).toBe('2026-12-02')
    expect(info.season).toBe('christmas')
  })

  it('serializes to the shape the UI reads', () => {
    const info = paydayInfo('2026-12-03', S1531, cal(), status)
    expect(Object.keys(info).sort()).toEqual(
      [
        'daysLeft', 'holidayDataMissingForYear', 'holidayListMayBeOutdated', 'holidayListSource',
        'holidayListUpdated', 'monthHolidays', 'nextPayday', 'previousPayday', 'progress', 'season', 'today',
      ].sort(),
    )
  })
})

describe('monthHolidays', () => {
  it('marks past, today and upcoming', () => {
    const list = monthHolidays('2026-12-25', cal())
    expect(list.map((h) => h.state)).toEqual(['past', 'today', 'upcoming', 'upcoming'])
    expect(list[1].name).toBe('Christmas Day')
  })
})
