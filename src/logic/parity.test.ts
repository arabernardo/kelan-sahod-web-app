import { describe, expect, it } from 'vitest'
import golden from './fixtures/rust-golden.json'
import frozen from './fixtures/holidays.frozen.json'
import { parseMovable } from './holidays'
import { computePaydayInfo } from './info'

// The golden output was made with the holiday list as it was on 2026-11-26. Edits to the real
// src/data/holidays.json must not break this test, so it runs against that frozen copy.
const EMBEDDED = parseMovable(JSON.stringify(frozen))

// Output of the desktop app's Rust code (same inputs). The TS port must produce identical info.
const REMOTE =
  '{"updated":"2099-01-01","holidays":[{"date":"2026-12-24","name":"Christmas Eve"},{"date":"2027-02-06","name":"Chinese New Year"},{"date":"2027-06-15","name":"Test Holiday"}]}'

describe('matches the Rust implementation', () => {
  for (const row of golden) {
    const label = `${row.today} ${row.schedule.firstDay}/${row.schedule.secondDay}${row.remote ? ' +download' : ''}`
    it(label, () => {
      const got = computePaydayInfo({
        schedule: row.schedule,
        today: row.today,
        downloadedJson: row.remote ? REMOTE : null,
        verifiedRecently: row.verified,
        embedded: EMBEDDED,
      })
      expect(got).toEqual(row.info)
    })
  }
})
