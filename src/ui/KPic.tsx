import { bin } from '../engine/bits';
import { cellAt, shape, termCells, type Cell, type Term } from '../engine/kmap';
import { Frame } from './kit';
import { Tap, Text } from './svg';

const C = 52; export const L = 'abcdefgh';
/** Runs of neighbouring rows or columns; a wrapped group gives two runs that touch the edges. */
function runs(ix: number[], len: number) { const s = [...ix].sort((a, b) => a - b); const out: [number, number][] = []; for (const i of s) { const l = out[out.length - 1]; if (l && l[1] === i - 1) l[1] = i; else out.push([i, i]); } return { out, wrap: out.length > 1 && s[0] === 0 && s[s.length - 1] === len - 1 }; }
/** The map with its groups. Without `tap` it is a picture. */
export function KPic({ n, f, groups, sel = [], at, group, tap, label }: { n: number; f: Cell[]; groups: Term[]; sel?: number[]; at?: number; group?: boolean; tap?: (m: number) => void; label: string }) {
  const s = shape(n), R = s.rows.length, K = s.cols.length, x0 = 58, y0 = 48;
  return <Frame w={x0 + K * C + 18} h={y0 + R * C + 20} label={label} max={(x0 + K * C + 18) * 1.5}>
      <path d={`M18 12L${x0 - 6} ${y0 - 4}`} stroke="var(--ink)" /><Text x={18} y={y0 - 4} c="ttl">{n === 2 ? 'A' : n === 3 ? 'A' : 'AB'}</Text><Text x={x0 - 4} y={18} c="ttl" a="end">{n === 2 ? 'B' : n === 3 ? 'BC' : 'CD'}</Text>
      {s.cols.map((c, i) => <Text key={i} x={x0 + i * C + C / 2} y={y0 - 8}>{bin(c, n === 2 ? 1 : 2)}</Text>)}{s.rows.map((r, i) => <Text key={i} x={x0 - 13} y={y0 + i * C + C / 2 + 5} a="end">{bin(r, n === 4 ? 2 : 1)}</Text>)}
      {s.rows.flatMap((_, r) => s.cols.map((_, c) => { const m = cellAt(n, r, c), q = f[m]; const body = <><rect className={`kc ${sel.includes(m) ? 'sel' : ''} ${m === at ? 'here' : ''}`} x={x0 + c * C} y={y0 + r * C} width={C} height={C} /><text className={'big' + (q === 0 ? ' mut' : '')} x={x0 + c * C + C / 2} y={y0 + r * C + 32} textAnchor="middle" data-cell={m}>{q === 'x' ? 'X' : q}</text><text className="sm mut" x={x0 + c * C + 5} y={y0 + r * C + 14}>{m}</text></>; return tap ? <Tap key={m} on={group ? sel.includes(m) : undefined} label={`m${m} = ${q}`} run={() => tap(m)}>{body}</Tap> : <g key={m}>{body}</g>; }))}
      {groups.map((g, i) => { const cs = termCells(g, n); const rr = runs(s.rows.flatMap((_, r) => (s.cols.some((_, c) => cs.includes(cellAt(n, r, c))) ? [r] : [])), R), cc = runs(s.cols.flatMap((_, c) => (s.rows.some((_, r) => cs.includes(cellAt(n, r, c))) ? [c] : [])), K); const p = 4 + (i % 4) * 3.2;
        return rr.out.flatMap(([a, b]) => cc.out.map(([d, e]) => { const l = x0 + d * C + (cc.wrap && d === 0 ? -9 : p), rt = x0 + (e + 1) * C + (cc.wrap && e === K - 1 ? 9 : -p), tp = y0 + a * C + (rr.wrap && a === 0 ? -5 : p), bt = y0 + (b + 1) * C + (rr.wrap && b === R - 1 ? 9 : -p); return <g key={`${i}${a}${d}`} className={`kg g${i % 5}`} pointerEvents="none"><rect x={l} y={tp} width={rt - l} height={bt - tp} rx={11} /><text x={rt - 9} y={bt - 5 } textAnchor="middle" className="sm">{L[i]}</text></g>; })); })}
  </Frame>;
}
