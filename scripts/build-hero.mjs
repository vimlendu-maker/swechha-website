/* ═══════════════════════════════════════════════════════════════════════════
   THE HOMEPAGE HERO'S FOUR READINGS BECOME A BUILD ARTEFACT
   ───────────────────────────────────────────────────────────────────────────
   D-24.5 recorded that making home.html a build artefact is "a real
   architectural change nobody has taken". This takes it for the part that
   matters and no further: the hero's four READINGS are written from the
   committed datasets. The design, the bands, the prose and the layout stay
   hand-maintained. A hero slide can no longer disagree with the dataset under
   it, which is the whole defect this closes.

   WHY IT WAS NEEDED, in one line each:
     · The air slide read 412 while /now/air read 387, for a day. D-24.1 fixed
       the TICKER for exactly this reason and left the hero.
     · The fire slide read "118 thermal detections, 7 days" when the dataset
       said 24 over 5 — and FIRMS near-real-time is capped at 5 days, so the
       window had never matched any data this repo holds.
     · The yamuna slide's 0.3 is in the dataset and was typed anyway — as it
       still is in build-situation-yamuna.mjs, which this file does not fix.
     · The monsoon slide contradicted ITSELF: 501 against 512, and a normal of
       396 against 434, on one screen.

   ★ IT INJECTS ONLY WHAT IT CAN DERIVE WITHOUT INVENTING A SCALE.
   Air gets its numeral, verdict, multiplier, six-pip band and its
   screen-reader sentence, because CPCB publishes the band scale and the limit.
   Yamuna and fire get their numeral, unit and sentence — their verdicts
   ("Nothing can breathe", "Below season") and band positions are editorial
   judgements on a scale no source publishes, so they are left alone rather
   than computed from an invented one. Monsoon gets its numeral only, and its
   unresolved normal is REPORTED on every run instead of being papered over.

   ★ THE CROSS-CHECK IS THE REAL GUARANTEE.
   After injecting, each hero figure is compared with the same figure as
   rendered on its own situation page. Two independently-built answers to one
   question, compared — the pattern this repo already uses for the anchor
   registry and the situation slugs. Drift becomes a failed build rather than
   something a reader notices first.

   ★ IT REFUSES TO WRITE ON ANY MISMATCH. Every replacement must match exactly
   once inside its own slide. A hand edit that moves the markup fails this
   build instead of being silently skipped, which is how a "sync" script ends
   up doing nothing for six months.

   ★ IT NEVER TOUCHES A LINE ABOVE THE STYLESHEET'S EXTRACTED RANGES.
   shell() pins home.html's CSS by line number (situation-shell.mjs:136-139,
   last range ending at 3033) and every generator in the repo refuses to write
   if those move. This script only ever edits inside the id="h-*" panel <div> blocks,
   which begin well below that, and it asserts the file's line count is
   unchanged before writing.

   Usage:  node scripts/build-hero.mjs [--check]
           --check reports what would change and writes nothing.
   ═══════════════════════════════════════════════════════════════════════════ */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import * as S from './lib/situation-shell.mjs';
import { withSocialImage } from './lib/social-image.mjs';
import { stampLastmod } from './lib/lastmod.mjs';
import { homepageSlot, situationHref, TYPE_LABEL } from './lib/active-situation.mjs';
import { isCorroborated, METRIC_ORDER, METRIC_LABEL, METRIC_SHORT, HAZARD_SHORT, eventName } from './lib/event-figures.mjs';

const CHECK = process.argv.includes('--check');
/* ── TWO FILES, AND THE DISTINCTION IS THE WHOLE OF AD-28 §7 HERE. ────────
   HOME is the hand-maintained source, `design/home.html`. It keeps every
   comment it has ever had, its line count may not move, and this script edits
   it in place exactly as it always did.
   SHIP is `public/_pages/v3/home.html`, which is now a BUILD ARTEFACT — the
   source with its HTML and CSS comments stripped and its script's ledger ids
   redacted. D-24.5 recorded that making home.html a build artefact is "a real
   architectural change nobody has taken"; this takes the half of it that AD-28
   forces and no more. The DESIGN is still hand-maintained. What is generated is
   only the copy that ships.
   WHY IT COULD NOT BE DONE IN PLACE: seven CSS ranges in situation-shell.mjs
   and work-shell.mjs pin this file by absolute line number, all of them above
   3033, and stripping comments moves every line below the first one. */
/* Pulled off the shell rather than re-declared: this file already imports
   everything as `S`, and two copies of an escaper is how one of them ends up
   not escaping something. */
const { esc, n0 } = S;

const HOME = S.HOME_SRC;
const SHIP = join(S.V3, 'home.html');

const J = (f) => JSON.parse(readFileSync(join(S.ROOT, 'data', f), 'utf8'));

/* The archive fallback for the ticker's climate cell, COMPUTED rather than
   typed — the worst station's breach count in the last complete year, the same
   figure /now/climate-event leads on when no event is current. It used to be
   hand-written into home.html with nothing checking it. */
const { days: climateDays, year: climateYear } = (() => {
  const c = J('climate-india.json');
  const worst = [...c.stations].sort((a, b) =>
    b.last_complete.extreme_days - a.last_complete.extreme_days)[0];
  return { days: worst.last_complete.extreme_days, year: worst.last_complete.year };
})();

let bad = 0;
const fail = (m) => { console.error(`  FAIL ${m}`); bad++; };
const ok = (m) => console.log(`  ok   ${m}`);

/* ═══ THE READINGS, DERIVED ══════════════════════════════════════════════ */

/* CPCB's National AQI bands, in published order — the same list air-delhi.json
   carries and the same one the runtime fetch in home.html uses. */
const AQI_BANDS = ['Good', 'Satisfactory', 'Moderately Polluted', 'Poor', 'Very Poor', 'Severe'];

const AIR = J('air-delhi.json');
const YAM = J('yamuna-cpcb-2025.json');
const RAIN = J('rainfall-delhi.json');
const FIRE = J('fires-nw-india.json');

/* ── AIR ─────────────────────────────────────────────────────────────────── */
const airAqi = AIR.city_reading?.aqi;
const airBand = AIR.city_reading?.band;
const airLimit = AIR.aqiLimit;
if (typeof airAqi !== 'number' || !airBand || typeof airLimit !== 'number') {
  fail('air-delhi.json has no city_reading.aqi / .band / aqiLimit');
}
const airBandIdx = AQI_BANDS.indexOf(airBand);
if (airBandIdx < 0) fail(`air band "${airBand}" is not on CPCB's published scale`);
const airMult = (airAqi / airLimit).toFixed(1);
/* AD-27.6 clause 1. THE COMMITTED READING'S OWN HOUR, so the first paint can
   say what it is instead of "Committed reading." — a true sentence that named
   nothing a reader could check. The honesty vocabulary is that a reading
   carries its provenance AND its hour (BRANDING §3.4). Derived here rather
   than typed, for the same reason the numeral is: a hand-typed hour is wrong
   the first time the dataset is refreshed and nothing catches it. */
const ob = AIR.observed;
if (!ob || typeof ob.hh !== 'number' || typeof ob.mi !== 'number') {
  fail('air-delhi.json has no observed.hh / observed.mi — the hero states the observation hour');
}
const pad2 = (n) => String(n).padStart(2, '0');
const airHour = ob ? `${pad2(ob.hh)}:${pad2(ob.mi)}` : '';
/* AD-27.6-A. THE STAMP CARRIES ITS DATE, NOT ONLY ITS HOUR.
   "Observed 10:00 IST." is only true on the day it was built. Measured on
   23 August: the page had been built from a 22 August observation and was
   still telling every reader "Observed 10:00 IST", which reads as this
   morning. An hour without a date is a claim the page cannot keep once the
   build is a day old — and the build going stale is precisely the failure
   this pass is hardening against, so the stamp has to survive it. Same shape
   as /api/air's own observedLabel() ("02:00 IST, 23 August 2026"), so the
   homepage, /now/air and the route all print one format. */
const AIR_MON = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];
if (ob && (typeof ob.d !== 'number' || typeof ob.m !== 'number' || typeof ob.y !== 'number')) {
  fail('air-delhi.json observed has no y / m / d — the hero stamps the observation date');
}
/* The observation as an instant, for the deck's own age check (AD-42 B-4 on
   the client). IST wall-clock minus 5:30, by field — never Date.parse. */
const airObsUtc = ob ? new Date(Date.UTC(ob.y, ob.m - 1, ob.d, ob.hh, ob.mi) - 19800000).toISOString() : '';
const airStamp = ob ? `${airHour} IST, ${ob.d} ${AIR_MON[ob.m - 1]} ${ob.y}` : '';
/* AD-46 PRINTED A SECOND CLOCK BESIDE THE FIRST — "observed" (CPCB's, when the
   air was measured) and "last checked" (ours, when this build's fetch asked).
   The 2026-09-10 copy pass struck the second one from the page: a fetch time is
   our own bookkeeping, not an observation, and the homepage is the regime where
   the figure stands clean. The computation went with it rather than being left
   here to fail the build over a value nothing prints. The heartbeat in
   air-hourly.yml still bounds the staleness; it is simply no longer narrated. */

/* ── YAMUNA. The station, by name, out of the source table. ──────────────── */
const nizam = (YAM.stations || []).find((s) => /nizamuddin/i.test(s.station || ''));
if (!nizam) fail('yamuna-cpcb-2025.json has no Nizamuddin station');
const yamDo = nizam?.do?.min;
const yamLimit = YAM.limits?.do?.value;
if (typeof yamDo !== 'number') fail('the Nizamuddin row has no do.min');
if (typeof yamLimit !== 'number') fail('yamuna-cpcb-2025.json has no limits.do.value');
/* The floor matters to the sentence: 0.3 is what the method reports, so the
   true value is at or below it, and the slide says so rather than asserting
   0.3 as a measurement. */
const yamAtFloor = YAM.reporting_floor?.do === yamDo;

/* ── MONSOON. Reading only; the normal is unresolved by design. ─────────── */
const rainTotal = RAIN.reading?.total_mm;
if (typeof rainTotal !== 'number') fail('rainfall-delhi.json has no reading.total_mm');
const rainNormal = RAIN.normal_mm;

/* ── FIRE. VIIRS S-NPP, the sensor the slide names. ──────────────────────── */
/* ── A READING THAT HAS STOPPED MOVING LEAVES THE DECK ───────────────────
   Rain and fire were read once, in August 2026, by steps no schedule runs, and
   stood on the homepage as current until January 2027, the fire slide through
   the whole stubble season it said had not opened. The age is now checked on
   every build. Out of date means `hidden`, which takes the slide out of the
   deck, its tabs and its count; fresh data brings it back with no edit. */
const DAY_MS = 86400000;
const rainAsOf = Date.parse(`${RAIN.reading?.as_of_label} ${String(RAIN.reading?.since).slice(0, 4)} 12:00 GMT+0530`);
if (!Number.isFinite(rainAsOf)) fail('rainfall-delhi.json reading.as_of_label is not a day and month');
if (!FIRE.fetched?.epochMs) fail('fires-nw-india.json has no fetched.epochMs');
const STALE = {
  'h-monsoon': Date.now() - rainAsOf > 14 * DAY_MS,
  'h-fire': Date.now() - FIRE.fetched?.epochMs > 7 * DAY_MS,
};

const viirs = (FIRE.sensors || []).find((s) => s.id === 'VIIRS_SNPP_NRT');
if (!viirs) fail('fires-nw-india.json has no VIIRS_SNPP_NRT sensor');
const fireCount = viirs?.count;
const fireDays = FIRE.window?.days;
if (typeof fireCount !== 'number') fail('the VIIRS sensor row has no count');
if (typeof fireDays !== 'number') fail('fires-nw-india.json has no window.days');

if (bad) { console.error(`\nREFUSING TO WRITE: ${bad} data check(s) failed.`); process.exit(1); }

/* A readout renders its decimal point as its own span, so a value cannot be
   injected as plain text without losing the treatment. */
const readout = (n) => String(n).includes('.')
  ? String(n).replace('.', '<span class="dp">.</span>')
  : String(n);

/* ═══ THE EDITS, SCOPED TO ONE SLIDE EACH ════════════════════════════════ */
const SLIDES = [
  {
    id: 'h-air',
    figure: airAqi,
    edits: [
      /* ONE RULE FOR BOTH, because they are one fact. data-committed is the
         attribute the runtime upgrade compares against before it touches a
         digit (AD-27.6 clause 2), so an attribute left behind by a partial
         edit would make every load look like a change and reinstate the exact
         flash this ruling removes. Writing them together makes that
         impossible. */
      [/(<span class="readout" data-committed=")[^"]*(" aria-hidden="true">)[^<]*(?:<span class="dp">\.<\/span>[^<]*)?(<\/span>)/,
        `$1${airAqi}$2${readout(airAqi)}$3`, 'readout, and the committed-value attribute beside it'],
      [/(id="h-air" data-observed-utc=")[^"]*(")/, `$1${airObsUtc}$2`,
        'the observation instant the deck checks its own age against'],
      [/(<span class="s-hero-prov">)[^<]*(<\/span>)/,
        `$1Observed ${airStamp}.$2`,
        'provenance: the source\'s own observation stamp. AD-46 printed a second clock beside it —\n         when Swechha last checked — and the 2026-09-10 copy pass struck it: a fetch time is our\n         bookkeeping, not an observation, and the homepage is the regime where the figure stands clean.'],
      /* THE PROVENANCE MUST DESCRIBE THE NUMBER BESIDE IT — AD-42C.
         This line has now been wrong in two opposite directions. It read
         "CPCB continuous monitor, Anand Vihar" while the figure above it was
         a DOUBLED sub-index; AD-42 fixed the arithmetic and made the figure
         the mean of the 44, so the line became the count. The owner then
         ruled the headline back to the worst monitor — which makes naming a
         single monitor correct again, but ONLY if the line also says it was
         selected as the worst, and out of how many. "Anand Vihar" alone
         reads as "this is where we happen to measure Delhi"; the number is
         not Delhi, it is the worst of 44, and the reader has to be told
         which. The count travels with the name for that reason. */
      [/(<span class="s-hero-stn">)[^<]*(<\/span>)/,
        `$1${AIR.city_reading.station.replace(/,\s*Delhi\s*-\s*/, ', ')}$2`, 'provenance: the worst monitor, named'],
      [/(<span class="s-hero-loc">, )[^<]*(<\/span>)/,
        `$1worst of ${AIR.spread.stations} CPCB monitors$2`, 'provenance: the count it was selected from'],
      /* THE NAME AND THE AVERAGE SHOW ON PHONES TOO. The whole disclosure used
         to sit in .s-hero-loc, which is display:none below 861px, so a phone
         read "Delhi-NCR, 375" with nothing saying it was one monitor. */
      [/(<span class="s-hero-mean">)[^<]*(<\/span>)/,
        `$1City average ${AIR.city_mean.aqi}.$2`, 'provenance: the city average, beside the worst'],
      /* THE PROSE CLAUSE IS THE MULTIPLIER IN WORDS, so it is written from the
         same arithmetic as .mult and not left to a hand edit. It was not, and
         it drifted: the slide shipped "3.9 times the limit" beside a .mult of
         "3.1×", two statements of one division on one screen. The runtime
         script used to paper over it by rewriting the clause on every load;
         now that nothing repaints (AD-27.6-A), the build has to be right. */
      [/(<span class="s-hero-cut">)[\d.]+( times the limit)/,
        `$1${airMult}$2`, 'prose clause: the multiplier in words'],
      /* SURGICAL, NOT REGENERATED. The .sr sentence is the accessible mirror
         of the whole slide and carries editorial clauses the datasets do not
         hold — "Nothing can breathe", the state word. Rebuilding it from a
         template silently deleted them the first time this ran. So only the
         figures inside it move. */
      [/(<span class="sr">Delhi’s worst monitor \/ Air quality index\. )[\d.,]+( AQI)/,
        `$1${airAqi}$2`, 'sentence: the numeral'],
      [/(24-hour rolling\. )[A-Za-z ]+(\.)/, `$1${airBand}$2`, 'sentence: the band'],
      [/(<p class="mult"><b>)[^<]*(<\/b>)/, `$1${airMult}&#215;$2`, 'multiplier'],
      [/(<p class="verdict[^"]*">)[^<]*(<\/p>)/, `$1${airBand}$2`, 'verdict'],
      [/(<div class="bands[^"]*" role="img" aria-label=")Band \d+ of 6, [^"]*(">)((?:<i[^>]*><\/i>){6})/,
        (m, a, b) => `${a}Band ${airBandIdx + 1} of 6, ${airBand}${b}`
          + Array.from({ length: 6 }, (_, k) => k < airBandIdx ? '<i class="on"></i>'
            : k === airBandIdx ? '<i class="on tip"></i>' : '<i></i>').join(''),
        'six-pip band scale'],
    ],
    /* `[^>]*` AND NOT `>` — AD-27.6 clause 2 puts data-committed on the
       numeral of EVERY page that runs the /api/air upgrade, /now/air included,
       so the tag this cross-check reads legitimately grew an attribute and the
       old anchored pattern stopped matching. A cross-check that fails because
       the other page gained an attribute is a cross-check that will be deleted
       by the next person; it matches the id, not the tag's exact shape. */
    crossCheck: { file: 'situation-air.html', re: /id="air-aqi"[^>]*>([0-9,]+)/, label: '/now/air' },
  },
  {
    id: 'h-yamuna',
    figure: yamDo,
    edits: [
      /* THE SOURCE LINE NAMES THE TABLE THE FIGURE CAME FROM. It said "DPCC
         monthly grab sample, last drawn 4 August 2026" over a 2025 CPCB minimum. */
      [/(<p class="cap s-hero-src">)Lowest reading of \d{4}/, `$1Lowest reading of ${YAM.year}`, 'source line: the year of the table'],
      [/(<span class="readout" aria-hidden="true">)[^<]*(?:<span class="dp">\.<\/span>[^<]*)?(<\/span>)/,
        `$1${readout(yamDo)}$2`, 'readout'],
      [/(<span class="sr">Yamuna at Nizamuddin \/ Dissolved oxygen\. )[\d.,]+( milligrams)/,
        `$1${yamDo}$2`, 'sentence: the numeral'],
      /* `\d+(?:\.\d+)?` and NOT `[\d.]+` — the greedy character class ate the
         sentence's full stop, turning "minimum of 5." into "minimum of 5
         Nothing can breathe." A number pattern must not be able to consume
         punctuation that belongs to the prose around it. */
      [/(against a legal minimum of )\d+(?:\.\d+)?/, `$1${yamLimit}`, 'sentence: the legal minimum'],
    ],
    crossCheck: null,
  },
  {
    id: 'h-monsoon',
    figure: rainTotal,
    /* THE NORMAL IS STATED ONLY WHEN IT IS SETTLED (owner, 22 August).
       The slide gave two different normals — 396 in its sentence, 434 in its
       limit line — so it stops stating one at all until `normal_mm` is filled
       in. Supplying the figure in the dataset flips both lines back
       automatically; nothing here needs editing again.

       AND IT NAMES NO HOLE (AD-28, 23 August). The limit line used to read
       "No legal threshold. The normal for these dates is not confirmed here."
       — the second sentence was an apology about our page, and the owner
       struck that style site-wide the next day (§2.3: a hole in external data
       may be stated as a fact about the data, never as an apology about the
       page). /act and the Record band lost their versions of the same device
       in the same pass. "No legal threshold." is a fact about the world and
       stands on its own; do not re-attach a second sentence to it.

       THE VERDICT SURVIVES, and that is derived rather than assumed: 501 is
       above BOTH candidate normals, so "Above normal" holds whichever turns
       out to be right. If a future reading falls between them the check below
       fails, because then the word would depend on the unsettled figure. */
    edits: [
      [/(<span class="readout" aria-hidden="true">)[^<]*(?:<span class="dp">\.<\/span>[^<]*)?(<\/span>)/,
        `$1${readout(rainTotal)}$2`, 'readout'],
      [/(<span class="sr">Delhi \/ Rainfall, season to date\. )[\d.,]+( millimetres since 1 June)(?:, against a normal of [\d.,]+ for the same dates)?/,
        rainNormal === null
          ? `$1${rainTotal}$2`
          : `$1${rainTotal}$2, against a normal of ${rainNormal} for the same dates`,
        'sentence: the reading, and the normal only if settled'],
      [/(<span class="limit">)[^<]*(<\/span>)/,
        rainNormal === null
          ? '$1No legal threshold.$2'
          : `$1Normal to ${RAIN.reading?.as_of_label || 'date'} is ${rainNormal}mm.$2`,
        'limit line: the normal, or the named hole'],
    ],
    crossCheck: null,
  },
  {
    id: 'h-fire',
    figure: fireCount,
    edits: [
      [/(<span class="readout" aria-hidden="true">)[^<]*(?:<span class="dp">\.<\/span>[^<]*)?(<\/span>)/,
        `$1${readout(fireCount)}$2`, 'readout'],
      [/(<span class="unit">)thermal detections, \d+ days(<\/span>)/,
        `$1thermal detections, ${fireDays} days$2`, 'unit and window'],
      [/(<span class="sr">North India \/ Active fire detections\. )\d+( thermal detections, )\d+( days)/,
        `$1${fireCount}$2${fireDays}$3`, 'sentence: the count and the window'],
    ],
    crossCheck: null,
  },
];

/* ═══ THE STATE CHIP, FROM THE REGISTER ══════════════════════════════════
   The fourth consumer of situation-shell.mjs's cadence(). Read that comment
   for why: on 23 August this deck's Air slide said Periodic while /now said
   LIVE about the same reading from the same dataset, because the word was
   typed into design/home.html by hand and nothing derived it.

   IT IS INJECTED FOR THE SAME REASON THE READINGS ARE. A hand-typed cadence
   is wrong the first time a source changes how it delivers, and nothing
   catches it — which is precisely what happened. Now the word comes from
   each situation's own dataset, so the deck cannot contradict the card on
   /now or the badge on the situation page.

   Each slide already links to exactly one situation, so the mapping is the
   href, restated. If a fifth slide is added without an entry here the build
   fails rather than shipping an unstated cadence. */
/* The four confidence words' display labels, for the screen-reader sentence.
   Imported by value rather than re-derived so the homepage cannot invent a
   fifth word the validator would reject on the page itself. */
const CLAIM_STATUS_LABEL = {
  preliminary: 'Preliminary', media_report: 'Media report',
  official_estimate: 'Official estimate', confirmed: 'Confirmed',
};
const HAZ_WORD = {
  glof: 'glacial lake outburst flood', cloudburst: 'cloudburst', flood: 'flood',
  landslide: 'landslide', cyclone: 'cyclone', extreme_rain: 'extreme rainfall',
};

const HERO_CADENCE = {
  'h-air': 'air', 'h-yamuna': 'yamuna', 'h-monsoon': 'climate', 'h-fire': 'fire',
};
for (const slide of SLIDES) {
  const id = HERO_CADENCE[slide.id];
  if (!id) fail(`${slide.id} has no entry in HERO_CADENCE, so its state chip cannot be derived`);
  const word = S.cadence(id);
  const cls = S.STATES[word];
  /* Title Case, because that is how this deck has always set the chip — the
     shell-built pages use .tag in caps. verify-final.mjs:284 knows both. */
  const shown = word.charAt(0) + word.slice(1).toLowerCase();
  slide.edits.push([
    /(<p class="state )[a-z-]+("><i><\/i>)[^<]*(<\/p>)/,
    `$1${cls}$2${shown}$3`, 'state chip: the cadence word and its class'],
  );
}

/* ═══ APPLY ══════════════════════════════════════════════════════════════ */
let src = readFileSync(HOME, 'utf8');
const linesBefore = src.split('\n').length;
let changed = 0;

/* ── FINDING ONE SLIDE'S BLOCK ──────────────────────────────────────────────
   The four panels were `<article role="tabpanel">` until 24 August 2026, and
   that made this trivial: no article nests inside another, so the block ran
   from `lastIndexOf('<article')` to the next `</article>`. Lighthouse's
   agentic-browsing audit failed them ("ARIA role should be appropriate for the
   element" — ARIA in HTML allows application/document/feed/main/none/
   presentation/region on `article`, and NOT tabpanel), so the panels are now
   `<div>`, and `<div>` nests dozens deep inside each one. The next `</div>`
   after the opening tag closes an inner wrapper, not the panel — so a swapped
   tag name alone would have handed every regex below a truncated block and
   tripped the matched-exactly-once gate on markup that had not moved at all.

   Hence a depth walk. Returns [start, end] with `end` at the MATCHING close,
   so `src.slice(start, end)` is the panel without its closing tag — the same
   shape the `</article>` search produced, which is what the splice below and
   the floor-clause check both assume. Fails loudly rather than returning a
   guess: a panel this cannot delimit is a panel this script must not edit. */
const panelRange = (src, id) => {
  const at = src.indexOf(`id="${id}"`);
  if (at < 0) { fail(`${id} is not in home.html`); return null; }
  const start = src.lastIndexOf('<div', at);
  if (start < 0) { fail(`${id} has no enclosing panel <div>`); return null; }
  const TAG = /<div\b|<\/div>/g;
  TAG.lastIndex = start;
  let depth = 0;
  for (let m = TAG.exec(src); m; m = TAG.exec(src)) {
    depth += m[0] === '</div>' ? -1 : 1;
    if (depth === 0) return [start, m.index];
  }
  fail(`${id}'s panel <div> is never closed — the markup moved`);
  return null;
};

console.log('HERO READINGS');
for (const slide of SLIDES) {
  const range = panelRange(src, slide.id);
  if (!range) continue;                       // panelRange() has already failed loudly
  const [start, end] = range;

  let block = src.slice(start, end);
  const before = block;
  for (const [re, to, label] of slide.edits) {
    const hits = block.match(new RegExp(re.source, re.flags.replace('g', '') + 'g'));
    if (!hits || hits.length !== 1) {
      fail(`${slide.id}: ${label} matched ${hits ? hits.length : 0} times, expected exactly 1 — the markup moved`);
      continue;
    }
    block = block.replace(re, to);
  }
  if (slide.id in STALE) {
    const end1 = block.indexOf('>');
    const tag = block.slice(0, end1).replace(/\s+hidden$/, '') + (STALE[slide.id] ? ' hidden' : '');
    block = tag + block.slice(end1);
    ok(`${slide.id.padEnd(10)} ${STALE[slide.id] ? 'OUT OF DATE, so not in the deck' : 'fresh, in the deck'}`);
  }
  if (block !== before) changed++;
  src = src.slice(0, start) + block + src.slice(end);
  ok(`${slide.id.padEnd(10)} ${slide.figure}${block === before ? '  (already in step)' : '  (updated)'}`);
}

/* ── "ABOVE NORMAL" MUST HOLD UNDER EVERY CANDIDATE NORMAL ──────────────
   While the normal is unsettled, the verdict may only stand if it is true of
   all the candidates. 501 is above both 396 and 434, so it stands. A reading
   that fell between them would make the word depend on the figure nobody has
   confirmed, and that is a failure rather than a judgement call. */
if (rainNormal === null) {
  const cands = (RAIN.normal_candidates || []).map((c) => c.value).filter((v) => typeof v === 'number');
  if (!cands.length) {
    fail('rainfall-delhi.json has no normal_mm and no normal_candidates to test the verdict against');
  } else if (!cands.every((v) => rainTotal > v)) {
    fail(`h-monsoon: "Above normal" does not hold for every candidate normal (${rainTotal} vs ${cands.join(', ')})`);
  } else {
    ok(`h-monsoon  "Above normal" holds under every candidate normal (${cands.join(', ')})`);
  }
}

/* ── THE FLOOR CLAUSE MUST MATCH THE DATA ───────────────────────────────
   0.3 is the value CPCB's method REPORTS, not a measurement: the true figure is
   at or below it, and the slide says so. That clause is editorial and stays
   hand-written, so it is checked rather than generated — if the dataset ever
   reports a DO above its own reporting floor, an "at or below the detection
   limit" sentence becomes a false claim about a real measurement. */
{
  const r = panelRange(src, 'h-yamuna');
  const block = r ? src.slice(r[0], r[1]) : '';
  const saysFloor = /at or below the detection limit/.test(block);
  if (yamAtFloor && !saysFloor) {
    fail('h-yamuna: the reading sits at the reporting floor and the sentence does not say so');
  } else if (!yamAtFloor && saysFloor) {
    fail(`h-yamuna: the sentence says "at or below the detection limit" but ${yamDo} is above the floor of ${YAM.reporting_floor?.do}`);
  } else {
    ok(`h-yamuna   the floor clause matches the data (${yamAtFloor ? 'at the floor' : 'above the floor'})`);
  }
}

/* ── THE TICKER'S AIR CELL IS A READING TOO (AD-27.6-A) ─────────────────
   IT WAS THE LAST HAND-TYPED AQI ON THE SITE and it was wrong: the cell read
   387 while the hero four hundred lines above it read 311 and /now/air read
   311. Nobody saw it because the D-24.1 runtime script overwrote the cell on
   every load — so the defect was invisible with JavaScript on and shipped in
   the markup with JavaScript off. AD-27.6-A retires that script (nothing on
   this page may repaint a reading), which turns an invisible defect into a
   visible one unless the build writes the cell. So the build writes the cell.

   THE ARIA LABEL MOVES WITH THE NUMBER, both or neither: it hardcodes the
   value, so updating one and not the other hands a screen reader 387 while
   the screen says 311 — the same class of bug one level down.
   THE RED IS THE BREACH, not a decoration, so `is-over` follows the reading
   rather than staying where a previous value left it.

   This is the one edit outside a slide's panel, so it is applied to the
   whole file rather than through the SLIDES loop, and it carries the same
   matched-exactly-once rule everything else here does. */
{
  const over = airAqi > airLimit;
  const TICKER = [
    [/(id="tk-air" href="\/now\/air" aria-label="Delhi's air, )[\d.,]+( air quality index, )(?:over|within) the limit(")/,
      `$1${airAqi}$2${over ? 'over' : 'within'} the limit$3`, 'ticker: the aria-label'],
    [/(<span class="s-ticker-v)(?: is-over)?(" id="tk-air-v"><b>)[^<]*(<\/b>)/,
      `$1${over ? ' is-over' : ''}$2${airAqi}$3`, 'ticker: the figure and its breach class'],
  ];
  for (const [re, to, label] of TICKER) {
    const hits = src.match(new RegExp(re.source, 'g'));
    if (!hits || hits.length !== 1) {
      fail(`${label} matched ${hits ? hits.length : 0} times, expected exactly 1 — the markup moved`);
      continue;
    }
    src = src.replace(re, to);
    ok(`${'tk-air'.padEnd(10)} ${label}`);
  }
}

/* ── THE TICKER'S CLIMATE CELL FOLLOWS THE CURRENT EVENT ────────────────
   ★ IT WAS THE LAST HAND-TYPED READING ON THIS PAGE, and it had the same
   defect the air cell had before AD-27.6-A: "13 days / Mangaluru" was typed
   into the markup with no id, so no build step could reach it and no gate
   cross-checked it against data/climate-india.json. It would have gone stale
   silently the first time that figure moved.

   It now carries two jobs, and which one it does depends on the world:

     an event is current   the cell names it — the hazard and the place — and
                           links into /now/climate-event, which is opening on
                           the same event. The homepage is where most people
                           arrive, so a disaster that the situation page is
                           leading on cannot be absent from the front door.
     nothing is current    it falls back to the archive reading, computed from
                           the dataset rather than typed, so it can no longer
                           drift from it.

   ★ THE ARIA LABEL MOVES WITH THE CELL, both or neither — the same rule the
   air cell above follows, for the same reason. */

/* ═══ THE ACTIVE-SITUATION SLIDE ═════════════════════════════════════════
   ★ WHAT THIS CLOSES. When a regional disaster was being tracked, the
   homepage's only mention of it was one ticker cell reading "Glacial flood /
   Nepal" whose href was `/now/climate-event` — the standing rainfall archive,
   not the event. So the front door of the site pointed a reader who had just
   been told a disaster was happening at a page about how many days over 64.5mm
   Bhagalpur had in 2025. The deck above it, meanwhile, opened on air quality.

   ★ THE MECHANISM IS ONE ATTRIBUTE, AND THAT IS THE DESIGN.
   `rig()` builds the tab strip from `track.children` filtered by `!hidden`, so
   a hidden slide is not in the deck at all — no tab, no place in the count, no
   keyboard stop. Removing `hidden` therefore promotes the slide to FIRST with
   nothing else changing, and restoring it demotes it and gives Air the first
   position back automatically. There is no ordering code, no feature flag and
   no second source of truth about what the homepage leads on.

   ★ STABILISING MOVES THE BLOCK; IT DOES NOT HIDE IT.
   homepageSlot() returns 'rotation' for a stabilising event, which means still
   in the deck but no longer first. DOM order is the deck's order, so the block
   is spliced to sit after Air. It is written in home.html as one contiguous
   element with no other slide's markup inside it precisely so that this splice
   is a substring move rather than a parse.

   ★ THE FIGURES COME FROM THE SAME PLACE THE PAGE'S DO.
   `impact` on the dossier, read by event-figures.mjs out of the headlines and
   attributed there. So the numeral on the homepage and the numeral on
   /now/climate-event/<slug> cannot disagree — they are one value read twice,
   which is the whole reason this script exists for the other four slides. */
const SIT_ID = 'h-situation';

/* ── WHERE THE LCP HINT GOES, AS ONE FUNCTION WITH ONE ANSWER ─────────────
   ★ IT HAS TO BE REVERSIBLE AND THE FIRST VERSION WAS NOT. Moving the hint to
   the satellite frame when a situation is primary is correct; leaving it there
   after a demotion is not, because the satellite frame is then inside a hidden
   slide and the homepage ships with NO priority hint on the image that is
   actually the largest thing in the viewport. Tested by demoting the event and
   reading the artefact: `fetchpriority` on india-gate came back False.

   So the hint is not "moved" at all. It is SET, every run, from the one fact
   that decides it, and the losing tag is cleaned. */
function setLcp(html, toSatellite) {
  /* ★ TAG-SCOPED, NOT POSITIONAL, AND THAT WAS A REAL FAILURE.
     The first version matched `<img class="s-hero-eo" fetchpriority="high"`
     — the class immediately after the tag name. Then the box-reservation pass
     at the foot of this file inserted `width` and `height` there, so on the
     next run the tag read `<img width="1400" height="1232" class="s-hero-eo"
     fetchpriority="high"` and the clearing regex matched nothing. Demoting the
     event therefore left the hint on an image inside a hidden slide AND put a
     second one on Air: two priority hints, one of them on nothing. Measured off
     the artefact, not reasoned about.

     So each tag is rewritten as a tag. Attribute order stops mattering. */
  return html.replace(/<img\b[^>]*>/g, (tag) => {
    const isSat = /class="[^"]*\bs-hero-eo\b/.test(tag);
    const isAir = /src="\/images\/photos\/india-gate-hero\.jpg"/.test(tag);
    if (!isSat && !isAir) return tag;
    let t = tag
      .replace(/\s+fetchpriority="[^"]*"/g, '')
      .replace(/\s+loading="lazy"/g, '');
    const want = (isSat && toSatellite) || (isAir && !toSatellite)
      ? ' fetchpriority="high"'
      : ' loading="lazy"';
    return t.replace(/^<img/, `<img${want}`);
  });
}

/* Read once and shared: the ticker cell below needs the same answer, and two
   calls could in principle straddle a midnight that ages the event out. */
const HOMEPAGE = homepageSlot();

{
  const { slot, event: ev, status } = HOMEPAGE;
  const range = panelRange(src, SIT_ID);

  if (!range) {
    fail(`${SIT_ID} is not in design/home.html — the active-situation slide was removed`);
  } else if (!slot) {
    /* NO EVENT, OR A DEMOTED ONE. The slide goes back to hidden and Air is
       first again, which is the state this page shipped in for months and must
       return to cleanly. */
    const [start, end] = range;
    const block = src.slice(start, end);
    if (!/\shidden\b/.test(block)) {
      src = src.slice(0, start) + block.replace(/(role="tabpanel"[^>]*?)>/, '$1 hidden>') + src.slice(end);
      changed++;
      ok(`${SIT_ID.padEnd(10)} no active situation — slide hidden, Air is first`);
    } else {
      ok(`${SIT_ID.padEnd(10)} no active situation — already hidden`);
    }
    src = setLcp(src, false);
    ok(`${SIT_ID.padEnd(10)} the LCP hint is on Air, which is first again`);
  } else {
    const impact = ev.impact || {};
    /* ONE OUTLET IS NOT ENOUGH FOR THE FRONT OF THE SITE — isCorroborated(). */
    const rows = METRIC_ORDER.map((k) => [k, impact[k]]).filter(([, c]) => isCorroborated(c));
    const hedged = (c) => `${c.hedge ? `${c.hedge} ` : ''}${n0(c.value)}`;
    const lead = rows[0];
    const second = rows[1];
    const name = eventName(ev);
    /* "Nepal / Glacial flood" — the same construction the other four slides use
       ("Delhi-NCR / Air quality index"), so the deck reads as one instrument
       rather than four plus a guest. THE SHORT HAZARD FORM, because this column
       is narrow: the full "Glacial lake outburst flood" wrapped to two lines
       here and the page's own heading carries the long form anyway. */
    const subject = `${ev.location.text} / ${HAZARD_SHORT[ev.hazard] || ev.hazard}`;
    const href = situationHref(ev);
    const img = (() => {
      const f = join(S.ROOT, 'data/climate-events/imagery', `${ev.slug}.json`);
      if (!existsSync(f)) return null;
      const j = JSON.parse(readFileSync(f, 'utf8'));
      return j.after || j.latest || j.before || null;
    })();

    /* WITHOUT A FIGURE THERE IS NO NUMERAL, and the slide must still work. An
       active situation whose outlets have not printed a count is a real state —
       it is the state the Nepal event was in for its first hours — so the
       readout falls back to the corroboration count, which IS a number this
       repository performed itself and can stand behind. */
    const readout = lead ? n0(lead[1].value) : n0(ev.corroboration.independent_publishers);
    const unit = lead
      ? (METRIC_SHORT[lead[0]] || (lead[1].label || METRIC_LABEL[lead[0]] || '').toLowerCase())
      : 'independent publishers reporting it';
    const mult = second
      ? `<b>${esc(hedged(second[1]))}</b> ${esc(METRIC_SHORT[second[0]] || (second[1].label || '').toLowerCase())}`
      : '<b>&mdash;</b>';
    const sr = `${name}. ${TYPE_LABEL}, ${status.label.toLowerCase()}. `
      + (lead ? `${hedged(lead[1])} ${(lead[1].label || '').toLowerCase()}, ${(CLAIM_STATUS_LABEL[lead[1].status] || '').toLowerCase()}.`
        : `No count reported yet; ${ev.corroboration.independent_publishers} publishers carrying it.`);

    /* ★ SHOWING IS DONE OUTSIDE THE MATCHED-EXACTLY-ONCE TABLE, BECAUSE IT IS
       THE ONE EDIT THAT IS NOT A VALUE REPLACEMENT. Every other row below
       swaps text for text and is therefore idempotent by construction; this
       one removes an attribute, so on the second run there is nothing to
       remove and the table's own gate — matched 0 times, the markup moved —
       fired on a file that was already exactly right. */
    const EDITS = [
      [/(id="h-situation"[^>]*?data-tab=")[^"]*(")/, `$1${esc(name.split(':')[0].trim())}$2`, 'the tab word'],
      [/(id="h-situation"[^>]*?aria-label=")[^"]*(")/, `$1${esc(name)} — ${esc(TYPE_LABEL.toLowerCase())}$2`, 'the panel label'],
      [/(<span class="readout" aria-hidden="true">)[^<]*(<\/span>)/, `$1${readout}$2`, 'the numeral'],
      [/(<span class="sr">)[^<]*(<\/span>)/, `$1${esc(sr)}$2`, 'the screen-reader sentence'],
      /* ★ BOTH `s-hero-id` ELEMENTS, and the reason is responsive.
         h-air carries the identity twice — once beside the numeral
         (`.s-hero-num-side`) and once above the verdict (`.s-hero-acct`) —
         because which of the two is visible depends on the width. Replacing
         only the first left the visible one reading the placeholder "Active
         situation" at 1440, directly above the verdict, where a reader is
         looking for the subject. */
      [/(<p class="lbl s-hero-id">)[^<]*(<\/p>)([\s\S]*?<span class="unit">)[^<]*(<\/span>)/,
        `$1${esc(subject)}$2$3${esc(lead?.[1].hedge ? `${lead[1].hedge} this many ${unit}` : unit)}$4`, 'the identity beside the numeral, and the unit'],
      [/(<div class="s-hero-acct">\s*<p class="lbl s-hero-id">)[^<]*(<\/p>)/,
        `$1${esc(subject)}$2`, 'the identity above the verdict'],
      [/(<p class="mult">)[\s\S]*?(<\/p>)/, `$1${mult}$2`, 'the second figure'],
      /* THE VERDICT IS THE CONTENT TYPE, NOT THE STATUS WORD. It is the one
         large coloured line on the slide, and "ACTIVE" on its own is an
         adjective with no noun — the reader needs to know they are looking at a
         situation. The status word keeps the chip at the foot of the plate,
         where the other four slides put their season tag. */
      [/(<p class="verdict bad">)[^<]*(<\/p>)/, `$1${esc(TYPE_LABEL)}$2`, 'the verdict line'],
      [/(<p class="s-hero-why">)[\s\S]*?(<\/p>)/, `$1${esc(status.line)}$2`, 'the explanatory line'],
      [/(<span class="limit">)[\s\S]*?(<\/span>)/,
        `$1${lead && lead[1].spread?.max > lead[1].spread?.min
          ? `Outlets report ${n0(lead[1].spread.min)}&ndash;${n0(lead[1].spread.max)}. <b>Not settled.</b>`
          : ''}$2`, 'the limit line'],
      /* THE SOURCE LINE, CUT BACK TO THE EVENT — 10 September 2026 copy pass.
         It used to run "<place> · <hazard>. N independent publishers. Feeds
         re-read every hour." The cadence clause was the pipeline describing
         itself on the homepage, and the publisher count is corroboration
         bookkeeping: the event's own page carries it in full, with each
         publisher named, which is where a reader who wants to weigh it goes. */
      [/(<p class="cap s-hero-src">)[\s\S]*?(<\/p>)/,
        `$1${esc(ev.location.text)} &middot; ${esc(HAZ_WORD[ev.hazard] || ev.hazard)}.$2`,
        'the source line'],
      [/(<span class="tag tag-season">)[^<]*(<\/span>)/, `$1${esc(status.label)}$2`, 'the status tag'],
      [/(<p class="s-hero-act"><a class="act" href=")[^"]*(")/, `$1${href}$2`, 'the link to the full situation'],
    ];

    let block = src.slice(range[0], range[1]);
    if (/\shidden\b/.test(block)) {
      block = block.replace(/(<div class="sit s-hero-sit" id="h-situation"[^>]*?)\s+hidden>/, '$1>');
      ok(`${SIT_ID.padEnd(10)} the slide is shown`);
    } else {
      ok(`${SIT_ID.padEnd(10)} the slide is already shown`);
    }
    for (const [re, to, label] of EDITS) {
      const hits = block.match(new RegExp(re.source, 'g'));
      if (!hits || hits.length !== 1) {
        fail(`${SIT_ID}: ${label} matched ${hits ? hits.length : 0} times, expected exactly 1 — the markup moved`);
        continue;
      }
      block = block.replace(re, to);
      ok(`${SIT_ID.padEnd(10)} ${label}`);
    }

    /* THE PICTURE. Event-specific or absent — never a stand-in. */
    if (img) {
      /* ★ THE BOX IS RESERVED FROM THE IMAGERY RECORD, HERE, and NOT left to
         the pass at the foot of this file. That pass is idempotent by bailing
         out on any tag that already has a `width`, which is right for the four
         hand-placed photographs and wrong for this one: the frame's aspect
         ratio is derived per hazard and per place, so a new event's image is a
         different shape, and the stale attributes would have shipped a
         reserved box the picture does not fit. */
      /* Un-hide first: a previous run may have hidden it when nothing was
         available, and this is the moment that becomes wrong. */
      block = block.replace(/(<figure class="s-hero-shot")\s+hidden/, '$1');
      const dim = ` width="${img.width}" height="${img.height}"`;
      block = block.replace(/<img\b[^>]*class="[^"]*\bs-hero-eo\b[^>]*>/, (tag) => tag
        .replace(/\s+width="[^"]*"/g, '').replace(/\s+height="[^"]*"/g, '')
        .replace(/(\ssrc=")[^"]*(")/, `$1${img.src}$2`)
        .replace(/(\salt=")[^"]*(")/, `$1${esc(`${img.layerName} satellite view of the region, ${img.date} — ${img.satellite}, ${img.sensor}`)}$2`)
        .replace(/^<img/, `<img${dim}`));
      ok(`${SIT_ID.padEnd(10)} the satellite frame, ${img.layerName} ${img.date} (${img.width}x${img.height})`);
    } else {
      /* ★ HIDDEN, NOT REMOVED, AND REMOVING IT WAS A ONE-WAY DOOR THAT ALSO
         BROKE THE BUILD. This deleted the <figure> outright, which is wrong
         twice over: it is written on one line, so the deletion moved the file's
         line count and the guard below correctly refused to write at all — an
         active situation with no usable satellite frame would have failed every
         hero build until somebody restored the element by hand. And even had it
         written, the element would be gone from the SOURCE, so the next event
         that DID have imagery would have nothing to fill and the picture would
         never come back, silently.

         An attribute is reversible and costs no lines. `hidden` on the figure
         collapses it, the panel sits on the band ground, and the frame returns
         the moment an overpass gives one. */
      block = block.replace(/<figure class="s-hero-shot"(?![^>]*\shidden)/, '<figure class="s-hero-shot" hidden');
      ok(`${SIT_ID.padEnd(10)} no usable satellite frame — the <figure> is hidden, not removed`);
    }

    src = src.slice(0, range[0]) + block + src.slice(range[1]);
    changed++;

    /* ── POSITION ─────────────────────────────────────────────────────────
       PRIMARY leaves the block where it is written, which is first in the
       track. ROTATION moves it to sit after the Air slide. */
    /* ── POSITION ─────────────────────────────────────────────────────────
       ★ THE MOVE HAS TO WORK IN BOTH DIRECTIONS, AND AT FIRST IT DID NOT.
       PRIMARY originally did nothing, on the reasoning that the block is
       "written first in the track". True on a clean file and false for ever
       after: once a STABILISING run had moved it behind Air, promoting it back
       to ACTIVE left it second, so the promotion silently did not promote.
       Tested by cycling active -> stabilising -> active and reading the
       artefact. So both cases move it, explicitly, to a named place.

       ★ THE MOVE IS NEWLINE-NEUTRAL, and the line-count guard caught it doing
       otherwise. The first version re-inserted the block with a `'\n' +` in
       front, which leaves the original break behind and adds a new one:
       5286 -> 5287, and shell() pins this file's stylesheet by absolute line
       number, so the build refused to write. Correct behaviour by the guard,
       and the reason the guard exists. The block is therefore cut FROM ITS OWN
       LINE BREAK — leading newline and indentation included — and re-inserted
       whole. Its documentation comment travels with it, because a comment
       explaining a slide's place in the deck that stays behind while the slide
       moves is worse than no comment. */
    const moveSlide = (html, toFront) => {
      const r2 = panelRange(html, SIT_ID);
      if (!r2) return html;
      let from = html.lastIndexOf('\n', r2[0]);
      const cEnd = html.lastIndexOf('-->', r2[0]);
      if (cEnd > 0 && !html.slice(cEnd + 3, r2[0]).trim()) {
        const cStart = html.lastIndexOf('<!--', cEnd);
        if (cStart > 0) from = html.lastIndexOf('\n', cStart);
      }
      const to = r2[1] + '</div>'.length;
      const blk = html.slice(from, to);
      const rest = html.slice(0, from) + html.slice(to);

      if (toFront) {
        /* Immediately after the track opens, which is the first slide slot. */
        const m = /<div class="rig-track"[^>]*>/.exec(rest);
        if (!m) { fail('the .rig-track element is not in home.html'); return html; }
        const at = m.index + m[0].length;
        return rest.slice(0, at) + blk + rest.slice(at);
      }
      const air = panelRange(rest, 'h-air');
      if (!air) { fail('h-air is not in home.html, so the slide cannot be placed after it'); return html; }
      const at = air[1] + '</div>'.length;
      return rest.slice(0, at) + blk + rest.slice(at);
    };

    src = moveSlide(src, slot === 'primary');
    ok(`${SIT_ID.padEnd(10)} ${status.label.toUpperCase()} — `
      + (slot === 'primary' ? 'first in the deck, ahead of Air' : 'after Air, still in the deck'));

    const toSat = slot === 'primary' && Boolean(img);
    src = setLcp(src, toSat);
    ok(`${SIT_ID.padEnd(10)} the LCP hint is on ${toSat ? 'the satellite frame' : 'Air'}`);
  }
}

{
  /* ★ THE SAME LIFECYCLE AS THE SLIDE, AND NOT `currentEvent()`.
     currentEvent() answers "is an event inside its evidence window", which
     knows nothing about `situation_status` — so demoting an event hid the
     slide and left this cell still naming it and still linking to it. Tested
     by demotion and read off the artefact. One decision, one caller. */
  const ev = HOMEPAGE.event;
  const HAZ = {
    glof: 'Glacial flood', cloudburst: 'Cloudburst', flood: 'Flood',
    landslide: 'Landslide', cyclone: 'Cyclone', extreme_rain: 'Extreme rain',
  };
  const name = ev ? (HAZ[ev.hazard] || 'Climate event') : 'Climate Event';
  const value = ev ? ev.location.text.split(',')[0].trim() : `${climateDays} days`;
  const aria = ev
    ? `Climate event, ${(HAZ[ev.hazard] || 'event').toLowerCase()} at ${ev.location.text}, `
      + `${ev.tier === 1 ? 'in India' : 'in the region upstream of India'}, being tracked`
    : `Climate event, ${climateDays} days over India's heavy-rain threshold in one city in ${climateYear}`;

  const CLIMATE = [
    /* ★ THE HREF IS THE EVENT'S OWN PAGE WHEN THERE IS ONE, AND THAT WAS THE
       DEFECT. This cell said "Glacial flood / Nepal" and linked to
       `/now/climate-event` — the standing rainfall archive. A reader told on the
       front page that a disaster was happening, who clicked, arrived at a page
       about how many days over 64.5mm one city had in 2025. */
    [/(id="tk-climate" href=")[^"]*(" aria-label=")[^"]*(")/,
      `$1${ev ? situationHref(ev) : '/now/climate-event'}$2${aria}$3`,
      'ticker: the href and the aria-label'],
    [/(<span class="lbl s-ticker-name" id="tk-climate-n">)[^<]*(<\/span>)/,
      `$1${name}$2`, 'ticker: the cell name'],
    [/(<span class="s-ticker-v)(?: is-over)?(" id="tk-climate-v"><b>)[^<]*(<\/b>)/,
      `$1 is-over$2${value}$3`, 'ticker: the figure'],
  ];
  for (const [re, to, label] of CLIMATE) {
    const hits = src.match(new RegExp(re.source, 'g'));
    if (!hits || hits.length !== 1) {
      fail(`${label} matched ${hits ? hits.length : 0} times, expected exactly 1 — the markup moved`);
      continue;
    }
    src = src.replace(re, to);
    ok(`${'tk-climate'.padEnd(10)} ${label}`);
  }
}

/* ── THE TICKER HEAD CARRIES NO CLOCK, AND THIS IS WHAT KEEPS IT THAT WAY
   (AD-27.6-C) ─────────────────────────────────────────────────────────
   THE DEFECT THIS CLOSES. The head shipped `data-at="07:00"` on
   `.s-ticker-stamp` and rendered "Saturday, 22 August 2026, 07:00 IST" over
   an air cell reading 307 — the 03:00 IST, 23 August observation. A day and
   four hours behind its own contents, because the hour was hard-coded and
   at() puts a clock time that has not arrived yet on yesterday. That was
   sound when the strip was rebuilt once a day at a fixed hour. AD-27.6-A
   rebuilds air HOURLY, so a fixed clock cannot follow the reading.

   WHY A GATE RATHER THAN AN INJECTION. Writing the freshest hour in here on
   every build would keep the stamp in step with the air cell, and it is what
   the obvious fix looks like — but it would keep asserting one read time over
   six cadences (hourly, monthly grab, seasonal, 2001-2025 cumulative,
   completed year, and a record that is not a reading at all). AD-05 R4 took
   the LIVE dot off this same line for exactly that reason. So the clock is
   GONE, and the only thing left to enforce is that it stays gone: an absent
   stamp cannot drift from the air cell, and a stamp that cannot be added back
   without failing the build cannot quietly return in six months.

   IT READS THE HEAD, NOT THE WHOLE FILE. The hero's two dated readings use
   data-at legitimately and are outside this block. */
{
  const open = src.indexOf('<div class="s-ticker-head">');
  /* COMMENTS STRIPPED FIRST, and that is not a loophole — it is the only way
     the removal can be documented where it happened. The note beside this head
     quotes the deleted `data-at="07:00"`, the stamp's class and the wrong date
     it rendered, because that is the evidence for why it is gone. A gate that
     fired on its own explanation would be paid off by deleting the
     explanation, which is the opposite of what it is for. Markup is what
     reaches the reader, so markup is what is tested. */
  const head = open < 0 ? ''
    : src.slice(open, src.indexOf('<div class="s-ticker-frame">')).replace(/<!--[\s\S]*?-->/g, '');
  if (!head) {
    fail('ticker head: <div class="s-ticker-head"> is not in home.html — the gate cannot run');
  } else {
    const MONTHS = /\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\b/;
    const banned = [
      [/data-at\s*=/, 'a data-at attribute'],
      [/s-ticker-stamp/, 'the .s-ticker-stamp element'],
      [/s-ticker-date/, 'the .s-ticker-date element'],
      [/\b(?:[01]?\d|2[0-3]):[0-5]\d\b/, 'a clock time'],
      [MONTHS, 'a month name'],
    ].filter(([re]) => re.test(head));
    if (banned.length) {
      fail('ticker head: it carries ' + banned.map(([, what]) => what).join(' and ')
        + '. AD-27.6-C: no page-level read time may appear over this strip — it mixes six '
        + 'cadences and no single hour is true of them. Each cell links to the page that '
        + 'dates its own reading. If a date genuinely belongs here, overturn AD-27.6-C first.');
    } else {
      ok('ticker head no clock, no date, no data-at (AD-27.6-C)');
    }
  }

  /* THE CLAIM THIS CHECKED IS GONE; THE STRUCTURAL FACT IT RELIED ON IS NOT.
     The head used to carry "Each reading is dated on its own page" and a count
     line reading "Five in window · one record", and this block existed because
     the first was a checkable claim. The 10 September 2026 copy pass struck
     both: a routing fact is not a statement about the work, and "in window" is
     this build's own state vocabulary, not English.

     THE ASSERTION STAYS, INVERTED FROM A CLAIM-CHECK TO A SHAPE-CHECK. Five of
     the six cells must still link to a situation page — that is what makes the
     strip a set of readings rather than a set of pictures, and AD-27.6-C's
     whole argument for carrying no page-level clock is that each cell's own
     page dates itself. If that stops being true the strip is wrong whether or
     not a sentence above it says so. */
  const cells = [...src.matchAll(/<a class="s-ticker-cell[^"]*"[^>]*?href="([^"]+)"/g)].map((m) => m[1]);
  const readings = cells.filter((h) => h.startsWith('/now/'));
  if (readings.length < 5) {
    fail(`ticker cells: only ${readings.length} of the ${cells.length} link to a situation page `
      + 'that dates its own reading. AD-27.6-C lets this strip carry no clock of its own '
      + 'precisely because each cell has one; below five that stops being true.');
  } else {
    ok(`ticker cells  ${readings.length} reading cells link to a dated page, ${cells.length - readings.length} record cell`);
  }
}

/* ── THE ORGANIZATION JSON-LD (AD-27.50) ────────────────────────────────
   THE SAME TECHNIQUE AS THE READINGS ABOVE, for the same reason: one line
   substituted between two sentinels, so the line count cannot move and the
   structured data cannot drift from the dataset. lib/org.ts's emitter sits on
   app/page.tsx, which is rewritten to home.html before React runs — so until
   now the site shipped no structured data at all.
   MINIFIED TO ONE LINE, and the substitution is asserted to match exactly once.
   A hand edit that reformats the block across two lines fails this build rather
   than being silently skipped. */
{
  const ORG = J('org-jsonld.json');
  const jsonld = ORG.jsonld;
  if (!jsonld || jsonld['@type'] !== 'NGO') {
    fail('data/org-jsonld.json has no jsonld object of @type NGO');
  }
  /* TWO STRUCK FACTS, ASSERTED ABSENT. Both have been re-imported into this
     repository once already by a session acting in good faith, which is why
     they are checked rather than trusted. G-4 struck the phone number from the
     site; the owner replaced info@swechha.in with the general address site-wide
     on 22 August. Structured data is on the site. */
  const flat = JSON.stringify(jsonld);
  if (/telephone/i.test(flat)) fail('org-jsonld.json carries a telephone — G-4 struck the number from the site');
  if (flat.includes('info@swechha.in')) {
    fail('org-jsonld.json carries info@swechha.in, which the owner replaced site-wide on 22 August');
  }
  const line = `<script type="application/ld+json">${JSON.stringify(jsonld)}</script>`;
  const re = /(AD-27\.50 ORGANIZATION JSON-LD — START[\s\S]*?-->\n)<script type="application\/ld\+json">[\s\S]*?<\/script>/;
  const hits = src.match(new RegExp(re.source, 'g'));
  if (!hits || hits.length !== 1) {
    fail(`the Organization JSON-LD sentinel block matched ${hits ? hits.length : 0} times in home.html, `
      + 'expected exactly 1 — the sentinels moved or the script tag is no longer one line');
  } else {
    const before = src;
    src = src.replace(re, `$1${line}`);
    ok(`org JSON-LD    ${JSON.stringify(jsonld).length} chars${src === before ? '  (already in step)' : '  (updated)'}`);
  }

  /* THE SITELINKS SEARCHBOX (TASK 6). /search is a real, server-rendered
     index that reads its own `q` parameter with JavaScript off
     (scripts/build-search-page.mjs:238), so this urlTemplate is a claim the
     site can actually honour rather than a feature that does not exist.
     SAME TECHNIQUE AS THE ORGANIZATION BLOCK ABOVE — one minified line
     between sentinels — and only `name` is read off the dataset; `url` and
     the SearchAction's urlTemplate are built through S.abs() here, never
     pasted as a literal, for the reason recorded at org-jsonld.json's
     `_website` key (a literal origin has corrupted this site's sitemap and
     robots.txt before). */
  const WEBSITE = ORG.website;
  if (!WEBSITE || WEBSITE['@type'] !== 'WebSite') {
    fail('data/org-jsonld.json has no website object of @type WebSite');
  } else {
    const websiteJsonLd = {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: WEBSITE.name,
      url: S.abs('/'),
      potentialAction: {
        '@type': 'SearchAction',
        target: { '@type': 'EntryPoint', urlTemplate: `${S.abs('/search')}?q={search_term_string}` },
        'query-input': 'required name=search_term_string',
      },
    };
    const wLine = `<script type="application/ld+json">${JSON.stringify(websiteJsonLd)}</script>`;
    const wRe = /(WEBSITE JSON-LD — START[\s\S]*?-->\n)<script type="application\/ld\+json">[\s\S]*?<\/script>/;
    const wHits = src.match(new RegExp(wRe.source, 'g'));
    if (!wHits || wHits.length !== 1) {
      fail(`the WebSite JSON-LD sentinel block matched ${wHits ? wHits.length : 0} times in home.html, `
        + 'expected exactly 1 — the sentinels moved or the script tag is no longer one line');
    } else {
      const before = src;
      src = src.replace(wRe, `$1${wLine}`);
      ok(`website JSON-LD ${JSON.stringify(websiteJsonLd).length} chars${src === before ? '  (already in step)' : '  (updated)'}`);
    }
  }
}

/* ── THE SHARE CARD'S ABSOLUTE URLS, DERIVED NOT LITERAL ──────────────────
   Task 4 fix round 1, finding 1: og:url, og:image and twitter:image were
   typed as literal `https://swechha.in/...` strings on this page — the exact
   hazard the comment above `S.abs()` in situation-shell.mjs warns against,
   and the one lib/org.ts:22-47 records as a real production incident (a
   mistyped/hardcoded origin silently corrupted the sitemap and robots.txt).
   Under a SITE_ORIGIN-driven regeneration this page would keep describing
   the production host while all 34 other pages correctly moved.
   THIS PAGE CANNOT CALL `S.abs()` ITSELF — it is static HTML, not a
   generator — so the value is computed here, at build time, and substituted
   in, THE SAME ONE-LINE TECHNIQUE AS THE READINGS AND THE ORGANIZATION
   JSON-LD ABOVE: matched exactly once, so a hand edit that moves the markup
   fails the build rather than being silently skipped.
   THE RENDERED VALUE DOES NOT CHANGE: with SITE_ORIGIN unset this still
   writes https://swechha.in, because that is `S.abs()`'s own default. What
   changed is how the value is produced, not what it is. */
{
  const SHARE_URLS = [
    [/(<meta property="og:url" content=")[^"]*(")/, S.abs('/'), 'og:url'],
    [/(<meta property="og:image" content=")[^"]*(")/, S.abs('/images/og/og-default.png'), 'og:image'],
    [/(<meta name="twitter:image" content=")[^"]*(")/, S.abs('/images/og/og-default.png'), 'twitter:image'],
  ];
  for (const [re, value, label] of SHARE_URLS) {
    const hits = src.match(new RegExp(re.source, 'g'));
    if (!hits || hits.length !== 1) {
      fail(`${label} matched ${hits ? hits.length : 0} times in home.html, expected exactly 1 — the markup moved`);
      continue;
    }
    const before = src;
    src = src.replace(re, `$1${value}$2`);
    ok(`share url    ${label} -> ${value}${src === before ? '  (already in step)' : '  (updated)'}`);
  }
}

/* ── THE CROSS-CHECK ────────────────────────────────────────────────────── */
console.log('\nCROSS-CHECK AGAINST THE SITUATION PAGES');
for (const slide of SLIDES) {
  if (!slide.crossCheck) {
    console.log(`  n/a  ${slide.id.padEnd(10)} no single comparable figure on its situation page`);
    continue;
  }
  const other = readFileSync(join(S.V3, slide.crossCheck.file), 'utf8');
  const m = other.match(slide.crossCheck.re);
  if (!m) { fail(`${slide.id}: could not read the comparable figure from ${slide.crossCheck.file}`); continue; }
  const theirs = Number(String(m[1]).replace(/,/g, ''));
  if (theirs !== slide.figure) {
    /* NAME WHICH ONE IS STALE, AND NAME THE FIX. This check has one predictable
       failure mode and it is not drift: it is BUILD ORDER. The hero reads the
       dataset directly and the situation page is a file on disk, so whenever
       air-delhi.json refreshes, running build:hero before build:situation-air
       compares a new figure against a page that has not been rebuilt yet and
       stops the run. The daily data-refresh workflow did exactly that — hero
       first, situations second — and went red on most days it had anything to
       report, which is how a real gate becomes a notification people mute.
       So the message says which page to rebuild rather than leaving the reader
       to work out which of two numbers is the new one. */
    fail(`${slide.id}: hero says ${slide.figure}, ${slide.crossCheck.label} says ${theirs} — one of them is stale. `
      + `If ${slide.figure} is the figure in the dataset, ${slide.crossCheck.label} has not been rebuilt yet: `
      + `run its generator first, then this one. Air's is \`npm run build:situation-air\`.`);
  } else {
    ok(`${slide.id.padEnd(10)} agrees with ${slide.crossCheck.label} at ${theirs}`);
  }
}

/* ── WHAT THIS BUILD DELIBERATELY DID NOT DO ────────────────────────────── */
if (rainNormal === null) {
  console.log('\nNAMED HOLE, reported every run until it is settled:');
  console.log('  The monsoon slide states its seasonal normal twice and differently — '
    + (RAIN.normal_candidates || []).map((c) => `${c.value}mm (${c.stated_in})`).join(' vs ') + '.');
  console.log('  data/rainfall-delhi.json carries normal_mm: null, so no normal is injected. '
    + 'IMD is not wired (a prior decision), so this needs the owner\'s figures.');
}

/* ── THE UNSOURCED "THREE KILOMETRES" CLAUSE IS DELETED (AD-28) ──────────
   The air slide used to end "Schools in this ward are three kilometres from
   the monitor that recorded it." This script reported it as a named hole on
   every run because it has no entry in SOURCE-FACTS against any station, and
   it got worse rather than better: a city's AQI is its WORST station, so the
   governing monitor moves with the reading — Anand Vihar to Jahangirpuri
   inside one hour on 23 August — and one distance cannot be right for both.
   It is gone from home.html rather than reported forever. The slide works
   without it: the multiple of the limit is the fact, and the clause was
   decoration on top of a number that did not need it. The check below refuses
   to let it back in.
   The reporting habit is not the fix. A build that prints "this sentence is
   unverifiable" every run for a fortnight and ships it anyway has found a
   defect and chosen not to act on it. */
{
  const UNSOURCED = /three kilometres from the monitor|kilometres from the monitor that recorded/i;
  if (UNSOURCED.test(src)) {
    console.error('\nREFUSING TO WRITE: the unsourced "three kilometres from the monitor" clause '
      + 'is back in home.html. It has no entry in SOURCE-FACTS against any station, and the '
      + 'governing monitor changes hour to hour, so no single distance can be correct. '
      + 'If a real distance is ever sourced, it has to name its station.');
    bad++;
  }
}

if (bad) {
  console.error(`\nREFUSING TO WRITE: ${bad} check(s) failed. The hero is unchanged.`);
  process.exit(1);
}

/* ── TASK 10 — RESERVE THE BOX ON EVERY <img>, INCLUDING THE FROZEN PAGE.
   home.html is hand-authored, not templated, so there is no shared emitter to
   change here the way there is for every other page — this is the same
   surgery, done directly on the one file every shell extracts from. Never a
   typed number: `S.imgDim` reads each file's own header (image-size.mjs) and
   omits the attributes rather than guess where it cannot. No newline is
   introduced by any of this — shell() pins this file by line range, and the
   line-count guard just below would catch a violation. */
let heroLcpSet = false;
src = src.replace(/<img\b[^>]*>/g, (tag) => {
  if (/\bwidth=/.test(tag)) return tag; // idempotent on a rerun
  const m = tag.match(/\bsrc="([^"]+)"/);
  if (!m) return tag;
  const dim = S.imgDim(m[1]);
  if (!dim) return tag;
  /* Inserted right after the tag name, on the SAME line `<img` opens on —
     several of this page's tags wrap their `alt=` onto a second line, and an
     attribute added just before the closing `>` would land there instead,
     making an attribute-only change read as a copy edit in the diff. */
  let prefix = dim;
  /* The first hero slide (h-air, india-gate-hero.jpg) is the only <img> on
     this page rendered above the fold before any script runs — the LCP
     candidate. Every other image on the page already carries loading="lazy"
     or is off-screen until the carousel advances. */
  if (!heroLcpSet && /src="\/images\/photos\/india-gate-hero\.jpg"/.test(tag)) {
    heroLcpSet = true;
    prefix = ` fetchpriority="high"${dim}`;
  }
  return tag.replace(/^<img/, `<img${prefix}`);
});

const linesAfter = src.split('\n').length;
if (linesAfter !== linesBefore) {
  console.error(`\nREFUSING TO WRITE: the line count moved ${linesBefore} -> ${linesAfter}. `
    + 'shell() pins this stylesheet by line range and every generator would break.');
  process.exit(1);
}

/* ── THE SHIPPED PAGE, STRIPPED (AD-28 §7) ──────────────────────────────
   Written on EVERY run, not only when a slide changed: the source can be
   hand-edited without this script touching a reading, and if the artefact were
   only rewritten on a change the two would drift silently — which is precisely
   the failure mode the hero cross-check above exists to stop.

   THE TAG COUNTS ARE CHECKED BECAUSE `shipDocument()` FINDS `<style>` AND
   `<script>` BODIES BY REGEX. A literal `</script>` inside a JS string would
   end a match early and the page would ship truncated. Counting the tags on
   both sides is the cheap total check for that, and it fails the build rather
   than writing the result. */
const countTags = (h) => ['<style', '</style>', '<script', '</script>', '<body', '</html>']
  .map((t) => (h.match(new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi')) || []).length)
  .join('/');
const ship = S.shipDocument(src);
if (countTags(ship) !== countTags(src)) {
  console.error(`\nREFUSING TO WRITE: the strip changed the document's tag counts `
    + `(${countTags(src)} -> ${countTags(ship)}). shipDocument() finds <style> and <script> `
    + 'bodies by regex, so a literal </script> inside a JS string ends a match early and '
    + 'truncates the page. Find it and move it out of the string.');
  process.exit(1);
}
for (const [re, what] of [
  [/SOURCE-FACTS/, 'a SOURCE-FACTS citation'],
  [/§/, 'a section-mark citation'],
  [/\bAD-2\d/, 'an AD-2x ruling reference'],
  [/\bD-0\d/, 'a D-0x ruling reference'],
  [/\bW-1\d/, 'a W-1x ruling reference'],
]) {
  const m = re.exec(ship);
  if (m) {
    console.error(`\nREFUSING TO WRITE: ${what} (${JSON.stringify(m[0])}) survived the strip and `
      + `would reach the reader (AD-28 §7). Context: `
      + JSON.stringify(ship.slice(Math.max(0, m.index - 80), m.index + 80).replace(/\s+/g, ' ')));
    process.exit(1);
  }
}

/* THE ANALYTICS TAG GOES INTO THE SHIPPED ARTEFACT ONLY, AND ONLY HERE.
   It has to be added AFTER the tag-count guard above: that guard compares
   `<script>` counts between the source and the ship and refuses to write when
   they differ, so injecting any earlier would abort the build with a message
   about a truncating `</script>` that has nothing to do with the real cause.

   The source `design/home.html` deliberately does NOT carry the tag. It is the
   hand-edited file, and a tag added there would be re-injected on every run and
   accumulate. This page is the one file whose head no shared shell writes —
   `situation-shell.mjs`'s TRACKER reaches the other 37 pages through
   `assemble()`, and this is the fifth insertion point that fact implies. */
/* ANCHORED ON `<body>`, NOT `</head>`, because this document HAS no `</head>`
   — the closing tag is optional in HTML5 and the page never writes one, so the
   obvious anchor silently matches nothing. Matched at the start of a line so
   the several `<body>` mentions inside the page's own JS comments cannot be
   hit; `String.replace` with a string pattern takes the first match, and the
   real tag is the first line-initial one. */
/* HASH_STRIP RIDES THE SAME INSERTION for the same reason: it is a
   `<script>`, so it has to land after the tag-count guard too, and this
   page's head is the one no shared shell writes. */
const shipped = ship.replace('\n<body>', `\n${S.TRACKER}\n${S.HASH_STRIP}\n<body>`);
if (shipped === ship) {
  console.error('\nREFUSING TO WRITE: no line-initial <body> found in the shipped homepage, '
    + 'so neither the analytics tag nor the fragment stripper could be inserted. The '
    + 'page would ship uncounted while every other page reported, and verify:seo '
    + 'would fail on / twice over. '
    + 'Check what shipDocument() did to the document head.');
  process.exit(1);
}

/* ── THE MONTHLY DIGEST, ON THE ARTEFACT ONLY ─────────────────────────────
   The homepage was the largest page on this site with NO way to come back.
   Measured 15 September 2026: the digest box was on 15 of 148 pages and `/`
   was not one of them — the one page every reader passes through asked for
   nothing.

   ★ IT IS INJECTED, NOT WRITTEN INTO design/home.html, AND THAT IS THE WHOLE
     REASON THIS LIVES HERE. Seven CSS ranges in situation-shell.mjs and
     work-shell.mjs pin the source by ABSOLUTE LINE NUMBER, the last of them
     ending at 3033. Hand-writing a band into the source moves lines and the
     markers those ranges assert stop matching — a real failure, caught loudly,
     but paid on every future edit too. Injecting into the artefact costs the
     source nothing and keeps ONE definition of the band: `newsletter()` in the
     shell, the same string the other nineteen pages carry.

   ★ AFTER THE TAG-COUNT GUARD, for the identical reason TRACKER and HASH_STRIP
     are: this adds a `<script>`, and the guard refuses a write when the ship's
     tag counts differ from the source's. Injecting earlier would abort the
     build with a message about a truncating `</script>` that had nothing to do
     with the cause.

   ★ ITS OWN BAND, NOT INSIDE `give`. `.dg` carries a dark rule set and a
     `.paper` variant and nothing else; `#give` paints `var(--mustard)`, on
     which neither is legible. So the digest takes a band of its own with the
     page's default ground — mustard, then #0D0D0B, then the footer's #151512.
     No two adjacent grounds share a hex, which is the rule groundChain()
     enforces for every page that has a generator to enforce it in.

   ★ AND THE COMPONENT'S OWN TOP RULE IS DROPPED HERE, scoped to `#digest`, so
     it cannot reach the other nineteen. On those pages `.dg` follows content
     inside a band and its hairline separates the two. Here it IS the band, and
     a hairline immediately under a mustard edge is a seam, not a separator. */
const digest = (() => {
  const band = `
<section class="t3" id="digest">
  <div class="wrap">
${S.newsletter('home')}
  </div>
</section>
`;
  const css = `
/* THE DIGEST BAND. It is the band here, so it does not rule itself off. */
#digest .dg{margin-top:0;border-top:0;padding-top:0}
`;
  return { band, css, js: `\n<script>${S.NEWSLETTER_JS}</script>` };
})();

const withDigest = (() => {
  let h = shipped;
  const steps = [
    ['the band', () => {
      const i = h.lastIndexOf('\n</main>');
      if (i < 0) return false;
      h = h.slice(0, i) + `\n${digest.band}` + h.slice(i);
      return true;
    }],
    ['its CSS', () => {
      const i = h.lastIndexOf('</style>');
      if (i < 0) return false;
      h = h.slice(0, i) + S.NEWSLETTER_CSS + digest.css + h.slice(i);
      return true;
    }],
    ['its script', () => {
      const i = h.lastIndexOf('\n</body>') >= 0 ? h.lastIndexOf('\n</body>') : h.lastIndexOf('</html>');
      if (i < 0) return false;
      h = h.slice(0, i) + digest.js + h.slice(i);
      return true;
    }],
  ];
  for (const [what, run] of steps) {
    if (!run()) {
      console.error(`\nREFUSING TO WRITE: could not inject ${what} of the monthly digest into the `
        + 'shipped homepage — its anchor is gone. The homepage would ship as the only page on '
        + 'this site with no way for a reader to come back, and silently. '
        + 'Check what shipDocument() did to the document.');
      process.exit(1);
    }
  }
  return h;
})();

/* One field, one endpoint, one handler — the same three the other nineteen
   pages carry. A second of any of them means the band went in twice. */
for (const [re, what, want] of [
  [/id="dg-form"/g, 'the digest form', 1],
  [/id="dg-mail"/g, 'its email field', 1],
  [/\/api\/newsletter\/subscribe/g, 'its endpoint', 1],
]) {
  const n = (withDigest.match(re) || []).length;
  if (n !== want) {
    console.error(`\nREFUSING TO WRITE: the shipped homepage carries ${n} of ${what}, expected ${want}.`);
    process.exit(1);
  }
}
console.log(`digest band: injected into the artefact, ${withDigest.length - shipped.length} bytes, `
  + 'design/home.html untouched');

/* ── THE SHARE CARD, ON THE ARTEFACT ONLY ──────────────────────────────────
   The homepage's hero is the situation deck, and its lead slide is whatever
   active situation is running — so this page's share image has to be derived
   from the finished document, not written down anywhere. `withSocialImage()`
   reads the deck and honours `hidden`, which is load-bearing HERE above all:
   the block a few hundred lines up promotes and demotes the whole
   active-situation slide with that one attribute, and hides the satellite
   `<figure>` on its own when no usable frame exists. A card derived without
   that would advertise a frame no reader is shown.

   ON `shipped`, NOT ON `src`. The SHARE_URLS block above leaves the neutral
   brand card in the hand-maintained source, absolute and derived through
   `S.abs()` like every other URL there; this pass replaces it in the artefact
   with the page's own photograph. That is not two answers — it is the
   fallback and then the page, in that order, which is exactly the rule the
   other 38 pages follow inside their shells. */
const { html: withCard, image: cardImage, fallback: cardIsFallback } =
  withSocialImage(withDigest, { label: 'home.html' });

if (CHECK) {
  console.log(`\n--check: ${changed} slide(s) would change. Nothing written.`);
  console.log(`  the shipped page would be ${ship.length.toLocaleString('en-IN')} bytes, `
    + `down from the source's ${src.length.toLocaleString('en-IN')}.`);
} else {
  stampLastmod('/', withCard);
  writeFileSync(HOME, src);
  writeFileSync(SHIP, withCard);
  console.log(`\n${changed} slide(s) updated, ${linesAfter} lines, line count unchanged. All checks pass.`);
  console.log(`  source  design/home.html            ${src.length.toLocaleString('en-IN')} bytes, comments intact`);
  console.log(`  shipped public/_pages/v3/home.html  ${ship.length.toLocaleString('en-IN')} bytes, AD-28 clean`);
  console.log(`  share card ${cardImage.src}${cardIsFallback ? '  (no photograph on the page)' : ''}`);
}
