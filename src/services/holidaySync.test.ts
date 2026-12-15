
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
      { cache: 'no-store' },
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
})
