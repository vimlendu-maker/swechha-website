import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { rankRivers, riverOf, stateRepeats, riversNamedIn } from '../scripts/lib/rivers.mjs'
import { riverClaimErrors } from '../scripts/lib/river-claims.mjs'

/**
 * On 22 December 2026 RiverWatch India's table grew from 630 rows to 1,553 and
 * /learn/polluted-river-stretches went on saying "eighth of 47" above figures
 * that had moved. These tests hold the two halves of the repair: merged rows
 * never rank a river, and prose that disagrees with the ranking fails.
 */
const json = (p: string) => JSON.parse(readFileSync(join(__dirname, '..', p), 'utf8'))
const cpcb = json('data/rivers-cpcb-2024.json')

const MERGED = {
  code: '30030', bod: 116, fc: 47000000, polluted: true, contaminated: true,
  name: 'RIVER YAMUNA AT PALLA, DELHI RIVER YAMUNA AT WAZIRABAD RIVER YAMUNA AT ASGARPUR VILLAGE,(yamuna ghat)U.P',
  state: 'DELHI DELHI UTTAR PRADESH',
}
const row = (code: string, name: string, bod: number, state = 'GUJARAT') =>
  ({ code, name, state, bod, fc: null, polluted: false, contaminated: false })
const yamuna = [1, 2, 3].map((n) => row(`y${n}`, `RIVER YAMUNA AT TOWN ${n}`, n * 9, 'HARYANA'))
const sabarmati = [1, 2, 3].map((n) => row(`s${n}`, `RIVER SABARMATI AT TOWN ${n}`, n * 20))

describe('a merged row', () => {
  it('is recognised by a repeated state', () => {
    expect(stateRepeats(MERGED.state)).toBe(true)
    expect(stateRepeats('UTTAR PRADESH UTTAR PRADESH')).toBe(true)
    expect(stateRepeats('HIMACHAL PRADESH')).toBe(false)
  })

  it('never ranks a river, and takes the river it damaged out of the ranking', () => {
    const r = rankRivers([MERGED, ...yamuna, ...sabarmati], cpcb)
    expect(r.rivers.map((x) => x.river)).toEqual(['Sabarmati'])
    expect(r.unranked.map((x) => x.river)).toEqual(['Yamuna'])
    expect(r.stations_used).toBe(3)
  })

  it('leaves a damaged river ranked when its worst reading is still CPCB’s', () => {
    const hindon = [20, 30, 64].map((b, i) => row(`h${i}`, `RIVER HINDON AT TOWN ${i}`, b, 'UTTAR PRADESH'))
    const bad = { ...MERGED, code: '1477', name: 'RIVER HINDON AT NOIDA U/S RIVER HINDON AT NOIDA D/S', state: 'UTTAR PRADESH UTTAR PRADESH' }
    expect(rankRivers([bad, ...hindon], cpcb).rivers.map((x) => x.river)).toEqual(['Hindon'])
  })
})

describe('riverOf', () => {
  it.each([
    ['RIVER GANGA AFTER CONFLUENCE OF RIVER BHAGIRATHI', 'GANGA'],
    ['VITHALWADI, DISTRICT. PUNE. RIVER BHIMA AT D/S OF BUNDGARDEN', 'BHIMA'],
    ['DOWNSTREAM SIDE OF KARU DYEING CLUSTER RIVER ARKAVATHI AT D/S OF KANAKAPURA', 'ARKAVATHI'],
    ['SUKETI KHAD BEFORE CONF. WITH RIVER BEAS', null],
  ])('%s', (name, river) => expect(riverOf(name)).toBe(river))

  it('names every river in a merged row', () => {
    expect(riversNamedIn('RIVER HINDON AT NOIDA D/S RIVER KALINADI AT U/S OF MUZAFFAR NAGAR')).toEqual(['HINDON', 'KALINADI'])
  })
})

describe('prose about the ranking agrees with the ranking', () => {
  const ranking = (names: string[], delhiRows: number) => ({
    rivers: names.map((river) => ({ river })), rivers_ranked: names.length,
    the_delhi_hole: { yamuna_delhi_rows_in_source: delhiRows },
  })
  const others = (n: number) => Array.from({ length: n }, (_, i) => `R${i}`)
  const OLD = 'The Yamuna comes eighth of the 47 Indian rivers with enough stations to rank. The compiled table contains no Delhi station at all.'
  const before = ranking([...others(7), 'Yamuna', ...others(39)], 0)

  it('accepted the old sentence against the old data', () => {
    expect(riverClaimErrors(OLD, before, cpcb)).toEqual([])
  })
  it('refuses a wrong rank', () => {
    expect(riverClaimErrors(OLD, ranking(['Yamuna', ...others(46)], 0), cpcb).join()).toMatch(/rank of 8; the data ranks it 1/)
  })
  it('refuses any rank when the river is unranked', () => {
    expect(riverClaimErrors('The Yamuna ranks first.', ranking(others(47), 0), cpcb).join()).toMatch(/does not rank it/)
  })
  it('refuses a wrong river count, in figures or words', () => {
    expect(riverClaimErrors('A ranking of 47 rivers', ranking(others(97), 0), cpcb)).toHaveLength(1)
    expect(riverClaimErrors('Forty-seven Indian rivers ranked', ranking(others(97), 0), cpcb)).toHaveLength(1)
  })
  it('refuses a wrong Delhi-station claim', () => {
    expect(riverClaimErrors('It has no Delhi station.', ranking(others(47), 2), cpcb)).toHaveLength(1)
    expect(riverClaimErrors('It lost the nine Delhi stations.', ranking(others(47), 0), cpcb)).toHaveLength(1)
  })
})

describe('the committed data', () => {
  const ranking = json('data/rivers-india.json').ranking
  it('does not rank the Yamuna from a table that lost Delhi', () => {
    expect(ranking.the_delhi_hole.yamuna_delhi_rows_in_source).toBe(0)
    expect(ranking.rivers.some((r: { river: string }) => r.river === 'Yamuna')).toBe(false)
    expect(ranking.unranked.some((r: { river: string }) => r.river === 'Yamuna')).toBe(true)
  })
  it('agrees with the article and its search description', () => {
    const slug = 'polluted-river-stretches'
    const text = JSON.stringify(json(`data/learn/articles/${slug}.json`)) + JSON.stringify(json('data/seo/pages.json')[`/learn/${slug}`])
    expect(riverClaimErrors(text, ranking, cpcb)).toEqual([])
  })
})
