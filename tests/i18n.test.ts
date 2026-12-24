import { trimRun } from '../src/i18n';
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
