
import { Capacitor } from '@capacitor/core'
import { Preferences } from '@capacitor/preferences'
import { isSchedule } from '../logic/payday'
import { usableRemote } from '../logic/holidays'

const PREFIX = 'kelan-sahod:'

const STORAGE_KEYS = [
  'schedule',
  'language',
  'appearance',
  'seasonalTheme',
  'holidays',
] as const

type StorageKey = typeof STORAGE_KEYS[number]

const isAndroid = Capacitor.getPlatform() === 'android'

// Keep Android reads synchronous after initialization.
const nativeCache = new Map<string, string>()

// Prevent duplicate initialization.
let initialization: Promise<void> | undefined

// Keep native writes in the order they were requested.
let pendingWrite: Promise<void> = Promise.resolve()

function readLocalRaw(key: string): string | null {
  try {
    return localStorage.getItem(PREFIX + key)
  } catch {
    return null
  }
}

function writeLocalRaw(key: string, raw: string): void {
  try {
    localStorage.setItem(PREFIX + key, raw)
  } catch {
    // Storage may be unavailable or full.
  }
}

function parseSaved(raw: string | null): unknown {
  if (raw === null) return undefined

  try {
    return JSON.parse(raw)
  } catch {
    return undefined
  }
}

// Validate legacy data before migrating it.
function isValidLegacyValue(
  key: StorageKey,
  raw: string,
): boolean {
  const value = parseSaved(raw)

  switch (key) {
    case 'schedule':
      return isSchedule(value)

    case 'language':
      return value === 'en' || value === 'tl'

    case 'appearance':
      return (
        value === 'system' ||
        value === 'light' ||
        value === 'dark'
      )

    case 'seasonalTheme':
      return typeof value === 'boolean'

    case 'holidays': {
      if (typeof value !== 'object' || value === null) {
        return false
      }

      const cached = value as Record<string, unknown>

      return (
        typeof cached.text === 'string' &&
        typeof cached.fetchedAt === 'number' &&
        Number.isFinite(cached.fetchedAt) &&
        usableRemote(cached.text) !== null
      )
    }
  }
}

async function loadNativeStorage(): Promise<void> {
  for (const key of STORAGE_KEYS) {
    const fullKey = PREFIX + key

    try {
      const { value } = await Preferences.get({
        key: fullKey,
      })

      // Native storage always takes precedence.
      if (value !== null) {
        nativeCache.set(key, value)
        continue
      }

      // Migrate existing localStorage data.
      const legacy = readLocalRaw(key)

      if (
        legacy !== null &&
        isValidLegacyValue(key, legacy)
      ) {
        nativeCache.set(key, legacy)

        await Preferences.set({
          key: fullKey,
          value: legacy,
        })
      }
    } catch (error) {
      console.warn(
        `[storage] Failed to initialize ${key}`,
        error,
      )

      // Recover from legacy storage when possible.
      const legacy = readLocalRaw(key)

      if (
        !nativeCache.has(key) &&
        legacy !== null &&
        isValidLegacyValue(key, legacy)
      ) {
        nativeCache.set(key, legacy)
      }
    }
  }
}

export function initializeStorage(): Promise<void> {
  if (!isAndroid) return Promise.resolve()

  initialization ??= loadNativeStorage()

  return initialization
}

export function readSaved(key: string): unknown {
  const raw = isAndroid
    ? nativeCache.get(key) ?? null
    : readLocalRaw(key)

  return parseSaved(raw)
}

export function writeSaved(
  key: string,
  value: unknown,
): void {
  let raw: string | undefined

  try {
    raw = JSON.stringify(value)
  } catch {
    return
  }

  if (raw === undefined) return

  if (!isAndroid) {
    writeLocalRaw(key, raw)
    return
  }

  // Make the new value immediately available to the app.
  nativeCache.set(key, raw)

  const serialized = raw

  // Persist native writes sequentially.
  pendingWrite = pendingWrite
    .then(() =>
      Preferences.set({
        key: PREFIX + key,
        value: serialized,
      }),
    )
    .catch((error: unknown) => {
      console.warn(
        `[storage] Failed to save ${key}`,
        error,
      )
    })
}

// Allow callers and tests to wait for queued native writes.
export function flushStorage(): Promise<void> {
  return pendingWrite
}
