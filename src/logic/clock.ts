// Today's date in the Philippines (the payday rules are Philippine). Pure: the clock is passed in.

import type { IsoDate } from '../types'
import { parseDate } from './civil'

const manila = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Manila',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** 'YYYY-MM-DD' in Asia/Manila for an instant. */
export function manilaDate(now: Date): IsoDate {
  return manila.format(now)
}

/**
 * `?today=2026-12-15` in the address pretends it is another day (to see the payday screen).
 * Returns null when the parameter is missing or is not a real date.
 */
export function pretendDate(search: string): IsoDate | null {
  const value = new URLSearchParams(search).get('today')
  return value ? parseDate(value) : null
}

/**
 * Returns the current Philippine date.
 * Date simulation must be explicitly enabled
 * by the caller for development purposes.
 */
export function todayFor(
  now: Date,
  search: string,
  allowOverride = false,
): IsoDate {
  if (allowOverride) {
    return pretendDate(search) ?? manilaDate(now)
  }

  return manilaDate(now)
}
