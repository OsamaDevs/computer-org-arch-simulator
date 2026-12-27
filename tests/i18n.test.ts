import { runs, trimRun } from '../src/i18n';
import { describe, expect, it } from 'vitest';
import { ar, dict, en, glossary } from '../src/i18n/dict';
import { SIMS } from '../src/registry';
const holes = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
it('both dictionaries have the same keys and every value has text', () => { expect(Object.keys(ar)).toEqual(Object.keys(en)); for (const k of Object.keys(en)) { expect(en[k]?.trim(), k).toBeTruthy(); expect(ar[k]?.trim(), k).toBeTruthy(); } });
it('both languages mention the same live values', () => { for (const k of Object.keys(en)) expect([...new Set(holes(ar[k]))], k).toEqual([...new Set(holes(en[k]))]); });
it('every glossary entry has both languages', () => { for (const [k, v] of Object.entries(glossary)) { expect(v[0], k).toBeTruthy(); expect(v[1], k).toMatch(/[\u0600-\u06FF]/); } });
it('every simulator has a title and one sentence', () => { for (const l of Object.values(SIMS)) for (const [, id] of l) for (const s of ['title', 'what']) expect(dict, id).toHaveProperty([`${id}.${s}`]); });
it('no engine file outside the MIPS session imports React', async () => { const f = import.meta.glob('../src/engine/**/*.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>; for (const [k, v] of Object.entries(f)) expect(v, k).not.toMatch(/from 'react/); });
describe('left-to-right runs inside Arabic text', () => {
  const cut = (r: string) => r.slice(...trimRun(r));
  it('keeps balanced brackets and drops a bracket whose partner is in the Arabic text', () => {
    for (const [a, b] of [['(CPU)', '(CPU)'], ['CPU)', 'CPU'], ['(CPU', 'CPU'], ["(A + B)(C + D)'", "(A + B)(C + D)'"], ['= 1', '1'], ['S =', 'S'], ['x = 1', 'x = 1'], ['Q(t+1)', 'Q(t+1)']]) expect(cut(a)).toBe(b);
  });
});
describe('left-to-right runs inside Arabic text', () => {
  const code = (s: string) => runs(s).filter(([, l]) => l).map(([t]) => t);
  it('ends a run at the direction mark, so a sum after a number keeps its order', () => { expect(code('المتمم الثاني للعدد 8: \u200F0111 + 1 = 1000.')).toEqual(['8', '0111 + 1 = 1000']); });
  it('keeps the sign with its number', () => { expect(code('كيف تخزن −14؟')).toEqual(['−14']); expect(code('+14 في 8 بتات هو 00001110.')).toEqual(['+14', '8', '00001110']); });
  it('gives a bracket that closes in the Arabic text to the Arabic sentence', () => { const s = 'هذه هي D = A + B (Subtract، طرح).'; expect(code(s)).toEqual(['D = A + B', 'Subtract']); expect(runs(s).map(([t]) => t).join('')).toBe(s); expect(code('الكلمة M[AR] (3 بتات)')).toEqual(['M[AR]', '3']); });
  it('loses no character', () => { const s = 'عند 10: \u200FY = I2 = 1، لذلك (S1S0) يمر.'; expect(runs(s).map(([t]) => t).join('')).toBe(s); });
});
