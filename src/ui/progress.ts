import { useSyncExternalStore } from 'react';
import { CHAPTERS, SIMS, type Ch } from '../registry';
import { listen, load, save } from '../store';

/** `done` means that the three questions of "Check yourself" are solved. Opening a page changes nothing. */
export type Stage = 'new' | 'started' | 'done';
export const keyOf = (ch: number, slug: string) => `l${ch}${slug}`;
/** The three questions of every lesson. */
const PARTS = ['1', '2', '3'];
const json = <T,>(s: string | null, or: T): T => { try { const v = JSON.parse(s ?? '') as T; return v && typeof v === 'object' ? v : or; } catch { return or; } };
/** Pure, so the rule can be tested without a browser. `book` holds the status of every checked answer. */
export function stageOf(key: string, book: Record<string, string>, seen: string[]): Stage {
  const st = PARTS.map((p) => book[key + p]);
  return st.every((s) => s === 'done') ? 'done' : seen.includes(key) || st.some((s) => s && s !== 'new') ? 'started' : 'new';
}
const snap = () => `${load('sheets') ?? ''}\n${load('seen') ?? ''}`;
export function useStages() {
  const s = useSyncExternalStore(listen, snap); const [b, v] = s.split('\n'); const book = json<Record<string, string>>(b, {}), seen = json<string[]>(v, []);
  const of = (ch: number, slug: string) => stageOf(keyOf(ch, slug), book, Array.isArray(seen) ? seen : []);
  const count = (ch: Ch) => SIMS[ch].filter(([x]) => of(ch, x) === 'done').length;
  const all = CHAPTERS.flatMap((c) => SIMS[c].map(([slug, id], i) => ({ ch: c, slug: slug as string, id: id as string, n: i + 1 })));
  return { of, count, total: CHAPTERS.reduce((a, c) => a + count(c), 0), all, next: all.find((l) => of(l.ch, l.slug) !== 'done') ?? all[0] };
}
/** The student pressed or typed something inside the lesson. */
export function begin(ch: number, slug: string) { const seen = json<string[]>(load('seen'), []); const k = keyOf(ch, slug); if (Array.isArray(seen) && !seen.includes(k)) save('seen', JSON.stringify([...seen, k])); }
