import { describe, expect, it } from 'vitest'
import { Holidays } from './holidays'
import { seasonFor } from './season'

const cny = (date?: string) => new Holidays(date ? [{ date, name: 'Chinese New Year' }] : [])
const none = () => cny()

describe('seasonFor', () => {
  it('all of December is Christmas', () => {
    for (let day = 1; day <= 31; day += 1) {
      expect(seasonFor(`2026-12-${String(day).padStart(2, '0')}`, none()), `Dec ${day}`).toBe('christmas')
    }
  })

  it('January 1 to 6 is New Year', () => {
    for (let day = 1; day <= 6; day += 1) {
      expect(seasonFor(`2027-01-0${day}`, none()), `Jan ${day}`).toBe('newYear')
    }
  })

  it('Christmas ends after Three Kings and starts on December first', () => {
    expect(seasonFor('2027-01-07', none())).toBeNull()
    expect(seasonFor('2026-11-30', none())).toBeNull()
  })

  it("Valentine's is February 13 and 14 only", () => {
    const h = none()
    expect(seasonFor('2027-02-12', h)).toBeNull()
    expect(seasonFor('2027-02-13', h)).toBe('valentines')
    expect(seasonFor('2027-02-14', h)).toBe('valentines')
    expect(seasonFor('2027-02-15', h)).toBeNull()
  })

  it('Chinese New Year 2027 shows on the eve and the day', () => {
    const h = cny('2027-02-06')
    expect(seasonFor('2027-02-04', h)).toBeNull()
    expect(seasonFor('2027-02-05', h)).toBe('chineseNewYear') // eve
    expect(seasonFor('2027-02-06', h)).toBe('chineseNewYear') // the day
    expect(seasonFor('2027-02-07', h)).toBeNull()
  })

  it('follows the date in the list, not a fixed date', () => {
    const h = cny('2028-01-26')
    expect(seasonFor('2028-01-24', h)).toBeNull()
    expect(seasonFor('2028-01-25', h)).toBe('chineseNewYear')
    expect(seasonFor('2028-01-26', h)).toBe('chineseNewYear')
    expect(seasonFor('2028-02-05', h)).toBeNull()
    expect(seasonFor('2028-02-06', h)).toBeNull()
  })

  it('no Chinese New Year entry means no theme', () => {
    expect(seasonFor('2027-02-05', none())).toBeNull()
    expect(seasonFor('2027-02-06', none())).toBeNull()
  })

  it("Valentine's wins when Chinese New Year lands on it", () => {
    const h = cny('2029-02-13')
    expect(seasonFor('2029-02-12', h)).toBe('chineseNewYear') // eve, no clash
    expect(seasonFor('2029-02-13', h)).toBe('valentines') // clash
    expect(seasonFor('2029-02-14', h)).toBe('valentines')
    const later = cny('2030-02-14')
    expect(seasonFor('2030-02-13', later)).toBe('valentines')
    expect(seasonFor('2030-02-14', later)).toBe('valentines')
  })

  it('matches the holiday name ignoring case and edge spaces, and only that name', () => {
    const spaced = new Holidays([{ date: '2027-02-06', name: '  chinese new year ' }])
    expect(seasonFor('2027-02-06', spaced)).toBe('chineseNewYear')
    const other = new Holidays([{ date: '2027-02-06', name: 'Some Other Holiday' }])
    expect(seasonFor('2027-02-06', other)).toBeNull()
  })

  it('every other day has no season', () => {
    const h = cny('2027-02-06')
    for (let month = 3; month <= 11; month += 1) {
      expect(seasonFor(`2027-${String(month).padStart(2, '0')}-15`, h), `month ${month}`).toBeNull()
    }
    expect(seasonFor('2027-01-31', h)).toBeNull()
    expect(seasonFor('2027-02-20', h)).toBeNull()
  })
})
