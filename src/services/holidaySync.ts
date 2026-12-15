// Downloads the latest holiday list and keeps it for next time. The date logic never sees fetch:
// it only gets the saved text and a "verified recently" flag.

import { usableRemote } from '../logic/holidays'
import { readSaved, writeSaved } from './storage'

// Keep in step with the repository name (README says where the list is edited).
export const HOLIDAYS_URL =
  'https://raw.githubusercontent.com/arabernardo/kelan-sahod-web-app/main/src/data/holidays.json'
export const FEEDBACK_URL =
  'https://docs.google.com/forms/d/e/1FAIpQLSc-5TsLVlsRdxvEEJ9pXt7R2MU6n6JQtPVvpBa4hLJtuX84UA/viewform'

/** A downloaded list counts as "verified" for a day. */
export const VERIFIED_MS = 24 * 60 * 60 * 1000
/** How often to try again while the page stays open. */
export const SYNC_EVERY_MS = 6 * 60 * 60 * 1000

export type CachedList = { text: string; fetchedAt: number }

export function readCachedList(): CachedList | null {
  const saved = readSaved('holidays') as Partial<CachedList> | undefined
  return saved && typeof saved.text === 'string' && typeof saved.fetchedAt === 'number'
    ? { text: saved.text, fetchedAt: saved.fetchedAt }
    : null
}

export function isVerified(cached: CachedList | null, now: number): boolean {
  return cached !== null && now - cached.fetchedAt < VERIFIED_MS
}

/**
 * Resolves true when a valid list was downloaded.
 * Persistence failures are logged separately.
 * Throws on network or content errors.
 */
export async function downloadHolidays(now: () => number = Date.now): Promise<boolean> {
  const response = await fetch(HOLIDAYS_URL, { cache: 'no-store' })
  if (!response.ok) throw new Error(`holiday list: HTTP ${response.status}`)
  const text = await response.text()
  if (usableRemote(text) === null) throw new Error('the downloaded holiday list is not valid')
  const persisted = await writeSaved('holidays', {
    text,
    fetchedAt: now(),
  } satisfies CachedList)

  if (!persisted) {
    console.warn(
      '[holidays] Downloaded list could not be persisted',
    )
  }

  return true
}
