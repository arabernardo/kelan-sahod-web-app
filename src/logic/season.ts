// Seasonal themes, pure part: which theme (if any) applies on a given day.
//
// Exactly ONE theme (or none) is chosen per day, using the Philippine date. Vue never does
// this date math: it only reads the `season` that paydayInfo returns.
//
// Priority, highest first (so overlaps are settled here and nowhere else):
//   1. Valentine's       Feb 13 to 14
//   2. Chinese New Year  the eve and the day, read from the holiday list (holidays.json)
//   3. Christmas         Dec 1 to 31
//   4. New Year          Jan 1 to 6 (until Three Kings)
// Every other day has no theme (the default green).

import type { IsoDate, Season } from '../types'
import { addDays, dayOf, monthOf } from './civil'
import type { Holidays } from './holidays'

/** Last day of the New Year theme in January (Three Kings, "Tatlong Hari"). */
export const LAST_JANUARY_DAY = 6

/** The holiday name that marks Chinese New Year in holidays.json. Must match that entry. */
export const CHINESE_NEW_YEAR_NAME = 'Chinese New Year'

function isValentines(today: IsoDate): boolean {
  return monthOf(today) === 2 && (dayOf(today) === 13 || dayOf(today) === 14)
}

/**
 * Chinese New Year is the day itself, or the day before it. If the holiday list has no
 * "Chinese New Year" entry for the year, there is simply no theme.
 */
function isChineseNewYearWindow(today: IsoDate, holidays: Holidays): boolean {
  return (
    holidays.isNamed(today, CHINESE_NEW_YEAR_NAME) ||
    holidays.isNamed(addDays(today, 1), CHINESE_NEW_YEAR_NAME)
  )
}

/** null when no theme applies today. */
export function seasonFor(today: IsoDate, holidays: Holidays): Season | null {
  if (isValentines(today)) return 'valentines'
  if (isChineseNewYearWindow(today, holidays)) return 'chineseNewYear'
  const month = monthOf(today)
  if (month === 12) return 'christmas'
  if (month === 1 && dayOf(today) <= LAST_JANUARY_DAY) return 'newYear'
  return null
}
