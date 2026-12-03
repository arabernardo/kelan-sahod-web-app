// Shared types. The payday types describe what src/logic returns; dates are ISO strings: YYYY-MM-DD.

export type IsoDate = string

export type Schedule = {
  firstDay: number
  secondDay: number
}

/** App language: Tagalog (conyo) or English */
export type Language = 'tl' | 'en'

/** Seasonal theme (rules and priority are in src/logic/season.ts) */
export type Season = 'christmas' | 'newYear' | 'chineseNewYear' | 'valentines'

/** Light/dark choice: follow the system, or always light, or always dark */
export type Appearance = 'system' | 'light' | 'dark'

export type AdjustReason =
  | { kind: 'saturday'; date: IsoDate }
  | { kind: 'sunday'; date: IsoDate }
  | { kind: 'holiday'; date: IsoDate; name: string }

export type AdjustedPayday = {
  actualDate: IsoDate
  nominalDate: IsoDate
  wasAdjusted: boolean
  /** 1 = Monday ... 7 = Sunday */
  actualWeekday: number
  /** Skipped days, from the nominal date going backwards */
  reasons: AdjustReason[]
}

export type HolidayState = 'past' | 'today' | 'upcoming'

export type MonthHoliday = {
  date: IsoDate
  name: string
  /** 1 = Monday ... 7 = Sunday */
  weekday: number
  state: HolidayState
}

export type ListSource = 'embedded' | 'remote'

export type PaydayInfo = {
  today: IsoDate
  daysLeft: number
  nextPayday: AdjustedPayday
  previousPayday: AdjustedPayday
  /** 0 = just got paid, 1 = payday is today */
  progress: number
  /** The movable holiday list has no entry at all for the current year */
  holidayDataMissingForYear: boolean
  /** Payday is within ~10 days and the list was not confirmed against GitHub in the last 24h */
  holidayListMayBeOutdated: boolean
  /** Date the holiday list in use was last edited (YYYY-MM-DD) */
  holidayListUpdated: IsoDate | null
  holidayListSource: ListSource
  /** Every holiday in the current month, in date order */
  monthHolidays: MonthHoliday[]
  /** The seasonal theme for today, or null (default look). Settings can still switch it off. */
  season: Season | null
}
