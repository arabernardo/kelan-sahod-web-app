
import { Capacitor } from '@capacitor/core'
import { Preferences } from '@capacitor/preferences'
import { computed, reactive } from 'vue'
import { isSchedule } from '../logic/payday'
import { usableRemote } from '../logic/holidays'

const PREFIX = 'kelan-sahod:'

export const STORAGE_READ_TIMEOUT_MS = 3_000
export const STORAGE_WRITE_TIMEOUT_MS = 3_000
export const STORAGE_FLUSH_TIMEOUT_MS = 3_000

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

let pendingWrite: Promise<void> = Promise.resolve()

const failedWrites = reactive(new Set<string>())
const failedReads = reactive(new Set<string>())

const latestWrites = new Map<string, symbol>()
const retryableWrites = new Map<string, string>()

let retryInProgress: Promise<boolean> | undefined

export const hasStorageIssue = computed(
  () => failedWrites.size > 0 || failedReads.size > 0,
)

export const canRetryStorage = computed(
  () => failedWrites.size > 0,
)

function withTimeout<T>(
  operation: Promise<T>,
  timeoutMs: number,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error('Storage operation timed out'))
    }, timeoutMs)

    operation.then(
      (value) => {
        clearTimeout(timer)
        resolve(value)
      },
      (error) => {
        clearTimeout(timer)
        reject(error)
      },
    )
  })
}

function readLocalRaw(key: string): string | null {
  try {
    return localStorage.getItem(PREFIX + key)
  } catch {
    return null
  }
}

function writeLocalRaw(key: string, raw: string): boolean {
  try {
    localStorage.setItem(PREFIX + key, raw)
    return true
  } catch (error) {
    console.warn(`[storage] Failed to save ${key}`, error)
    return false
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
        cached.fetchedAt >= 0 &&
        usableRemote(cached.text) !== null
      )
    }
  }
}

async function loadNativeStorage(): Promise<void> {
  const migrations: Promise<boolean>[] = []

  await Promise.all(
    STORAGE_KEYS.map(async (key) => {
      const fullKey = PREFIX + key

      try {
        const { value } = await withTimeout(
          Preferences.get({ key: fullKey }),
          STORAGE_READ_TIMEOUT_MS,
        )

        failedReads.delete(key)

        // Native storage takes precedence.
        if (value !== null) {
          nativeCache.set(key, value)
          return
        }

        const legacy = readLocalRaw(key)

        if (
          legacy !== null &&
          isValidLegacyValue(key, legacy)
        ) {
          nativeCache.set(key, legacy)

          // Use the same queue as regular writes.
          migrations.push(
            queueNativeWrite(key, legacy),
          )
        }
      } catch (error) {
        failedReads.add(key)

        console.warn(
          `[storage] Failed to initialize ${key}`,
          error,
        )

        const legacy = readLocalRaw(key)

        // Recover for this session only.
        if (
          legacy !== null &&
          isValidLegacyValue(key, legacy)
        ) {
          nativeCache.set(key, legacy)
        }
      }
    }),
  )

  await Promise.all(migrations)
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

function queueNativeWrite(
  key: string,
  raw: string,
): Promise<boolean> {
  const token = Symbol(key)

  latestWrites.set(key, token)
  retryableWrites.set(key, raw)

  const result = pendingWrite.then(async () => {
    try {
      await Preferences.set({
        key: PREFIX + key,
        value: raw,
      })

      if (latestWrites.get(key) === token) {
        failedWrites.delete(key)
        failedReads.delete(key)
        retryableWrites.delete(key)
      }

      return true
    } catch (error) {
      if (latestWrites.get(key) === token) {
        failedWrites.add(key)
      }

      console.warn(
        `[storage] Failed to save ${key}`,
        error,
      )

      return false
    }
  })

  // Preserve the real native operation order.
  pendingWrite = result.then(() => undefined)

  // Bound the caller's wait, not the native queue.
  return withTimeout(
    result,
    STORAGE_WRITE_TIMEOUT_MS,
  ).catch((error) => {
    if (latestWrites.get(key) === token) {
      failedWrites.add(key)
    }

    console.warn(
      `[storage] Timed out saving ${key}`,
      error,
    )

    return false
  })
}

export function writeSaved(
  key: string,
  value: unknown,
): Promise<boolean> {
  let raw: string | undefined

  try {
    raw = JSON.stringify(value)
  } catch (error) {
    console.warn(
      `[storage] Failed to serialize ${key}`,
      error,
    )

    return Promise.resolve(false)
  }

  if (raw === undefined) {
    return Promise.resolve(false)
  }

  // Keep web storage behavior unchanged.
  if (!isAndroid) {
    return Promise.resolve(
      writeLocalRaw(key, raw),
    )
  }

  // Update the UI immediately.
  nativeCache.set(key, raw)

  return queueNativeWrite(key, raw)
}

export async function flushStorage(): Promise<boolean> {
  if (!isAndroid) return true

  try {
    const drain = async (): Promise<void> => {
      let observed: Promise<void>

      do {
        observed = pendingWrite
        await observed
      } while (observed !== pendingWrite)
    }

    await withTimeout(
      drain(),
      STORAGE_FLUSH_TIMEOUT_MS,
    )

    return failedWrites.size === 0
  } catch (error) {
    console.warn(
      '[storage] Failed to flush pending writes',
      error,
    )

    return false
  }
}

export function retryFailedStorage(): Promise<boolean> {
  if (!isAndroid) {
    return Promise.resolve(true)
  }

  if (retryInProgress) {
    return retryInProgress
  }

  retryInProgress = (async () => {
    try {
      // Do not retry while an older native
      // operation is still unresolved.
      await withTimeout(
        pendingWrite,
        STORAGE_FLUSH_TIMEOUT_MS,
      )

      const writes: Promise<boolean>[] = []

      for (const key of failedWrites) {
        const raw = retryableWrites.get(key)

        if (raw !== undefined) {
          writes.push(
            queueNativeWrite(key, raw),
          )
        }
      }

      await Promise.all(writes)

      return await flushStorage()
    } catch (error) {
      console.warn(
        '[storage] Retry could not complete',
        error,
      )

      return false
    }
  })().finally(() => {
    retryInProgress = undefined
  })

  return retryInProgress
}
