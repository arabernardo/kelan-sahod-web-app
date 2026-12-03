import { describe, expect, it } from 'vitest'
import golden from './fixtures/rust-golden.json'
import { computePaydayInfo } from './info'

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
      })
      expect(got).toEqual(row.info)
    })
  }
})
