// Reading saved settings safely, plus the two small "which look" rules.
// A saved value that is missing or unusable always falls back to the same default.

import type { Appearance, Language } from '../types'

export const APPEARANCES: readonly Appearance[] = ['system', 'light', 'dark']

/** Anything missing or unknown means Tagalog. */
export function parseLanguage(saved: unknown): Language {
  return saved === 'en' ? 'en' : 'tl'
}

/** On unless explicitly turned off. */
export function parseSeasonalTheme(saved: unknown): boolean {
  return saved !== false
}

/** Anything missing or unknown means "system". */
export function parseAppearance(saved: unknown): Appearance {
  return APPEARANCES.includes(saved as Appearance) ? (saved as Appearance) : 'system'
}

/** Which look to draw: the user's choice, or the device's when the choice is "system". */
export function resolveMode(choice: Appearance, systemDark: boolean): 'light' | 'dark' {
  if (choice === 'light') return 'light'
  if (choice === 'dark') return 'dark'
  return systemDark ? 'dark' : 'light'
}
