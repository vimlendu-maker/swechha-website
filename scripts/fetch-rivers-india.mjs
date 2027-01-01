#!/usr/bin/env node
/**
 * fetch-rivers-india.mjs — the national river picture, and what the water does
 * to people.
 *
 *   node scripts/fetch-rivers-india.mjs        # keyless
 *
 * WHY THIS EXISTS. The Yamuna page opens on one river, and a reader's first
 * honest question is "is this one unusually bad, or is this just what a river
 * in India looks like?" That question cannot be answered from the Yamuna table,
 * and leaving it unanswered lets a reader assume either answer.
 *
 * TWO JOBS, TWO KINDS OF NUMBER.
 *
 *   1. THE RANKING — India's rivers, ordered by their worst measured organic
 *      load. Built from the CPCB-derived station table already committed in
 *      data/yamuna-crosscheck.json. No new network call: the rows are already
 *      there and re-fetching them would only add a failure mode.
 *
 *   2. THE HEALTH FIGURES — what unsafe water costs, from WHO via the World
 *      Bank's keyless API. This is the layer the river tables cannot supply:
 *      CPCB measures the water, and nobody in that chain counts a person.
 *
 * ★ THE YAMUNA IS NOT RANKED, AND THE PAGE SAYS SO.
 * The source table has lost CPCB's Delhi stations: their names are run into the
 * row for Asgarpur, in Uttar Pradesh (scripts/lib/rivers.mjs has the account).
 * Until 1 January 2027 this script ranked the river anyway, and when the
 * upstream table changed on 22 December it went from eighth to first overnight
 * on a reading that was not Delhi's. A river damaged that way is now listed in
 * `unranked`, and CPCB's own 2024 reading is shown beside the ranking instead.
 *
 * ★ WHY A RANKING IS A WEAKER CLAIM THAN IT LOOKS, from the template: "A
 * snapshot is not a fact." Every row here is a MAXIMUM across that river's
 * stations, so a river with thirty stations has thirty chances to record a bad
 * one and a river with three has three. Cauvery has 30 stations here; Sirsa
 * has 3. That is on the page, in the row, because a river measured more is not
 * a river polluted more — the same correction the Air page makes for a city
 * with one monitor.
 *
 * AN ERROR IS NOT A ZERO. Each World Bank indicator is fetched independently
 * and a failure is recorded as null for that indicator alone. A missing
 * mortality rate must never render as "no deaths".
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { rankRivers } from './lib/rivers.mjs';

const OUT = resolve(process.argv[2] || 'data/rivers-india.json');
const SRC = resolve('data/yamuna-crosscheck.json');
const UA = 'SwechhaBot/1.0 (https://swechha.in; vimlendu@swechha.in)';
const xc = JSON.parse(readFileSync(SRC, 'utf8'));
const CPCB = JSON.parse(readFileSync(resolve('data/rivers-cpcb-2024.json'), 'utf8'));
const CPCB_2025 = JSON.parse(readFileSync(resolve('data/yamuna-cpcb-2025.json'), 'utf8'));

/* ── 1. THE RANKING ─────────────────────────────────────────────────────── */
const MIN_STATIONS = 3;   // a river with one station is a station, not a river
// CPCB's Primary Water Quality Criteria, the same limits the Yamuna page uses.
const LIMIT_BOD = 3.0, LIMIT_FC = 2500;
const { rivers, unranked, merged_rows, stations_used } = rankRivers(
  xc.crosscheck.stations || [], CPCB, { minStations: MIN_STATIONS, limitBod: LIMIT_BOD, limitFc: LIMIT_FC });

const yamunaRow = [...rivers, ...unranked].find(r => r.river === 'Yamuna') || null;
const yamunaRanked = rivers.some(r => r.river === 'Yamuna');
const delhiRows = xc.crosscheck.yamuna_delhi_rows;
const worstDelhi2025 = CPCB_2025.stations.find(s => s.code === CPCB.delhi.code).bod.max;

/* ── 2. THE HEALTH FIGURES ──────────────────────────────────────────────── */
const WB = [
  { id: 'SH.STA.WASH.P5', key: 'wash_mortality_per_100k',
    what: 'Mortality rate attributed to unsafe water, unsafe sanitation and lack of hygiene',
    per: 'deaths per 100,000 population', authority: 'WHO, via the World Bank' },
  { id: 'SH.H2O.SMDW.ZS', key: 'safe_drinking_water_pct',
    what: 'People using safely managed drinking water services',
    per: '% of population', authority: 'WHO/UNICEF Joint Monitoring Programme, via the World Bank' },
  { id: 'SH.STA.SMSS.ZS', key: 'safe_sanitation_pct',
    what: 'People using safely managed sanitation services',
    per: '% of population', authority: 'WHO/UNICEF Joint Monitoring Programme, via the World Bank' },
  { id: 'SH.STA.ODFC.ZS', key: 'open_defecation_pct',
    what: 'People practising open defecation',
    per: '% of population', authority: 'WHO/UNICEF Joint Monitoring Programme, via the World Bank' },
  { id: 'SP.POP.TOTL', key: 'population',
    what: 'Population, total', per: 'people', authority: 'World Bank' },
];

async function wb(ind) {
  const url = `https://api.worldbank.org/v2/country/IND/indicator/${ind.id}?format=json&per_page=100`;
  let body;
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA } });
    if (!res.ok) return { ...ind, ok: false, error: `HTTP ${res.status}`, series: null, latest: null };
    body = await res.json();
  } catch (e) { return { ...ind, ok: false, error: `network: ${e.message}`, series: null, latest: null }; }
  // Validate the SHAPE — the World Bank signals an error by returning a
  // different shape, not a different status.
  if (!Array.isArray(body) || body.length < 2 || !Array.isArray(body[1])) {
    return { ...ind, ok: false, error: 'unexpected response shape', series: null, latest: null };
  }
  const series = body[1].filter(r => r && r.value != null)
    .map(r => ({ year: Number(r.date), value: r.value }))
    .sort((a, b) => a.year - b.year);
  if (!series.length) return { ...ind, ok: false, error: 'no values returned', series: null, latest: null };
  return { ...ind, ok: true, error: null, name: body[1][0].indicator.value,
    lastupdated: body[0]?.lastupdated ?? null, series, latest: series[series.length - 1] };
}

const health = {};
for (const ind of WB) {
  const r = await wb(ind);
  health[ind.key] = r;
  console.log(`${ind.id.padEnd(16)} ` + (r.ok
    ? `${String(r.latest.value).padStart(16)}  (${r.latest.year})  ${r.series.length} years`
    : `FAILED — ${r.error}`));
}

/* THE DERIVED DEATH TOTAL. A rate is not a number of people, and most readers
   cannot turn one into the other, so the multiplication is done here — with
   the population taken from THE SAME YEAR as the rate, not the latest one.
   Using 2024's population against a 2019 rate would inflate the answer and
   would be the sort of quiet error this whole site exists to avoid. */
const wash = health.wash_mortality_per_100k;
const pop = health.population;
let washDeaths = null;
if (wash?.ok && pop?.ok) {
  const y = wash.latest.year;
  const popSame = pop.series.find(p => p.year === y);
  if (popSame) {
    washDeaths = {
      year: y,
      rate_per_100k: wash.latest.value,
      population: popSame.value,
      deaths: Math.round(wash.latest.value / 100000 * popSame.value),
      sum: `${wash.latest.value} per 100,000 x ${popSame.value.toLocaleString('en-IN')} people, both for ${y}`,
      note: 'The rate and the population are taken from the same year. Applying an older rate to a '
          + 'newer population would inflate the total.',
    };
  }
}

const out = {
  subject: 'India\'s rivers, and what unsafe water costs',
  role: 'the national context for one river, plus the health layer no river table carries',
  state_label: 'PERIODIC',
  kind: 'counted',

  ranking: {
    source: {
      name: 'CPCB National Water Quality Monitoring Programme data, as compiled by RiverWatch India',
      via: xc.crosscheck.source.url,
      note: 'Built from the station table already committed in data/yamuna-crosscheck.json. '
          + 'No new network call.',
      primary_caveat: 'This is a SECONDARY compiler. Every reading on the Yamuna page itself comes '
                    + 'from CPCB directly.',
    },
    limits: { bod: LIMIT_BOD, bod_unit: 'mg/L', fc: LIMIT_FC, fc_unit: 'MPN/100 mL',
      authority: 'Primary Water Quality Criteria notified under the Environment (Protection) Rules, 1986' },
    method: `A river's figure is the WORST reading across its stations. Rivers with fewer than `
          + `${MIN_STATIONS} stations in the table are excluded, because one station is a station, not a river.`,
    rivers_ranked: rivers.length,
    stations_used,
    merged_rows_left_out: merged_rows,
    rivers,
    unranked,
    /* THE FLAW, ON THE PAGE. The wording follows the data: if the compiler ever
       restores Delhi, the river is ranked and this stops saying otherwise. */
    the_delhi_hole: {
      headline: yamunaRanked ? 'The Yamuna is ranked from the compiled table.' : 'The Yamuna is not ranked here.',
      yamuna_rows_in_source: xc.crosscheck.yamuna_rows,
      yamuna_rows_intact: xc.crosscheck.yamuna_rows_intact,
      yamuna_delhi_rows_in_source: delhiRows,
      yamuna_worst_bod_here: yamunaRow?.bod_worst ?? yamunaRow?.bod_worst_here ?? null,
      yamuna_worst_bod_cpcb_delhi: worstDelhi2025,
      yamuna_worst_bod_cpcb_delhi_2024: CPCB.delhi.bod_worst,
      cpcb_source: 'CPCB, water quality data of river Yamuna 2025 and water quality of rivers 2024, station '
                 + `${CPCB.delhi.code} — ${CPCB.delhi.place}`,
      reading: yamunaRanked
        ? `CPCB's own tables put the river's worst Delhi reading at ${CPCB.delhi.bod_worst} mg/L in 2024 and `
          + `${worstDelhi2025} in 2025, both at ${CPCB.delhi.place}.`
        : 'The ranking comes from RiverWatch India\'s compilation of CPCB data, and that table has lost '
          + 'the Delhi stations: their names are run into the row for the next one downstream. '
          + `CPCB's own tables read ${CPCB.delhi.bod_worst} mg/L in Delhi in 2024 and ${worstDelhi2025} in 2025, both at ${CPCB.delhi.place}.`,
    },
    the_station_count_caveat: 'Each figure is a maximum, so a river with more stations has more '
      + 'chances to record a bad one. The station count is printed on every row. A river measured '
      + 'more is not a river polluted more.',
  },

  health: {
    role: 'CPCB measures the water. Nobody in that chain counts a person. This is that layer.',
    indicators: health,
    wash_deaths: washDeaths,
    what_it_is_not: [
      'It is not attributable to any one river. It is a national figure for unsafe water, '
        + 'sanitation and hygiene together, and no published figure isolates the Yamuna.',
      'It is a modelled attribution, not a count of death certificates. WHO estimates what share '
        + 'of deaths from diarrhoea, respiratory infection, malnutrition and other causes is '
        + 'attributable to WASH exposure.',
      'The rate is from 2019 and is the most recent WHO published. It is not this year\'s figure.',
    ],
    kind: 'modelled',
  },

  holes: [
    'There is no published figure for illness or death caused by any single Indian river.',
    'India\'s own waterborne-disease surveillance (IDSP outbreak reporting) publishes outbreak '
      + 'counts rather than a national burden, and was not obtained for this build.',
    'CPCB\'s Polluted River Stretches report assigns priority classes to stretches and would be a '
      + 'better ranking than a maximum-of-stations. It is a PDF and was not parsed for this build.',
  ],
  caveats: [
    'A ranking of maxima is not a ranking of how polluted a river is overall.',
    'The health figures are modelled attributions and are marked as modelled.',
    'A rate and a total are different claims. The total states its own multiplication.',
    'A failed indicator is recorded as null for that indicator alone, never as zero.',
  ],
  fetched: { epochMs: Date.now() },
};

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(out, null, 2) + '\n');

console.log(`\n${rivers.length} rivers with ${MIN_STATIONS}+ stations, from ${out.ranking.stations_used} stations`);
console.log('worst ten by measured BOD:');
for (const r of rivers.slice(0, 10)) {
  console.log(`  ${r.river.padEnd(16)} BOD ${String(r.bod_worst).padStart(5)} (${String(r.bod_times_limit).padStart(5)}x limit)  ` +
    `bacteria ${String(r.fc_worst == null ? '—' : r.fc_worst.toLocaleString('en-IN')).padStart(12)}  ${r.stations} stations`);
}
for (const u of unranked) console.log(`\nNot ranked: ${u.river}. ${u.bod_worst_here} in this table, ${u.bod_worst_cpcb ?? 'not transcribed'} at CPCB.`);
if (washDeaths) console.log(`\nWASH deaths ${washDeaths.year}: ${washDeaths.deaths.toLocaleString('en-IN')} (${washDeaths.sum})`);
console.log(`wrote ${OUT}`);
