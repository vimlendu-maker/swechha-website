/* THE HOMEPAGE'S LIVE PARTS. Pure functions: data in, one line of HTML out.
   build-hero.mjs writes each into design/home.html on every hourly build, so
   all of it is in the markup and reads with JavaScript off. */

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const HOUR = 3600000;
const DAY = 24 * HOUR;
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "31-12-2026 22:00:00", IST, to epoch ms. */
export function obsMs(s) {
  const m = /^(\d\d)-(\d\d)-(\d{4}) (\d\d):(\d\d)/.exec(s || '');
  return m ? Date.UTC(+m[3], m[2] - 1, +m[1], +m[4], +m[5]) - 5.5 * HOUR : NaN;
}
const ist = (ms) => new Date(ms + 5.5 * HOUR);
const hhmm = (ms) => ist(ms).toISOString().slice(11, 16);
const isoDay = (ms) => ist(ms).toISOString().slice(0, 10);
const dayWords = (iso) => `${+iso.slice(8)} ${MON[iso.slice(5, 7) - 1]}`;

/** Archive rows, oldest first, one per observed hour (the last revision wins). */
export function readRows(text) {
  const by = new Map();
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    const r = JSON.parse(line);
    const ms = obsMs(r.obs);
    if (Number.isFinite(ms) && r.city?.aqi > 0) by.set(ms, { ms, worst: r.city.aqi, mean: r.mean });
  }
  return [...by.values()].sort((a, b) => a.ms - b.ms);
}

/* ── THE LAST 24 HOURS ───────────────────────────────────────────────────── */
export function dayLine(rows, limit) {
  const last = rows.at(-1);
  if (!last) return null;
  const from = last.ms - DAY;
  const pts = rows.filter((r) => r.ms >= from);
  if (pts.length < 8) return null;
  const top = Math.max(200, Math.ceil(Math.max(...pts.map((p) => p.worst)) / 100) * 100);
  const x = (ms) => +(((ms - from) / DAY) * 1000).toFixed(1);
  const y = (v) => +(100 - (v / top) * 100).toFixed(1);
  /* A gap in the feed is a gap in the line, never a straight guess across it. */
  const path = (key) => {
    let d = ''; let prev = -Infinity;
    for (const p of pts) {
      if (!(p[key] > 0)) continue;
      d += `${p.ms - prev > 3.5 * HOUR ? 'M' : 'L'}${x(p.ms)} ${y(p[key])}`;
      prev = p.ms;
    }
    return d;
  };
  const worst = pts.map((p) => p.worst);
  const lo = Math.min(...worst); const hi = Math.max(...worst);
  const over = worst.filter((v) => v > limit).length;
  const said = over === pts.length
    ? `Over the safe limit at every reading, from ${lo} to ${hi}.`
    : over === 0 ? `Within the safe limit at every reading, from ${lo} to ${hi}.`
      : `Over the safe limit at ${over} of ${pts.length} readings, from ${lo} to ${hi}.`;
  return { lo, hi, over, n: pts.length, said,
    html: `<div class="hx-plot" role="img" aria-label="${esc(`Delhi's worst monitor over 24 hours to ${hhmm(last.ms)} IST. ${said} The city average is now ${last.mean}.`)}">`
      + `<svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><path class="hx-lim" d="M0 ${y(limit)}H1000"/><path class="hx-avg" d="${path('mean')}"/><path class="hx-wst" d="${path('worst')}"/></svg>`
      + `<span class="hx-k hx-k-w" style="top:${y(last.worst)}%"><b>${last.worst}</b> worst monitor</span>`
      + (last.mean > 0 ? `<span class="hx-k hx-k-a" style="top:${y(last.mean)}%"><b>${last.mean}</b> city average</span>` : '')
      + `<span class="hx-k hx-k-l" style="top:${y(limit)}%"><b>${limit}</b> safe limit</span></div>`
      + `<p class="hx-x" aria-hidden="true"><span>${hhmm(from)}</span><span>${hhmm(from + DAY / 2)}</span><span>${hhmm(last.ms)}</span></p>`
      + `<p class="cap hx-said">${esc(said)}</p>` };
}

/* ── YOUR CITY ───────────────────────────────────────────────────────────── */
export function cityList(air) {
  return air.cities
    .filter((c) => c.aqi > 0 && !c.suspect)
    .map((c) => [c.city, c.state, c.aqi, c.band, c.station.replace(/^(.*?),.* - (.*)$/, '$1, $2'), c.stations > 1 ? c.meanAqi : 0]);
}
export function cityOut(c, limit, lead) {
  const [name, state, aqi, band, station, mean] = c;
  const x = aqi / limit;
  return `<p class="lbl hx-c-l">${esc(lead)}</p><p class="hx-c-n${aqi > limit ? ' is-over' : ''}"><span class="num">${aqi}</span><span><b>${esc(name)}</b><i>${esc(state)}</i></span></p>`
    + `<p class="cap hx-c-s">${esc(band)}. ${aqi > limit ? `${x.toFixed(1)} times the safe limit` : 'Within the safe limit'}. ${esc(station)}${mean ? `; city average ${mean}` : ''}.</p>`;
}
export function cityPicker(air, limit) {
  const list = cityList(air);
  const states = new Map();
  list.forEach((c, i) => states.set(c[1], [...(states.get(c[1]) || []), i]));
  const opts = [...states.keys()].sort().map((s) => `<optgroup label="${esc(s)}">${
    states.get(s).sort((a, b) => list[a][0].localeCompare(list[b][0])).map((i) => `<option value="${i}">${esc(list[i][0])}</option>`).join('')}</optgroup>`).join('');
  /* Delhi has the whole band beside this, so the opening example is elsewhere. */
  const first = list.filter((c) => c[0] !== 'Delhi').sort((a, b) => b[2] - a[2])[0];
  return { n: list.length, first,
    html: `<label class="lbl hx-c-q" for="hx-city">Your city’s air</label><select id="hx-city" class="hx-sel" data-umami-event="home-city-picker"><option value="">Choose from ${list.length} cities</option>${opts}</select>`
      + `<div id="hx-city-out" aria-live="polite">${cityOut(first, limit, 'Highest outside Delhi now')}</div>`
      + `<script type="application/json" id="hx-city-data">${JSON.stringify({ limit, list }).replace(/</g, '\\u003c')}</script>` };
}

/* ── A MONTH OF DELHI ────────────────────────────────────────────────────── */
export function monthDays(rows, n = 30) {
  const last = rows.at(-1);
  if (!last) return [];
  const by = new Map();
  for (const r of rows) if (r.mean > 0) by.set(isoDay(r.ms), [...(by.get(isoDay(r.ms)) || []), r.mean]);
  /* Today is unfinished, so the run ends yesterday. */
  return Array.from({ length: n }, (_, i) => {
    const date = isoDay(last.ms - (n - i) * DAY);
    const v = by.get(date) || [];
    return { date, aqi: v.length >= 6 ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null };
  });
}
export const step = (aqi, limit) => (aqi == null ? 'x' : aqi <= limit ? 0 : aqi <= 200 ? 1 : aqi <= 300 ? 2 : aqi <= 400 ? 3 : 4);
export function monthGrid(days, limit) {
  const read = days.filter((d) => d.aqi != null);
  if (read.length < 15) return null;
  const over = read.filter((d) => d.aqi > limit).length;
  const said = over === read.length
    ? `Every one of the last ${read.length} days was over the safe limit.`
    : over === 0 ? `None of the last ${read.length} days was over the safe limit.`
      : `${over} of the last ${read.length} days were over the safe limit.`;
  return { over, n: read.length, said,
    html: `<h3 class="d2 hx-m-h">${said}</h3><ol class="hx-m" role="list">${days.map((d) => `<li class="hx-d${step(d.aqi, limit)}"><span class="sr">${dayWords(d.date)}: </span><span aria-hidden="true">${+d.date.slice(8)}</span><b>${d.aqi ?? '<span class="sr">no reading</span>'}</b></li>`).join('')}</ol>`
      + `<p class="cap hx-m-c">Delhi, average of all monitors for each day, ${dayWords(days[0].date)} to ${dayWords(days.at(-1).date)}. Safe limit ${limit}. CPCB.</p>` };
}

/* ── NEXT DATES ──────────────────────────────────────────────────────────── */
export function nextDates(file, now) {
  const today = isoDay(now);
  const real = (s) => /^\d{4}-\d\d-\d\d$/.test(s) && new Date(`${s}T00:00:00Z`).toISOString().startsWith(s);
  for (const d of file.dates) {
    if (!d.title || !d.place) throw new Error(`next-dates.json: an entry has no title or no place (${JSON.stringify(d)})`);
    if (!real(d.date) || (d.end && (!real(d.end) || d.end < d.date))) throw new Error(`next-dates.json: "${d.title}" has a bad date`);
    if (d.href && !/^(\/|https:\/\/)/.test(d.href)) throw new Error(`next-dates.json: "${d.title}" has a bad link`);
  }
  return file.dates.filter((d) => (d.end || d.date) >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);
}
export function datesHtml(list) {
  return `<p class="lbl hx-n-l">Next dates</p><ol class="hx-n" role="list">${list.map((d) => `<li data-until="${d.end || d.date}"><a href="${esc(d.href || '/act#hands')}" data-umami-event="home-next-date"><time datetime="${d.date}"><b>${+d.date.slice(8)}</b>${MON[d.date.slice(5, 7) - 1].slice(0, 3)}</time><span><strong>${esc(d.title)}</strong>${esc([d.end ? `to ${dayWords(d.end)}` : '', d.time, d.place].filter(Boolean).join(', '))}</span></a></li>`).join('')}</ol>`;
}
