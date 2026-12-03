// Calendar dates without time zones or clocks. A date is an ISO string, 'YYYY-MM-DD', and all
// arithmetic goes through a whole-day number, so daylight saving and the computer's time zone
// can never shift a result. This is the only place that touches JavaScript's Date.
// Pure module: no clock, no I/O.

import type { IsoDate } from '../types'

const MS_PER_DAY = 86_400_000

/** 1 = Monday ... 7 = Sunday */
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7

export const MONDAY: Weekday = 1
export const SATURDAY: Weekday = 6
export const SUNDAY: Weekday = 7

function pad(value: number, width: number): string {
  return String(value).padStart(width, '0')
}

/** Whole days since 1970-01-01 for a calendar date. */
function dayNumber(year: number, month: number, day: number): number {
  const date = new Date(0)
  date.setUTCFullYear(year, month - 1, day)
  return Math.round(date.getTime() / MS_PER_DAY)
}

function fromDayNumber(days: number): IsoDate {
  const date = new Date(days * MS_PER_DAY)
  return `${pad(date.getUTCFullYear(), 4)}-${pad(date.getUTCMonth() + 1, 2)}-${pad(date.getUTCDate(), 2)}`
}

/** Builds a date, or returns null when it does not exist (month 13, Feb 30, ...). */
export function makeDate(year: number, month: number, day: number): IsoDate | null {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return null
  if (year < 1 || year > 9999 || month < 1 || month > 12 || day < 1 || day > 31) return null
  const iso = fromDayNumber(dayNumber(year, month, day))
  return iso === `${pad(year, 4)}-${pad(month, 2)}-${pad(day, 2)}` ? iso : null
}

/** Reads 'YYYY-MM-DD' strictly: it must be a real calendar date. Anything else is null. */
export function parseDate(text: string): IsoDate | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text.trim())
  if (!match) return null
  return makeDate(Number(match[1]), Number(match[2]), Number(match[3]))
}

export function yearOf(date: IsoDate): number {
  return Number(date.slice(0, 4))
}

export function monthOf(date: IsoDate): number {
  return Number(date.slice(5, 7))
}

export function dayOf(date: IsoDate): number {
  return Number(date.slice(8, 10))
}

function toDayNumber(date: IsoDate): number {
  return dayNumber(yearOf(date), monthOf(date), dayOf(date))
}

export function addDays(date: IsoDate, days: number): IsoDate {
  return fromDayNumber(toDayNumber(date) + days)
}

/** Calendar days from `from` to `to` (negative when `to` is earlier). */
export function daysBetween(from: IsoDate, to: IsoDate): number {
  return toDayNumber(to) - toDayNumber(from)
}

/** 1 = Monday ... 7 = Sunday */
export function weekdayOf(date: IsoDate): Weekday {
  // 1970-01-01 was a Thursday (4).
  const fromMonday = (((toDayNumber(date) + 3) % 7) + 7) % 7
  return (fromMonday + 1) as Weekday
}

export function daysInMonth(year: number, month: number): number {
  const nextYear = month === 12 ? year + 1 : year
  const nextMonth = month === 12 ? 1 : month + 1
  return dayNumber(nextYear, nextMonth, 1) - dayNumber(year, month, 1)
}

/** The last `weekday` of the month, e.g. the last Monday of August. */
export function lastWeekdayOfMonth(year: number, month: number, weekday: Weekday): IsoDate {
  let date = fromDayNumber(dayNumber(year, month, daysInMonth(year, month)))
  while (weekdayOf(date) !== weekday) date = addDays(date, -1)
  return date
}

/** Sorting helper: ISO dates compare correctly as plain strings. */
export function compareDates(a: IsoDate, b: IsoDate): number {
  return a < b ? -1 : a > b ? 1 : 0
}
