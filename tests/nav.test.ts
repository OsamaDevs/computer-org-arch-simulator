import { describe, expect, it } from 'vitest';
import { glossary } from '../src/i18n/dict';
import { TERMS } from '../src/i18n/terms';
import { SYMBOLS } from '../src/pages/Symbols';
import { CHAPTERS, ROUTES, SIMS } from '../src/registry';
import { keyOf, stageOf } from '../src/ui/progress';
const AR = /[\u0600-\u06FF]/;
describe('lesson status', () => {
  const k = keyOf(5, 'machine');
  it('is not started before anything was pressed', () => { expect(stageOf(k, {}, [])).toBe('new'); expect(stageOf(k, { l5io1: 'done' }, ['l5io'])).toBe('new'); });
  it('is started after the student pressed something', () => { expect(stageOf(k, {}, [k])).toBe('started'); expect(stageOf(k, { [k + '1']: 'try' }, [])).toBe('started'); });
  it('is done only when all three questions are solved', () => {
    expect(stageOf(k, { [k + '1']: 'done', [k + '2']: 'done' }, [k])).toBe('started');
    expect(stageOf(k, { [k + '1']: 'done', [k + '2']: 'done', [k + '3']: 'shown' }, [k])).toBe('started');
    expect(stageOf(k, { [k + '1']: 'done', [k + '2']: 'done', [k + '3']: 'done' }, [])).toBe('done');
  });
});
describe('glossary page', () => {
  const all = CHAPTERS.flatMap((ch) => TERMS[ch].map((r) => ({ ch, r })));
  it('has every term with a tooltip, once', () => { const n = all.map(({ r }) => r[0]); expect(new Set(n).size).toBe(n.length); for (const g of Object.keys(glossary)) if (g !== 'multiplexer') expect(n, g).toContain(g); });
  it('explains every term in both languages and links to its lesson', () => { for (const { ch, r } of all) { const [term, slug, en, ar] = r; expect(SIMS[ch].some(([s]) => s === slug), `${term} → /ch${ch}/${slug}`).toBe(true); const d = en ? [en, ar!] : glossary[term]; expect(d, term).toBeTruthy(); expect(d[0].length, term).toBeGreaterThan(8); expect(d[1], term).toMatch(AR); } });
});
describe('symbols card', () => {
  const rows = SYMBOLS.flatMap((g) => g.l);
  it('has every symbol of the brief', () => { for (const s of ['←', ',', ':', 'M[AR]', "'", '∧', '∨', '⊕', "R'T0", "D7'IT3"]) expect(rows.map((r) => r[0])).toContain(s); });
  it('explains each one in both languages, with an example and a lesson', () => { for (const [s, en, ar, ex, se, sa, to] of rows) { expect(en && ex && se, s).toBeTruthy(); expect(ar, s).toMatch(AR); expect(sa === "P = 0." || AR.test(sa), s).toBe(true); expect(ROUTES, s).toContain(to); } });
});
