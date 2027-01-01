import { describe, expect, it } from 'vitest'
import { cityList, cityPicker, datesHtml, dayLine, monthDays, monthGrid, nextDates, obsMs, readRows } from '../scripts/lib/home-live.mjs'

const H = 3600000
const end = Date.UTC(2027, 0, 1, 2, 30) // 08:00 IST
const rows = (n: number, f: (i: number) => number) =>
  Array.from({ length: n }, (_, i) => ({ ms: end - (n - 1 - i) * H, worst: f(i), mean: f(i) - 50 }))

describe('the last 24 hours', () => {
  it('reads CPCB stamps as IST', () => expect(obsMs('01-01-2027 08:00:00')).toBe(end))
  it('keeps one row an hour, the latest revision', () => {
    const l = (a: number) => JSON.stringify({ obs: '01-01-2027 08:00:00', city: { aqi: a }, mean: 10 })
    expect(readRows(`${l(1)}\n${l(2)}\n`)).toMatchObject([{ worst: 2 }])
  })
  it('says what happened against the limit', () => {
    expect(dayLine(rows(24, () => 300), 100)!.said).toBe('Over the safe limit at every reading, from 300 to 300.')
    expect(dayLine(rows(24, (i) => (i < 6 ? 80 : 160)), 100)!.said).toMatch(/at 18 of 24 readings, from 80 to 160/)
  })
  it('breaks the line at a gap instead of guessing across it', () => {
    const r = rows(24, () => 300).filter((_, i) => i < 8 || i > 14)
    expect(dayLine(r, 100)!.html.match(/class="hx-wst" d="([^"]+)"/)![1].split('M').length - 1).toBe(2)
  })
  it('draws nothing from too few readings', () => expect(dayLine(rows(4, () => 300), 100)).toBeNull())
})

describe('a month of Delhi', () => {
  const r = rows(24 * 40, () => 250)
  it('has thirty finished days and never today', () => {
    const d = monthDays(r)
    expect(d).toHaveLength(30)
    expect(d.at(-1)!.date).toBe('2026-12-31')
    expect(monthGrid(d, 100)!.said).toBe('Every one of the last 30 days was over the safe limit.')
  })
  it('leaves a thin day empty and does not count it', () => {
    const d = monthDays(r.filter((x) => !(x.ms > end - 30 * H && x.ms < end - 10 * H)))
    expect(d.at(-1)!.aqi).toBeNull()
    expect(monthGrid(d, 100)!.n).toBe(29)
  })
})

describe('your city', () => {
  const c = (city: string, aqi: number, x = {}) => ({ city, state: 'S', aqi, band: 'Poor', station: `A, ${city} - DPCC`, stations: 2, meanAqi: aqi - 9, suspect: false, ...x })
  const air = { cities: [c('Delhi', 400), c('Agra', 210), c('Broken', 500, { suspect: true }), c("X</script>", 90)] }
  it('leaves out a suspect monitor, and opens on a city other than Delhi', () => {
    expect(cityList(air)).toHaveLength(3)
    expect(cityPicker(air, 100).first[0]).toBe('Agra')
  })
  it('cannot be broken out of by a name', () => expect(cityPicker(air, 100).html.match(/<\/script>/g)).toHaveLength(1))
})

describe('next dates', () => {
  const d = (date: string, x = {}) => ({ title: 'Clean-up', place: 'Yamuna', date, ...x })
  it('drops what is past, keeps today and a run still going, soonest first', () => {
    const l = nextDates({ dates: [d('2027-02-01'), d('2026-12-31'), d('2027-01-01'), d('2026-12-30', { end: '2027-01-02' })] }, end)
    expect(l.map((x: { date: string }) => x.date)).toEqual(['2026-12-30', '2027-01-01', '2027-02-01'])
    expect(datesHtml(l)).toContain('data-until="2027-01-02"')
  })
  it('refuses a date that does not exist', () => expect(() => nextDates({ dates: [d('2027-02-30')] }, end)).toThrow())
})
