/**
 * river-claims.mjs — a sentence about the river ranking must agree with it.
 *
 * ★ WHY. /learn/polluted-river-stretches said "eighth of the 47" in prose and
 * read its figures from data that refreshes by itself. On 22 December 2026 the
 * upstream table grew from 630 rows to 1,553; the page rebuilt, and for ten
 * days it printed the Yamuna's reading beside the Sabarmati's name. Every gate
 * passed, because none of them read the sentence.
 *
 * Returns a list of disagreements, empty when the text and the data agree.
 */
const ORD = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth',
  'eleventh', 'twelfth', 'thirteenth', 'fourteenth', 'fifteenth', 'sixteenth', 'seventeenth', 'eighteenth',
  'nineteenth', 'twentieth'];
const CARD = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven',
  'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };

const ordinal = (w) => (/^\d/.test(w) ? parseInt(w, 10) : ORD.indexOf(w.toLowerCase()) + 1);
function cardinal(w) {
  const s = w.toLowerCase().replace(/,/g, '');
  if (/^\d+$/.test(s)) return Number(s);
  if (['no', 'none', 'not one'].includes(s)) return 0;
  const [t, u] = s.split('-');
  if (t in TENS) return TENS[t] + (u ? CARD.indexOf(u) : 0);
  return CARD.includes(s) ? CARD.indexOf(s) : null;
}

const O = `(?:${ORD.join('|')}|\\d+(?:st|nd|rd|th))`;
const N = `(?:\\d[\\d,]*|(?:${Object.keys(TENS).join('|')})-(?:${CARD.slice(1, 10).join('|')})|${[...CARD.slice(1), ...Object.keys(TENS)].join('|')})`;

export function riverClaimErrors(text, ranking, cpcb) {
  const t = String(text).replace(/<[^>]+>/g, '').replace(/&mdash;/g, '—').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ');
  const errs = [];
  const at = ranking.rivers.findIndex((r) => r.river === 'Yamuna');
  const rank = at < 0 ? null : at + 1;

  for (const m of t.matchAll(new RegExp(`\\b(?:(?:comes?|ranks?|ranked|placed|currently|is|stands)\\s+(?:the\\s+)?(${O})\\b|(${O})\\s+(?:of|among|out of)\\s+(?:the\\s+|India)?)`, 'gi'))) {
    const said = ordinal(m[1] || m[2]);
    if (said !== rank) {
      errs.push(`"${m[0].trim()}" gives the Yamuna a rank of ${said}; the data ${rank === null ? 'does not rank it' : `ranks it ${rank}`}.`);
    }
  }
  /* A count of rivers is a claim about the ranking only when it is big enough
     to be one: "two rivers" is ordinary English. */
  for (const m of t.matchAll(new RegExp(`\\b(${N})\\s+(?:(?:Indian|ranked|other)\\s+)?rivers\\b`, 'gi'))) {
    const said = cardinal(m[1]);
    if (said > 12 && said !== ranking.rivers_ranked) {
      errs.push(`"${m[0]}" — the data ranks ${ranking.rivers_ranked}.`);
    }
  }
  const delhiRows = ranking.the_delhi_hole.yamuna_delhi_rows_in_source;
  for (const m of t.matchAll(new RegExp(`\\b(no|none|${N})\\s+(?:(?:main|intact)\\s+)?Delhi\\s+(?:Yamuna\\s+)?stations?\\b`, 'gi'))) {
    const said = cardinal(m[1]);
    const expected = said === 0 ? delhiRows : cpcb.delhi.stations;
    if (said !== expected) {
      errs.push(said === 0
        ? `"${m[0]}" — the compiled table has ${delhiRows}.`
        : `"${m[0]}" — CPCB's table has ${cpcb.delhi.stations}.`);
    }
  }
  if (/\b(?:lost|missing|without)\b[^.]{0,60}\bDelhi\b|\bcannot see (?:the Yamuna in )?Delhi\b/i.test(t) && delhiRows > 0) {
    errs.push(`The text says the table is missing Delhi; it has ${delhiRows} intact Delhi row(s).`);
  }
  return errs;
}
