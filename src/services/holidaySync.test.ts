
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'

import { readFileSync } from 'node:fs'

const mocks = vi.hoisted(() => ({
  readSaved: vi.fn(),
  writeSaved: vi.fn(),
}))

vi.mock('./storage', () => ({
  readSaved: mocks.readSaved,
  writeSaved: mocks.writeSaved,
}))

import {
  downloadHolidays,
  readCachedList,
  isVerified,
  HOLIDAYS_URL,
  VERIFIED_MS,
  DOWNLOAD_TIMEOUT_MS
} from './holidaySync'

const holidayText = readFileSync(
  new URL('../data/holidays.json', import.meta.url),
  'utf-8',
)

const NOW = 1760000000000

const fetchMock = vi.fn()

beforeEach(() => {
  vi.resetAllMocks()

  mocks.writeSaved.mockResolvedValue(true)

  fetchMock.mockResolvedValue({
    ok: true,
    text: async () => holidayText,
  })

  vi.stubGlobal('fetch', fetchMock)

  vi.spyOn(console, 'warn').mockImplementation(
    () => {},
  )
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('Holiday synchronization', () => {
  it('downloads and persists a valid holiday list', async () => {
    expect(
      await downloadHolidays(() => NOW),
    ).toBe(true)

    expect(fetchMock).toHaveBeenCalledWith(
      HOLIDAYS_URL,
      {
        cache: 'no-store',
        signal: expect.any(AbortSignal),
      },
    )

    expect(mocks.writeSaved).toHaveBeenCalledWith(
      'holidays',
      {
        text: holidayText,
        fetchedAt: NOW,
      },
    )
  })

  it('logs persistence failures without rejecting a valid download', async () => {
    mocks.writeSaved.mockResolvedValueOnce(false)

    expect(
      await downloadHolidays(() => NOW),
    ).toBe(true)

    expect(console.warn).toHaveBeenCalledWith(
      '[holidays] Downloaded list could not be persisted',
    )
  })

  it('rejects HTTP errors', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 503,
    })

    await expect(
      downloadHolidays(),
    ).rejects.toThrow('HTTP 503')

    expect(
      mocks.writeSaved,
    ).not.toHaveBeenCalled()
  })

  it('rejects network failures', async () => {
    fetchMock.mockRejectedValueOnce(
      new Error('Network unavailable'),
    )

    await expect(
      downloadHolidays(),
    ).rejects.toThrow('Network unavailable')

    expect(
      mocks.writeSaved,
    ).not.toHaveBeenCalled()
  })

  it('rejects invalid downloaded holiday data', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      text: async () => 'invalid JSON',
    })

    await expect(
      downloadHolidays(),
    ).rejects.toThrow(
      'the downloaded holiday list is not valid',
    )

    expect(
      mocks.writeSaved,
    ).not.toHaveBeenCalled()
  })

  it('cancels a holiday download after the timeout', async () => {
    vi.useFakeTimers()

    try {
      fetchMock.mockImplementationOnce(
        (_url: string, options: RequestInit) =>
          new Promise((_resolve, reject) => {
            options.signal?.addEventListener(
              'abort',
              () => {
                reject(new Error('Request aborted'))
              },
              { once: true },
            )
          }),
      )

      const download = downloadHolidays()

      const assertion = expect(download)
        .rejects.toThrow('Holiday download timed out')

      await vi.advanceTimersByTimeAsync(
        DOWNLOAD_TIMEOUT_MS,
      )

      await assertion

      expect(
        mocks.writeSaved,
      ).not.toHaveBeenCalled()
    } finally {
      vi.useRealTimers()
    }
  })

  it('does not replace a newer cached holiday list', async () => {
    const newer = JSON.stringify({
      ...JSON.parse(holidayText),
      updated: '2099-01-01',
    })

    mocks.readSaved.mockReturnValue({
      text: newer,
      fetchedAt: NOW,
    })

    expect(
      await downloadHolidays(() => NOW),
    ).toBe(false)

    expect(
      mocks.writeSaved,
    ).not.toHaveBeenCalled()
  })
})

describe('Cached holiday data', () => {
  it('reads valid cached holiday data', () => {
    const cached = {
      text: holidayText,
      fetchedAt: NOW,
    }

    mocks.readSaved.mockReturnValue(cached)

    expect(readCachedList()).toEqual(cached)
  })

  it('returns null when no cache exists', () => {
    mocks.readSaved.mockReturnValue(undefined)

    expect(readCachedList()).toBeNull()
  })

  it('rejects an invalid cache structure', () => {
    mocks.readSaved.mockReturnValue({
      text: holidayText,
      fetchedAt: 'invalid',
    })

    expect(readCachedList()).toBeNull()
  })

  it('recognizes recently verified data', () => {
    expect(
      isVerified(
        {
          text: holidayText,
          fetchedAt: NOW,
        },
        NOW + 1000,
      ),
    ).toBe(true)
  })

  it('recognizes expired verification', () => {
    expect(
      isVerified(
        {
          text: holidayText,
          fetchedAt: NOW,
        },
        NOW + VERIFIED_MS,
      ),
    ).toBe(false)
  })

  it('returns false when no cached list exists', () => {
    expect(isVerified(null, NOW)).toBe(false)
  })

  it('rejects corrupted cached holiday JSON', () => {
    mocks.readSaved.mockReturnValue({
      text: 'invalid JSON',
      fetchedAt: NOW,
    })

    expect(readCachedList()).toBeNull()
  })

  it.each([NaN, Infinity, -1])(
    'rejects invalid cached timestamp %s',
    (fetchedAt) => {
      mocks.readSaved.mockReturnValue({
        text: holidayText,
        fetchedAt,
      })

      expect(readCachedList()).toBeNull()
    },
  )

  it('does not verify a future cache timestamp', () => {
    expect(
      isVerified(
        {
          text: holidayText,
          fetchedAt: NOW + 60_000,
        },
        NOW,
      ),
    ).toBe(false)
  })
})
