/* The homepage said "6,000 confirmed dead, 2 missing" on 1 January 2027. These
   are the headlines that did it, and the rules that stop each one. */
import { describe, expect, it } from 'vitest'
import { consolidate, isCorroborated } from '../scripts/lib/event-figures.mjs'
import { registerNamesPlace } from '../scripts/lib/climate-events.mjs'
import { homepageSlot, statusOf } from '../scripts/lib/active-situation.mjs'

const src = (title: string, publisher = 'A', id = publisher) =>
  ({ id, publisher, title, published: 'Thu, 31 Dec 2026 06:00:00 GMT' })
const read = (...s: ReturnType<typeof src>[]) => consolidate(s, { place: 'Nepal' }) as Record<string, {
  value: number, hedge: string | null }>

describe('casualty figures read from headlines', () => {
  it('keeps the hedge that lives in the verb', () => {
    expect(read(src('Nepal floods death toll nears 6,000')).deaths).toMatchObject({ value: 6000, hedge: 'nearly' })
  })
  it.each([
    'Bodies of 2 S. Koreans missing in Nepal floods identified',
    'Nepal identifies 2 South Koreans missing after hydropower site flood',
    'Nepal floods: 541 missing people officially declared dead',
  ])('does not count people accounted for as missing: %s', (t) => {
    expect(read(src(t)).missing).toBeUndefined()
  })
  it('still counts the missing beside recovered bodies', () => {
    expect(read(src('Nepal flood: 2 bodies found, 30 missing')).missing.value).toBe(30)
    expect(read(src('Nepal flood leaves 977 missing, rescuers found shelter')).missing.value).toBe(977)
  })
  it('needs two publishers that agree before a figure may lead the homepage', () => {
    const t = 'Nepal flood death toll rises to 500'
    expect(isCorroborated(read(src(t)).deaths)).toBe(false)
    expect(isCorroborated(read(src(t), src(t, 'B')).deaths)).toBe(true)
    expect(isCorroborated(read(src(t), src('Nepal flood death toll rises to 900', 'B')).deaths)).toBe(false)
  })
})

describe('an old event is not active because it is still written about', () => {
  const now = Date.now(), day = 86400000
  const ev = (age: number, extra = {}) => ({
    slug: 'nepal-glof', hazard: 'flood', tier: 2, publish_state: 'published', significance_score: 20,
    location: { text: 'Nepal' }, corroboration: { independent_publishers: 20, official_alerts: 0 },
    first_detected: { epochMs: now - age * day }, last_updated: { epochMs: now }, ...extra })
  it('tops out at stabilising and leaves the homepage after 30 days', () => {
    expect(statusOf(ev(5), now).status).toBe('active')
    expect(statusOf(ev(126), now).status).toBe('stabilising')
    expect(homepageSlot([ev(5)], now).slot).not.toBeNull()
    expect(homepageSlot([ev(126)], now).slot).toBeNull()
  })
  it('lets a person hold one up', () => {
    expect(homepageSlot([ev(126, { situation_status: 'active' })], now).slot).not.toBeNull()
  })
})

it('reads J&K as Kashmir, and still refuses a register about somewhere else', () => {
  const page = (title: string) => ({ location: { text: 'Kashmir' }, sources: [{ id: 'n1', title }] })
  expect(registerNamesPlace(page('J&K Avalanche And Landslide Death Toll Rises To 24'))).toBe(true)
  expect(registerNamesPlace(page('Nepal Flash Flood Death Toll Rises to 469'))).toBe(false)
})
