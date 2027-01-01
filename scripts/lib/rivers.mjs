/**
 * rivers.mjs — reading RiverWatch India's station table without being misled
 * by it. Shared by fetch-yamuna.mjs (the table) and fetch-rivers-india.mjs
 * (the ranking), and tested in lib/rivers.test.ts.
 *
 * ★ WHAT IS WRONG WITH THE TABLE, MEASURED 1 JANUARY 2027 AGAINST CPCB'S 2024
 * PDFs. Its values are good: all 1,504 rows that could be matched by station
 * code carry CPCB's own BOD maximum. Its ROWS are not. Where CPCB prints "-"
 * for temperature, the compiler dropped the station and ran its name into the
 * next row it did keep. Seven Delhi stations went that way, so code 30030 is
 * named "PALLA … WAZIRABAD … OKHLA … ASGARPUR" and its 116 mg/L belongs to
 * Asgarpur, in Uttar Pradesh, alone.
 *
 * So a merged row means two things: its name cannot be trusted, and the river
 * it names has lost stations. The second is the one that breaks a ranking.
 */

/** True when a STATE field names a state more than once. One station cannot
    be in two states, so this is the unambiguous sign of a merged row. */
export function stateRepeats(state) {
  const t = String(state).trim().split(/\s+/);
  for (let n = 1; n <= 2 && n * 2 <= t.length; n++) {
    if (t.slice(n, n * 2).join(' ') === t.slice(0, n).join(' ')) return true;
  }
  return false;
}

const AFTER_NAME = "(?:\\s+(?:AT|U\\/S|D\\/S|AFTER|BEFORE|BEFOR|B\\/C|A\\/C|NEAR|DOWN|DOWNSTREAM|UPSTREAM)\\b|,|$)";
const AT_START = new RegExp(`^\\s*RIVER\\s+([A-Z\\-' ]+?)${AFTER_NAME}`);
const ANYWHERE = new RegExp(`\\bRIVER\\s+([A-Z\\-' ]+?)${AFTER_NAME}`);

/** The river a station measures. A confluence station names two; the FIRST is
    the one being measured. Some names open with the tail of the previous row
    ("… DISTRICT. PUNE. RIVER BHIMA AT D/S OF BUNDGARDEN"), so a name that does
    not open with RIVER is searched, unless what comes first is itself a
    stream ("SUKETI KHAD BEFORE CONF. WITH RIVER BEAS" measures the Suketi). */
export function riverOf(name) {
  const n = String(name).toUpperCase();
  const m = AT_START.exec(n);
  if (m) return clean(m[1]);
  const bare = /^\s*RIVER\s+([A-Z\-']+)/.exec(n);
  if (bare) return clean(bare[1]);
  const later = ANYWHERE.exec(n);
  if (!later) return null;
  const before = n.slice(0, later.index);
  if (/CONF|BEFORE|WITH|STREAM\)|KHAD|KHAND|CANAL|LUI/.test(before)) return null;
  return clean(later[1]);
}
const clean = (s) => s.replace(/[\s-]+$/, '').trim() || null;

/** Every river named anywhere in a merged row: the rivers that lost stations. */
export function riversNamedIn(name) {
  return [...new Set([...String(name).toUpperCase().matchAll(/\bRIVER\s+([A-Z]+)/g)].map((m) => m[1]))];
}

export function title(s) {
  return s.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase()).replace(/\bOf\b/g, 'of').trim();
}

/**
 * Rank rivers by their worst station.
 * Merged rows are left out. A river named in a merged row is ranked only if
 * its remaining worst reading is still the one CPCB publishes; otherwise it is
 * returned in `unranked`, because a maximum taken without the worst station is
 * wrong rather than approximate.
 */
export function rankRivers(stations, cpcb, { minStations = 3, limitBod = 3, limitFc = 2500 } = {}) {
  const merged = stations.filter((s) => stateRepeats(s.state));
  const damaged = new Set(merged.flatMap((s) => riversNamedIn(s.name)));
  const seen = new Set();
  const by = new Map();
  for (const s of stations) {
    if (stateRepeats(s.state) || s.bod == null || seen.has(s.code)) continue;
    seen.add(s.code);
    const r = riverOf(s.name);
    if (!r) continue;
    if (!by.has(r)) by.set(r, []);
    by.get(r).push(s);
  }
  const rivers = [], unranked = [];
  for (const [name, rows] of by) {
    if (rows.length < minStations) continue;
    const bods = rows.map((s) => s.bod);
    const fcs = rows.map((s) => s.fc).filter((v) => v != null);
    const worst = Math.max(...bods);
    const fc = fcs.length ? Math.max(...fcs) : null;
    const rec = {
      river: title(name),
      stations: rows.length,
      bod_worst: +worst.toFixed(1),
      bod_mean: +(bods.reduce((a, b) => a + b, 0) / bods.length).toFixed(1),
      fc_worst: fc,
      bod_times_limit: +(worst / limitBod).toFixed(1),
      fc_times_limit: fc == null ? null : Math.round(fc / limitFc),
      stations_flagged: rows.filter((s) => s.polluted || s.contaminated).length,
    };
    const primary = damaged.has(name) ? cpcb.rivers.find((r) => r.river === rec.river) : null;
    if (damaged.has(name) && primary?.bod_worst !== rec.bod_worst) {
      unranked.push({ river: rec.river, stations: rec.stations, bod_worst_here: rec.bod_worst,
        bod_worst_cpcb: primary?.bod_worst ?? null,
        why: 'The compiled table has lost stations on this river, its worst one among them.' });
    } else rivers.push(rec);
  }
  rivers.sort((a, b) => b.bod_worst - a.bod_worst);
  return { rivers, unranked, merged_rows: merged.length,
    stations_used: rivers.reduce((a, r) => a + r.stations, 0) };
}
