
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'

import { readFileSync } from 'node:fs'

const PREFIX = 'kelan-sahod:'

const mocks = vi.hoisted(() => ({
  platform: vi.fn(),
  get: vi.fn(),
  set: vi.fn(),
}))

vi.mock('@capacitor/core', () => ({
  Capacitor: {
    getPlatform: mocks.platform,
  },
}))

vi.mock('@capacitor/preferences', () => ({
  Preferences: {
    get: mocks.get,
    set: mocks.set,
  },
}))

const nativeStorage = new Map<string, string>()
const webStorage = new Map<string, string>()

const localStorageMock = {
  getItem: vi.fn((key: string) =>
    webStorage.get(key) ?? null,
  ),

  setItem: vi.fn((key: string, value: string) => {
    webStorage.set(key, value)
  }),

  removeItem: vi.fn((key: string) => {
    webStorage.delete(key)
  }),

  clear: vi.fn(() => {
    webStorage.clear()
  }),
}

const holidayText = readFileSync(
  new URL('../data/holidays.json', import.meta.url),
  'utf-8',
)

const savedValues = {
  schedule: {
    firstDay: 10,
    secondDay: 25,
  },
  language: 'en',
  appearance: 'dark',
  seasonalTheme: false,
  holidays: {
    text: holidayText,
    fetchedAt: 1760000000000,
  },
}

async function loadStorage(
  platform: 'web' | 'android',
) {
  mocks.platform.mockReturnValue(platform)

  return import('./storage')
}

beforeEach(() => {
  vi.resetModules()
  vi.resetAllMocks()

  nativeStorage.clear()
  webStorage.clear()

  localStorageMock.getItem.mockImplementation(
    (key: string) => webStorage.get(key) ?? null,
  )

  localStorageMock.setItem.mockImplementation(
    (key: string, value: string) => {
      webStorage.set(key, value)
    },
  )

  mocks.get.mockImplementation(
    async ({ key }: { key: string }) => ({
      value: nativeStorage.get(key) ?? null,
    }),
  )

  mocks.set.mockImplementation(
    async ({
      key,
      value,
    }: {
      key: string
      value: string
    }) => {
      nativeStorage.set(key, value)
    },
  )

  vi.stubGlobal('localStorage', localStorageMock)

  vi.spyOn(console, 'warn').mockImplementation(
    () => {},
  )
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('Web storage', () => {
  it('reads existing localStorage data', async () => {
    webStorage.set(
      PREFIX + 'language',
      JSON.stringify('en'),
    )

    const storage = await loadStorage('web')

    await storage.initializeStorage()

    expect(storage.readSaved('language')).toBe('en')
    expect(mocks.get).not.toHaveBeenCalled()
  })

  it('writes to localStorage', async () => {
    const storage = await loadStorage('web')

    expect(
      await storage.writeSaved('appearance', 'dark'),
    ).toBe(true)

    expect(
      webStorage.get(PREFIX + 'appearance'),
    ).toBe(JSON.stringify('dark'))

    expect(mocks.set).not.toHaveBeenCalled()
  })

  it('returns undefined for missing data', async () => {
    const storage = await loadStorage('web')

    expect(
      storage.readSaved('language'),
    ).toBeUndefined()
  })

  it('handles malformed JSON', async () => {
    webStorage.set(PREFIX + 'schedule', 'invalid')

    const storage = await loadStorage('web')

    expect(
      storage.readSaved('schedule'),
    ).toBeUndefined()
  })

  it('handles unavailable localStorage reads', async () => {
    localStorageMock.getItem.mockImplementationOnce(
      () => {
        throw new Error('Storage unavailable')
      },
    )

    const storage = await loadStorage('web')

    expect(
      storage.readSaved('language'),
    ).toBeUndefined()
  })

  it('returns false when localStorage writes fail', async () => {
    localStorageMock.setItem.mockImplementationOnce(
      () => {
        throw new Error('Storage full')
      },
    )

    const storage = await loadStorage('web')

    expect(
      await storage.writeSaved('language', 'en'),
    ).toBe(false)
  })

  it('rejects undefined values', async () => {
    const storage = await loadStorage('web')

    expect(
      await storage.writeSaved('language', undefined),
    ).toBe(false)
  })

  it('handles circular objects safely', async () => {
    const storage = await loadStorage('web')

    const value: Record<string, unknown> = {}
    value.self = value

    expect(
      await storage.writeSaved('schedule', value),
    ).toBe(false)
  })
})

describe('Android storage', () => {
  it('loads existing native preferences', async () => {
    nativeStorage.set(
      PREFIX + 'language',
      JSON.stringify('en'),
    )

    const storage = await loadStorage('android')

    await storage.initializeStorage()

    expect(storage.readSaved('language')).toBe('en')
  })

  it('returns undefined on a fresh installation', async () => {
    const storage = await loadStorage('android')

    await storage.initializeStorage()

    expect(
      storage.readSaved('schedule'),
    ).toBeUndefined()
  })

  it('writes values to native Preferences', async () => {
    const storage = await loadStorage('android')

    await storage.initializeStorage()

    expect(
      await storage.writeSaved('appearance', 'dark'),
    ).toBe(true)

    expect(
      nativeStorage.get(PREFIX + 'appearance'),
    ).toBe(JSON.stringify('dark'))

    expect(
      localStorageMock.setItem,
    ).not.toHaveBeenCalled()
  })

  it('updates the in-memory cache immediately', async () => {
    const storage = await loadStorage('android')

    await storage.initializeStorage()

    const pending = storage.writeSaved(
      'language',
      'en',
    )

    expect(storage.readSaved('language')).toBe('en')

    await pending
  })

  it('initializes native storage only once', async () => {
    const storage = await loadStorage('android')

    await Promise.all([
      storage.initializeStorage(),
      storage.initializeStorage(),
      storage.initializeStorage(),
    ])

    expect(mocks.get).toHaveBeenCalledTimes(5)
  })

  it('loads saved values after a simulated restart', async () => {
    const first = await loadStorage('android')

    await first.initializeStorage()
    await first.writeSaved('language', 'en')

    vi.resetModules()

    const second = await loadStorage('android')

    await second.initializeStorage()

    expect(second.readSaved('language')).toBe('en')
  })
})

describe('Legacy Android migration', () => {
  it.each(Object.entries(savedValues))(
    'migrates the %s key',
    async (key, value) => {
      webStorage.set(
        PREFIX + key,
        JSON.stringify(value),
      )

      const storage = await loadStorage('android')

      await storage.initializeStorage()

      expect(storage.readSaved(key)).toEqual(value)

      expect(
        nativeStorage.get(PREFIX + key),
      ).toBe(JSON.stringify(value))
    },
  )

  it('preserves existing native values', async () => {
    webStorage.set(
      PREFIX + 'language',
      JSON.stringify('tl'),
    )

    nativeStorage.set(
      PREFIX + 'language',
      JSON.stringify('en'),
    )

    const storage = await loadStorage('android')

    await storage.initializeStorage()

    expect(storage.readSaved('language')).toBe('en')

    expect(mocks.set).not.toHaveBeenCalled()
  })

  it('retains the original legacy data', async () => {
    webStorage.set(
      PREFIX + 'appearance',
      JSON.stringify('dark'),
    )

    const storage = await loadStorage('android')

    await storage.initializeStorage()

    expect(
      webStorage.get(PREFIX + 'appearance'),
    ).toBe(JSON.stringify('dark'))
  })

  it.each([
    ['schedule', { firstDay: 0, secondDay: 25 }],
    ['language', 'unknown'],
    ['appearance', 'invalid'],
    ['seasonalTheme', 'false'],
    ['holidays', { text: 'invalid', fetchedAt: 0 }],
  ])(
    'rejects invalid legacy %s data',
    async (key, value) => {
      webStorage.set(
        PREFIX + key,
        JSON.stringify(value),
      )

      const storage = await loadStorage('android')

      await storage.initializeStorage()

      expect(storage.readSaved(key)).toBeUndefined()

      expect(
        nativeStorage.has(PREFIX + key),
      ).toBe(false)
    },
  )

  it('recovers legacy data when native reads fail', async () => {
    webStorage.set(
      PREFIX + 'schedule',
      JSON.stringify(savedValues.schedule),
    )

    mocks.get.mockRejectedValueOnce(
      new Error('Native read failed'),
    )

    const storage = await loadStorage('android')

    await storage.initializeStorage()

    expect(storage.readSaved('schedule')).toEqual(
      savedValues.schedule,
    )

    expect(console.warn).toHaveBeenCalled()
  })

  it('keeps migrated data in memory when migration writes fail', async () => {
    webStorage.set(
      PREFIX + 'schedule',
      JSON.stringify(savedValues.schedule),
    )

    mocks.set.mockRejectedValueOnce(
      new Error('Migration write failed'),
    )

    const storage = await loadStorage('android')

    await storage.initializeStorage()

    expect(storage.readSaved('schedule')).toEqual(
      savedValues.schedule,
    )

    expect(
      nativeStorage.has(PREFIX + 'schedule'),
    ).toBe(false)

    expect(console.warn).toHaveBeenCalled()
  })
})

describe('Native write queue', () => {
  it('persists rapid writes in the correct order', async () => {
    const storage = await loadStorage('android')

    await storage.initializeStorage()

    const first = storage.writeSaved(
      'appearance',
      'light',
    )

    const second = storage.writeSaved(
      'appearance',
      'dark',
    )

    const third = storage.writeSaved(
      'appearance',
      'system',
    )

    await Promise.all([first, second, third])

    expect(mocks.set).toHaveBeenNthCalledWith(1, {
      key: PREFIX + 'appearance',
      value: JSON.stringify('light'),
    })

    expect(mocks.set).toHaveBeenNthCalledWith(2, {
      key: PREFIX + 'appearance',
      value: JSON.stringify('dark'),
    })

    expect(mocks.set).toHaveBeenNthCalledWith(3, {
      key: PREFIX + 'appearance',
      value: JSON.stringify('system'),
    })

    expect(
      nativeStorage.get(PREFIX + 'appearance'),
    ).toBe(JSON.stringify('system'))
  })

  it('returns false when a native write fails', async () => {
    const storage = await loadStorage('android')

    await storage.initializeStorage()

    mocks.set.mockRejectedValueOnce(
      new Error('Native write failed'),
    )

    expect(
      await storage.writeSaved('language', 'en'),
    ).toBe(false)

    expect(await storage.flushStorage()).toBe(false)
  })

  it('keeps the updated cache after a failed write', async () => {
    const storage = await loadStorage('android')

    await storage.initializeStorage()

    mocks.set.mockRejectedValueOnce(
      new Error('Native write failed'),
    )

    await storage.writeSaved('language', 'en')

    expect(storage.readSaved('language')).toBe('en')
  })

  it('continues processing after a failed write', async () => {
    const storage = await loadStorage('android')

    await storage.initializeStorage()

    mocks.set.mockRejectedValueOnce(
      new Error('Native write failed'),
    )

    const first = storage.writeSaved(
      'language',
      'en',
    )

    const second = storage.writeSaved(
      'appearance',
      'dark',
    )

    expect(await first).toBe(false)
    expect(await second).toBe(true)

    expect(
      nativeStorage.get(PREFIX + 'appearance'),
    ).toBe(JSON.stringify('dark'))

    expect(await storage.flushStorage()).toBe(false)
  })

  it('clears a failed key after a successful write', async () => {
    const storage = await loadStorage('android')

    await storage.initializeStorage()

    mocks.set.mockRejectedValueOnce(
      new Error('Native write failed'),
    )

    await storage.writeSaved('language', 'en')

    expect(await storage.flushStorage()).toBe(false)

    await storage.writeSaved('language', 'tl')

    expect(await storage.flushStorage()).toBe(true)
  })

  it('waits for a pending write before flushing', async () => {
    const storage = await loadStorage('android')

    await storage.initializeStorage()

    let finishWrite!: () => void

    mocks.set.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          finishWrite = resolve
        }),
    )

    const write = storage.writeSaved(
      'language',
      'en',
    )

    let flushed = false

    const flush = storage.flushStorage().then(
      (result) => {
        flushed = true
        return result
      },
    )

    await Promise.resolve()

    expect(flushed).toBe(false)

    finishWrite()

    expect(await write).toBe(true)
    expect(await flush).toBe(true)
  })
})


describe('Native storage reliability', () => {
  it('bounds a stalled native read', async () => {
    const storage = await loadStorage('android')

    vi.useFakeTimers()

    mocks.get.mockImplementationOnce(
      () => new Promise(() => {}),
    )

    const initialization = storage.initializeStorage()

    await vi.advanceTimersByTimeAsync(
      storage.STORAGE_READ_TIMEOUT_MS,
    )

    await initialization

    expect(storage.hasStorageIssue.value).toBe(true)
    expect(mocks.get).toHaveBeenCalledTimes(5)
  })

  it('does not overwrite native data after a read failure', async () => {
    webStorage.set(
      PREFIX + 'schedule',
      JSON.stringify(savedValues.schedule),
    )

    mocks.get.mockRejectedValueOnce(
      new Error('Read failed'),
    )

    const storage = await loadStorage('android')

    await storage.initializeStorage()

    expect(storage.readSaved('schedule')).toEqual(
      savedValues.schedule,
    )

    expect(storage.hasStorageIssue.value).toBe(true)
    expect(mocks.set).not.toHaveBeenCalled()
  })

  it('tracks failed legacy migrations', async () => {
    webStorage.set(
      PREFIX + 'language',
      JSON.stringify('en'),
    )

    mocks.set.mockRejectedValueOnce(
      new Error('Migration failed'),
    )

    const storage = await loadStorage('android')

    await storage.initializeStorage()

    expect(storage.readSaved('language')).toBe('en')
    expect(storage.hasStorageIssue.value).toBe(true)
    expect(storage.canRetryStorage.value).toBe(true)
    expect(await storage.flushStorage()).toBe(false)
  })

  it('recovers a failed migration through retry', async () => {
    webStorage.set(
      PREFIX + 'language',
      JSON.stringify('en'),
    )

    mocks.set.mockRejectedValueOnce(
      new Error('Migration failed'),
    )

    const storage = await loadStorage('android')

    await storage.initializeStorage()

    expect(
      await storage.retryFailedStorage(),
    ).toBe(true)

    expect(
      nativeStorage.get(PREFIX + 'language'),
    ).toBe(JSON.stringify('en'))

    expect(storage.hasStorageIssue.value).toBe(false)
  })

  it('rejects negative legacy holiday timestamps', async () => {
    webStorage.set(
      PREFIX + 'holidays',
      JSON.stringify({
        text: holidayText,
        fetchedAt: -1,
      }),
    )

    const storage = await loadStorage('android')

    await storage.initializeStorage()

    expect(
      storage.readSaved('holidays'),
    ).toBeUndefined()

    expect(mocks.set).not.toHaveBeenCalled()
  })

  it('bounds the caller wait for a stalled write', async () => {
    const storage = await loadStorage('android')

    await storage.initializeStorage()

    vi.useFakeTimers()

    mocks.set.mockImplementationOnce(
      () => new Promise(() => {}),
    )

    const write = storage.writeSaved(
      'language',
      'en',
    )

    await vi.advanceTimersByTimeAsync(
      storage.STORAGE_WRITE_TIMEOUT_MS,
    )

    expect(await write).toBe(false)
    expect(storage.readSaved('language')).toBe('en')
    expect(storage.hasStorageIssue.value).toBe(true)
  })

  it('bounds flushing when a native write stalls', async () => {
    const storage = await loadStorage('android')

    await storage.initializeStorage()

    vi.useFakeTimers()

    mocks.set.mockImplementationOnce(
      () => new Promise(() => {}),
    )

    const write = storage.writeSaved('language', 'en')

    // Allow the queued native write to start.
    await vi.advanceTimersByTimeAsync(0)

    expect(mocks.set).toHaveBeenCalledTimes(1)

    const flush = storage.flushStorage()

    const onFlush = vi.fn()
    void flush.then(onFlush)

    await vi.advanceTimersByTimeAsync(
      Math.max(
        storage.STORAGE_WRITE_TIMEOUT_MS,
        storage.STORAGE_FLUSH_TIMEOUT_MS,
      ) + 1,
    )

    expect(onFlush).toHaveBeenCalledWith(false)
    expect(await write).toBe(false)
    expect(await flush).toBe(false)
  })

  it('does not allow a newer write to overtake a timed-out write', async () => {
    const storage = await loadStorage('android')

    await storage.initializeStorage()

    vi.useFakeTimers()

    let finishWrite!: () => void

    mocks.set.mockImplementationOnce(
      ({ key, value }: {
        key: string
        value: string
      }) =>
        new Promise<void>((resolve) => {
          finishWrite = () => {
            nativeStorage.set(key, value)
            resolve()
          }
        }),
    )

    const first = storage.writeSaved(
      'appearance',
      'light',
    )

    await vi.advanceTimersByTimeAsync(
      storage.STORAGE_WRITE_TIMEOUT_MS,
    )

    expect(await first).toBe(false)

    const second = storage.writeSaved(
      'appearance',
      'dark',
    )

    await Promise.resolve()

    expect(mocks.set).toHaveBeenCalledTimes(1)

    finishWrite()

    expect(await second).toBe(true)

    expect(
      nativeStorage.get(PREFIX + 'appearance'),
    ).toBe(JSON.stringify('dark'))

    expect(storage.hasStorageIssue.value).toBe(false)
  })

  it('clears a timeout warning after a late successful write', async () => {
    const storage = await loadStorage('android')

    await storage.initializeStorage()

    vi.useFakeTimers()

    let finishWrite!: () => void

    mocks.set.mockImplementationOnce(
      () => new Promise<void>((resolve) => {
        finishWrite = resolve
      }),
    )

    const write = storage.writeSaved(
      'language',
      'en',
    )

    await vi.advanceTimersByTimeAsync(
      storage.STORAGE_WRITE_TIMEOUT_MS,
    )

    expect(await write).toBe(false)
    expect(storage.hasStorageIssue.value).toBe(true)

    finishWrite()

    expect(await storage.flushStorage()).toBe(true)
    expect(storage.hasStorageIssue.value).toBe(false)
  })

  it('retries the latest failed preference', async () => {
    const storage = await loadStorage('android')

    await storage.initializeStorage()

    mocks.set.mockRejectedValueOnce(
      new Error('First write failed'),
    )

    mocks.set.mockRejectedValueOnce(
      new Error('Second write failed'),
    )

    await storage.writeSaved('appearance', 'light')
    await storage.writeSaved('appearance', 'dark')

    expect(
      await storage.retryFailedStorage(),
    ).toBe(true)

    expect(mocks.set).toHaveBeenLastCalledWith({
      key: PREFIX + 'appearance',
      value: JSON.stringify('dark'),
    })

    expect(storage.hasStorageIssue.value).toBe(false)
  })

  it('does not retry while a native write remains unresolved', async () => {
    const storage = await loadStorage('android')

    await storage.initializeStorage()

    vi.useFakeTimers()

    mocks.set.mockImplementationOnce(
      () => new Promise(() => {}),
    )

    const write = storage.writeSaved(
      'language',
      'en',
    )

    await vi.advanceTimersByTimeAsync(
      storage.STORAGE_WRITE_TIMEOUT_MS,
    )

    expect(await write).toBe(false)

    const retry = storage.retryFailedStorage()

    await vi.advanceTimersByTimeAsync(
      storage.STORAGE_FLUSH_TIMEOUT_MS,
    )

    expect(await retry).toBe(false)
    expect(mocks.set).toHaveBeenCalledTimes(1)
  })

  it('prevents duplicate retry operations', async () => {
    const storage = await loadStorage('android')

    await storage.initializeStorage()

    mocks.set.mockRejectedValueOnce(
      new Error('Write failed'),
    )

    await storage.writeSaved('language', 'en')

    const first = storage.retryFailedStorage()
    const second = storage.retryFailedStorage()

    expect(first).toBe(second)

    expect(await first).toBe(true)
    expect(await second).toBe(true)

    expect(mocks.set).toHaveBeenCalledTimes(2)
  })

  it('keeps the warning when retry also fails', async () => {
    const storage = await loadStorage('android')

    await storage.initializeStorage()

    mocks.set.mockRejectedValueOnce(
      new Error('Write failed'),
    )

    await storage.writeSaved('language', 'en')

    mocks.set.mockRejectedValueOnce(
      new Error('Retry failed'),
    )

    expect(
      await storage.retryFailedStorage(),
    ).toBe(false)

    expect(storage.hasStorageIssue.value).toBe(true)
  })

  it('does not invoke native recovery on web', async () => {
    const storage = await loadStorage('web')

    await storage.initializeStorage()

    expect(await storage.retryFailedStorage()).toBe(true)
    expect(await storage.flushStorage()).toBe(true)
    expect(storage.hasStorageIssue.value).toBe(false)

    expect(mocks.get).not.toHaveBeenCalled()
    expect(mocks.set).not.toHaveBeenCalled()
  })
})
