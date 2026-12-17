// Downloads the latest holiday list and keeps it for next time. The date logic never sees fetch:
// it only gets the saved text and a "verified recently" flag.

import {
  embeddedMovable,
  usableRemote,
} from '../logic/holidays'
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
/** Maximum time to wait for a holiday download. */
export const DOWNLOAD_TIMEOUT_MS = 10_000

export type CachedList = { text: string; fetchedAt: number }


export function readCachedList(): CachedList | null {
  const saved = readSaved('holidays')

  if (
    typeof saved !== 'object' ||
    saved === null
  ) {
    return null
  }

  const cached = saved as Partial<CachedList>

  if (
    typeof cached.text !== 'string' ||
    typeof cached.fetchedAt !== 'number' ||
    !Number.isFinite(cached.fetchedAt) ||
    cached.fetchedAt < 0 ||
    usableRemote(cached.text) === null
  ) {
    return null
  }

  return {
    text: cached.text,
    fetchedAt: cached.fetchedAt,
  }
}

export function isVerified(
  cached: CachedList | null,
  now: number,
): boolean {
  if (cached === null) return false

  const age = now - cached.fetchedAt

  return age >= 0 && age < VERIFIED_MS
}

async function fetchHolidayText(): Promise<string> {
  const controller = new AbortController()

  const timeout = setTimeout(() => {
    controller.abort()
  }, DOWNLOAD_TIMEOUT_MS)

  try {
    const response = await fetch(HOLIDAYS_URL, {
      cache: 'no-store',
      signal: controller.signal,
    })

    if (!response.ok) {
      throw new Error(
        `holiday list: HTTP ${response.status}`,
      )
    }

    return await response.text()
  } catch (error) {
    if (controller.signal.aborted) {
      throw new Error('Holiday download timed out')
    }

    throw error
  } finally {
    clearTimeout(timeout)
  }
}

/**
 * Resolves true when a valid, non-outdated
 * holiday list was downloaded.
 * Returns false when the downloaded list is older.
 * Throws on network or content errors.
 */
export async function downloadHolidays(
  now: () => number = Date.now,
): Promise<boolean> {
  const text = await fetchHolidayText()

  const downloaded = usableRemote(text)

  if (downloaded === null) {
    throw new Error(
      'the downloaded holiday list is not valid',
    )
  }

  const cached = readCachedList()

  const existing = cached
    ? usableRemote(cached.text)
    : null

  const downloadedDate = downloaded.updated ?? ''
  const existingDate = existing?.updated ?? ''
  const builtInDate = embeddedMovable().updated ?? ''

  if (
    downloadedDate < existingDate ||
    downloadedDate < builtInDate
  ) {
    console.warn(
      '[holidays] Ignoring an older holiday list',
    )

    return false
  }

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
