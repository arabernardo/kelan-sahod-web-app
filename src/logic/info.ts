// The one function the app calls: schedule + today + holiday list in, everything the UI needs out.
// Pure module: today and the downloaded list are passed in, nothing is read from a clock or disk.

import type { IsoDate, PaydayInfo, Schedule } from '../types'
import { parseDate, yearOf } from './civil'
import {
  embeddedMovable,
  Holidays,
  movableMissingForYear,
  resolve,
  usableRemote,
  type HolidayStatus,
  type MovableFile,
} from './holidays'
import { paydayInfo, scheduleProblem } from './payday'

export type InfoInput = {
  schedule: Schedule
  /** Today in the Philippines, 'YYYY-MM-DD' */
  today: string
  /** The last downloaded holiday list (raw JSON text), if any. Unusable text is ignored. */
  downloadedJson?: string | null
  /** The downloaded list was confirmed against GitHub in the last day */
  verifiedRecently?: boolean
  /** Replaces the built-in list. For tests only: the app always uses the built-in one. */
  embedded?: MovableFile
}

/** Throws an Error with a readable message for a bad schedule or date. */
export function computePaydayInfo(input: InfoInput): PaydayInfo {
  const problem = scheduleProblem(input.schedule)
  if (problem !== null) throw new Error(`invalid schedule: ${problem}`)

  const today: IsoDate | null = parseDate(input.today)
  if (today === null) throw new Error(`today must look like 2026-12-03, got "${input.today}"`)

  const downloaded = input.downloadedJson ? usableRemote(input.downloadedJson) : null
  const { list, source } = resolve(input.embedded ?? embeddedMovable(), downloaded)

  // A payday can move across a year boundary, so load a few years around today.
  const year = yearOf(today)
  const holidays = Holidays.build(year - 2, year + 2, list.holidays)

  const status: HolidayStatus = {
    missingForYear: movableMissingForYear(list.holidays, year),
    verifiedRecently: source === 'remote' && (input.verifiedRecently ?? false),
    updated: list.updated,
    source,
  }
  return paydayInfo(today, input.schedule, holidays, status)
}
