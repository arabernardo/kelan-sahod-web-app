// Philippine holiday data. Pure module: no clock, no I/O, no Vue.
//
// Holidays come from two places:
//   1. RECURRING holidays, generated here for ANY year with no proclamation needed:
//      a. fixed-date holidays (fixedHolidays), e.g. Dec 25;
//      b. rule-based holidays (computedHolidays): Holy Week (from Easter) and
//         National Heroes Day (last Monday of August).
//   2. PROCLAIMED holidays, a manual list in src/data/holidays.json, built into the app and
//      refreshed from GitHub: only the ones that cannot be computed (Eid'l Fitr, Eid'l Adha,
//      Chinese New Year, special days).
//
// Both regular holidays and special non-working days count (banks are closed).
// Special WORKING days do not count and must never be added.

import embedded from '../data/holidays.json'
import type { IsoDate, ListSource } from '../types'
import { addDays, lastWeekdayOfMonth, makeDate, MONDAY, monthOf, parseDate, yearOf } from './civil'

export type Holiday = { date: IsoDate; name: string }

/** Shape of data/holidays.json. Unknown fields (like _readme) are ignored. */
export type MovableFile = {
  /** Date this list was last edited. A downloaded list is only accepted when this is the same or newer. */
  updated: IsoDate | null
  holidays: Holiday[]
}

/** The movable holiday list built into the app. Update it every year. */
export const EMBEDDED_MOVABLE_JSON: string = JSON.stringify(embedded)

/**
 * Reads a holiday list. Throws a readable Error for anything that is not the expected shape,
 * including a date that does not exist (the same strictness as the desktop app's parser).
 */
export function parseMovable(json: string): MovableFile {
  const data: unknown = JSON.parse(json)
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    throw new Error('the holiday list must be an object')
  }
  const { updated, holidays } = data as { updated?: unknown; holidays?: unknown }

  let updatedDate: IsoDate | null = null
  if (updated !== undefined && updated !== null) {
    updatedDate = typeof updated === 'string' ? parseDate(updated) : null
    if (updatedDate === null) throw new Error('"updated" is not a valid date')
  }

  const list: Holiday[] = []
  if (holidays !== undefined) {
    if (!Array.isArray(holidays)) throw new Error('"holidays" must be a list')
    for (const entry of holidays) {
      const { date, name } = (entry ?? {}) as { date?: unknown; name?: unknown }
      const valid = typeof date === 'string' ? parseDate(date) : null
      if (valid === null || typeof name !== 'string') throw new Error('a holiday entry is not valid')
      list.push({ date: valid, name })
    }
  }
  return { updated: updatedDate, holidays: list }
}

/** The built-in list, read once. */
export function embeddedMovable(): MovableFile {
  return parseMovable(EMBEDDED_MOVABLE_JSON)
}

// ---------------------------------------------------------------------------
// PART 1: FIXED-DATE holidays (same month/day every year, generated in code)
// ---------------------------------------------------------------------------
const FIXED: ReadonlyArray<readonly [month: number, day: number, name: string]> = [
  [1, 1, "New Year's Day"],
  [4, 9, 'Araw ng Kagitingan'],
  [5, 1, 'Labor Day'],
  [6, 12, 'Independence Day'],
  [8, 21, 'Ninoy Aquino Day'],
  [11, 1, "All Saints' Day"],
  [11, 30, 'Bonifacio Day'],
  [12, 8, 'Feast of the Immaculate Conception'],
  [12, 25, 'Christmas Day'],
  [12, 30, 'Rizal Day'],
  [12, 31, 'Last Day of the Year'],
]

export function fixedHolidays(year: number): Holiday[] {
  const list: Holiday[] = []
  for (const [month, day, name] of FIXED) {
    const date = makeDate(year, month, day)
    if (date) list.push({ date, name })
  }
  return list
}

// ---------------------------------------------------------------------------
// PART 1b: RULE-BASED holidays (the date moves, but a fixed rule gives it)
// ---------------------------------------------------------------------------

/** Easter Sunday (Gregorian calendar), by the Meeus/Jones/Butcher algorithm. */
export function easterSunday(year: number): IsoDate {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31)
  const day = ((h + l - 7 * m + 114) % 31) + 1
  const date = makeDate(year, month, day)
  if (!date) throw new Error(`no Easter date for ${year}`)
  return date
}

/**
 * Holidays that follow a rule instead of a fixed date, so they never need a proclamation:
 *   - Maundy Thursday, Good Friday (regular holidays) and Black Saturday (special
 *     non-working day): the 3, 2 and 1 days before Easter Sunday.
 *   - National Heroes Day: last Monday of August (RA 9492).
 */
export function computedHolidays(year: number): Holiday[] {
  const easter = easterSunday(year)
  return [
    { date: addDays(easter, -3), name: 'Maundy Thursday' },
    { date: addDays(easter, -2), name: 'Good Friday' },
    { date: addDays(easter, -1), name: 'Black Saturday' },
    { date: lastWeekdayOfMonth(year, 8, MONDAY), name: 'National Heroes Day' },
  ]
}

/** Everything we can know for a year without waiting for a proclamation. */
export function recurringHolidays(year: number): Holiday[] {
  return [...fixedHolidays(year), ...computedHolidays(year)]
}

// ---------------------------------------------------------------------------
// PART 2: PROCLAIMED holidays come from the JSON file (see above)
// ---------------------------------------------------------------------------

/** True when the movable list has NO entry at all for `year`. */
export function movableMissingForYear(movable: readonly Holiday[], year: number): boolean {
  return movable.every((holiday) => yearOf(holiday.date) !== year)
}

/** What we know about the list in use. Built by the store, read by paydayInfo. */
export type HolidayStatus = {
  missingForYear: boolean
  /** True when the list was confirmed against the remote file in the last 24 hours. */
  verifiedRecently: boolean
  updated: IsoDate | null
  source: ListSource
}

/** Checks a downloaded list before we trust it. Strict on purpose: the UI shows these names. */
export function validateRemote(file: MovableFile): string | null {
  if (file.updated === null) return 'missing "updated" date'
  if (file.holidays.length === 0) return 'no holidays in file'
  if (file.holidays.length > 500) return 'too many holidays'
  for (const holiday of file.holidays) {
    const year = yearOf(holiday.date)
    if (year < 2000 || year > 2100) return `date out of range: ${holiday.date}`
    const name = holiday.name.trim()
    if (name === '' || [...name].length > 80) return `bad holiday name for ${holiday.date}`
  }
  return null
}

/** Parses and validates a downloaded list. Anything unusable gives null (it is simply not used). */
export function usableRemote(json: string): MovableFile | null {
  try {
    const file = parseMovable(json)
    return validateRemote(file) === null ? file : null
  } catch {
    return null
  }
}

/**
 * Picks the list to use. A validated downloaded list wins only when it is the same age or
 * newer than the built-in one, so an app update is never beaten by an old cache.
 */
export function resolve(
  builtIn: MovableFile,
  downloaded: MovableFile | null,
): { list: MovableFile; source: ListSource } {
  if (downloaded !== null && (downloaded.updated ?? '') >= (builtIn.updated ?? '')) {
    return { list: downloaded, source: 'remote' }
  }
  return { list: builtIn, source: 'embedded' }
}

/** Lookup table: date -> holiday name. */
export class Holidays {
  private readonly byDate = new Map<IsoDate, string>()

  /** Build from explicit entries (used by tests). The first entry wins on duplicates. */
  constructor(entries: Iterable<Holiday> = []) {
    for (const holiday of entries) {
      if (!this.byDate.has(holiday.date)) this.byDate.set(holiday.date, holiday.name)
    }
  }

  /**
   * Recurring holidays (fixed + rule-based) for every year from `firstYear` to `lastYear`,
   * plus the proclaimed list. Use a range wider than the current year: paydays can cross
   * year boundaries.
   */
  static build(firstYear: number, lastYear: number, movable: readonly Holiday[]): Holidays {
    const entries: Holiday[] = []
    for (let year = firstYear; year <= lastYear; year += 1) entries.push(...recurringHolidays(year))
    return new Holidays([...entries, ...movable])
  }

  nameOn(date: IsoDate): string | null {
    return this.byDate.get(date) ?? null
  }

  /** True when `date` is a holiday with exactly this name (ignoring case and edge spaces). */
  isNamed(date: IsoDate, name: string): boolean {
    const found = this.nameOn(date)
    return found !== null && found.trim().toLowerCase() === name.trim().toLowerCase()
  }

  /** All holidays in the given month, in date order. */
  inMonth(year: number, month: number): Array<{ date: IsoDate; name: string }> {
    const found: Array<{ date: IsoDate; name: string }> = []
    for (const [date, name] of this.byDate) {
      if (yearOf(date) === year && monthOf(date) === month) found.push({ date, name })
    }
    return found.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
  }
}
