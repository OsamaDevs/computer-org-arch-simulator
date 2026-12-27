/** Shared by the sheet tests and the lesson tests. */
import { cellsOf, transferText, wantRows } from '../src/engine/sheets/check';
import { model, write } from '../src/engine/wiring';
import { isTx } from '../src/engine/sheets/make';
import type { Answer, Cell, Part, Report, Work } from '../src/engine/sheets/types';
export const cells = (p: Part): Cell[] => (p.work.t === 'grid' ? cellsOf(p.work.grid) : []); export const wants = (p: Part) => Object.fromEntries(cells(p).map((c) => [c.k, c.as === 'pick' ? c.opts![+c.want] : c.want]));
export const en = (r: Report) => r.say.map((s) => (Array.isArray(s) ? s[0] : (s as { k: string }).k)).join(' | ');
/** The answer of a student who does everything right. */
export function perfect(w: Work): Answer {
  switch (w.t) {
    case 'grid': return Object.fromEntries(cellsOf(w.grid).map((c) => [c.k, c.want])); case 'cond': return { s1: `${w.vars[0]}: ${w.ops[0]}`, s2: `${w.vars[0]}'${w.vars[1]}: ${w.ops[1]}` }; case 'transfer': return { s: transferText(w.want) };
    case 'signals': return { bus: w.want.bus.toString(2).padStart(3, '0'), ld: w.want.ld.join(','), mem: w.want.read ? 'read' : w.want.write ? 'write' : '', alu: w.want.alu ?? '' };
    case 'order': { const g = w.goal, i = (t: string) => String(w.pool.findIndex((p) => p.text === t)); const o = g.op.includes('+') ? '+' : '∧'; return { seq: (g.op === 'M[PC]' ? ['AR ← PC', `${g.reg} ← M[AR]`] : g.reg === 'AC' ? ['DR ← TR', `AC ← AC ${o} DR`] : ['AC ← DR, DR ← AC', `AC ← AC ${o} DR`, 'AC ← DR, DR ← AC']).map(i).join(',') }; }
    case 'rows': return { rows: wantRows(w.id).join(','), eq: ({ write: 'RT1 + (D3 + D5)T4 + D6T6', read: "R'T1 + D7'IT3 + (D0 + D1 + D2 + D6)T4", x1: 'D4T4 + D5T5' } as Record<string, string>)[w.id] }; case 'mips': return { src: w.spec.model }; case 'wire': return { b: write(model(w.spec)) }; case 'self': return { ticks: w.list.map((_, i) => i).join(',') };
  }
}
/** Every text pair anywhere inside a value. */
export function* texts(v: unknown): Generator<readonly [string, string]> { if (isTx(v)) { if (v[0] === v[1]) return; if (/[؀-ۿ]/.test(v[1])) yield v as [string, string]; else if (v[0] !== v[1] && /[a-z]{3}/.test(v[0]) && !/^[$\w()←\[\], =+−-]*$/.test(v[0])) yield v as [string, string]; } else if (Array.isArray(v)) for (const q of v) yield* texts(q); else if (v && typeof v === 'object') for (const q of Object.values(v)) yield* texts(q); }

