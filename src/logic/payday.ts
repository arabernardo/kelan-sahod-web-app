// Payday logic. Pure module: no Vue, no storage, no clock.
// "Today" is always a function PARAMETER so tests can use fixed dates.
//
// Rule: if the nominal payday falls on a Saturday, Sunday or holiday, the actual
// payday is the nearest PREVIOUS working day. Paydays never move forward.

import type {
  AdjustedPayday,
  AdjustReason,
  HolidayState,
  IsoDate,
  MonthHoliday,
  PaydayInfo,
  Schedule,
} from '../types'
import {
  addDays,
  compareDates,
  daysBetween,
  daysInMonth,
  makeDate,
  monthOf,
  SATURDAY,
  SUNDAY,
  weekdayOf,
  yearOf,
} from './civil'
import type { HolidayStatus, Holidays } from './holidays'
import { seasonFor } from './season'

/** The "maybe outdated" hint shows when payday is this many days away or closer. */
export const HINT_WINDOW_DAYS = 10

/**
 * Twice-a-month schedule. A day of 29-31 means "last day of the month" when the
 * month is shorter (so the preset "15 & 30/31" is stored as 15 and 31).
 * Returns a readable problem, or null when the schedule is fine.
 */
export function scheduleProblem(schedule: Schedule): string | null {
  const inRange = (day: number) => Number.isInteger(day) && day >= 1 && day <= 31
  if (!inRange(schedule.firstDay) || !inRange(schedule.secondDay)) {
    return 'payday days must be between 1 and 31'
  }
  if (schedule.firstDay === schedule.secondDay) return 'the two payday days must be different'
  return null
}

/** True for a usable schedule (used when reading saved settings). */
export function isSchedule(value: unknown): value is Schedule {
  if (typeof value !== 'object' || value === null) return false
  const { firstDay, secondDay } = value as Record<string, unknown>
  return (
    typeof firstDay === 'number' &&
    typeof secondDay === 'number' &&
    scheduleProblem({ firstDay, secondDay }) === null
  )
}

/** The date from the schedule, clamped to the last day of short months. */
export function nominalPayday(year: number, month: number, day: number): IsoDate {
  const date = makeDate(year, month, Math.min(day, daysInMonth(year, month)))
  if (!date) throw new Error(`invalid payday date ${year}-${month}-${day}`)
  return date
}

/** Step back one day at a time until we land on a working day (Monday-Friday and not a holiday). */
export function adjustPayday(nominal: IsoDate, holidays: Holidays): AdjustedPayday {
  const reasons: AdjustReason[] = []
  let date = nominal

  // The bound is only a safety net; real calendars need a handful of steps at most.
  for (let step = 0; step < 366; step += 1) {
    const weekday = weekdayOf(date)
    if (weekday === SATURDAY) {
      reasons.push({ kind: 'saturday', date })
    } else if (weekday === SUNDAY) {
      reasons.push({ kind: 'sunday', date })
    } else {
      const name = holidays.nameOn(date)
      if (name === null) break
      reasons.push({ kind: 'holiday', date, name })
    }
    date = addDays(date, -1)
  }

  return {
    actualDate: date,
    nominalDate: nominal,
    wasAdjusted: date !== nominal,
    actualWeekday: weekdayOf(date),
    reasons,
  }
}

function shiftMonth(year: number, month: number, offset: number): [number, number] {
  const index = year * 12 + (month - 1) + offset
  return [Math.floor(index / 12), (((index % 12) + 12) % 12) + 1]
}

/**
 * Every payday around `today` (two months back to two months ahead), ADJUSTED first
 * and then sorted by ACTUAL date. An adjusted payday can land earlier than its
 * nominal date, even in an earlier month or year, so we never sort by nominal date.
 */
function candidates(today: IsoDate, schedule: Schedule, holidays: Holidays): AdjustedPayday[] {
  const all: AdjustedPayday[] = []
  for (let offset = -2; offset <= 2; offset += 1) {
    const [year, month] = shiftMonth(yearOf(today), monthOf(today), offset)
    for (const day of [schedule.firstDay, schedule.secondDay]) {
      all.push(adjustPayday(nominalPayday(year, month, day), holidays))
    }
  }
  // Array.sort is stable, so equal dates keep their order (like the desktop app).
  all.sort((a, b) => compareDates(a.actualDate, b.actualDate))
  // Two nominal days can collapse to the same actual day (e.g. 30 & 31 in February).
  return all.filter((payday, index) => index === 0 || payday.actualDate !== all[index - 1].actualDate)
}

/**
 * The earliest ACTUAL payday that is today or later, plus the calendar days left.
 * If today is the actual payday, days left is 0.
 */
export function nextPayday(
  today: IsoDate,
  schedule: Schedule,
  holidays: Holidays,
): { payday: AdjustedPayday; daysLeft: number } {
  const next = candidates(today, schedule, holidays).find((payday) => payday.actualDate >= today)
  // Unreachable: candidates reach two months ahead and an adjustment moves a payday back by a few days at most.
  if (!next) throw new Error('no payday within two months ahead')
  return { payday: next, daysLeft: daysBetween(today, next.actualDate) }
}

/** The latest ACTUAL payday strictly before today (start of the current cycle). */
export function previousPayday(today: IsoDate, schedule: Schedule, holidays: Holidays): AdjustedPayday {
  const before = candidates(today, schedule, holidays)
    .reverse()
    .find((payday) => payday.actualDate < today)
  if (!before) throw new Error('no payday within two months back')
  return before
}

/** All holidays in `today`'s month, each marked past, today or upcoming. */
export function monthHolidays(today: IsoDate, holidays: Holidays): MonthHoliday[] {
  return holidays.inMonth(yearOf(today), monthOf(today)).map(({ date, name }) => {
    const state: HolidayState = date < today ? 'past' : date === today ? 'today' : 'upcoming'
    return { date, name, weekday: weekdayOf(date), state }
  })
}

/** Everything the UI needs, computed from `today`. */
export function paydayInfo(
  today: IsoDate,
  schedule: Schedule,
  holidays: Holidays,
  status: HolidayStatus,
): PaydayInfo {
  const { payday: next, daysLeft } = nextPayday(today, schedule, holidays)
  const previous = previousPayday(today, schedule, holidays)

  const cycleDays = Math.max(1, daysBetween(previous.actualDate, next.actualDate))
  const elapsedDays = daysBetween(previous.actualDate, today)
  const progress = Math.min(1, Math.max(0, elapsedDays / cycleDays))

  return {
    today,
    daysLeft,
    nextPayday: next,
    previousPayday: previous,
    progress,
    holidayDataMissingForYear: status.missingForYear,
    holidayListMayBeOutdated: daysLeft <= HINT_WINDOW_DAYS && !status.verifiedRecently,
    holidayListUpdated: status.updated,
    holidayListSource: status.source,
    monthHolidays: monthHolidays(today, holidays),
    season: seasonFor(today, holidays),
  }
}
