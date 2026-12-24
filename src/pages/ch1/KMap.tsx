import { useState } from 'react';
import type { Bit } from '../../engine/bits';
import { bin, not } from '../../engine/bits';
import { rowOf, rowVals } from '../../engine/logic';
import { asGroup, cellAt, covers, implement, minimalCovers, posText, product, shape, sopText, sum, termCells, type Cell, type Impl, type Term } from '../../engine/kmap';
import { outputs } from '../../engine/net';
import { useI18n, type Msg } from '../../i18n';
import { Txt } from '../../i18n';
import { Frame, Row, Seg, Sim, Table } from '../../ui/kit';
import { Net } from '../../ui/Net';
import { Tap, Text } from '../../ui/svg';

const cells = (n: number, on: number[], dc: number[] = []): Cell[] => Array.from({ length: 2 ** n }, (_, m) => (on.includes(m) ? 1 : dc.includes(m) ? 'x' : 0));
const V = 'ABCD', C = 52, L = 'abcdefgh';
/** Runs of neighbouring rows or columns; a wrapped group gives two runs that touch the edges. */
function runs(ix: number[], len: number) { const s = [...ix].sort((a, b) => a - b); const out: [number, number][] = []; for (const i of s) { const l = out[out.length - 1]; if (l && l[1] === i - 1) l[1] = i; else out.push([i, i]); } return { out, wrap: out.length > 1 && s[0] === 0 && s[s.length - 1] === len - 1 }; }
export function KMap() {
  const { t } = useI18n(); const [n, setN] = useState(4); const [f, setF] = useState<Cell[]>(cells(4, [0, 1, 2, 6, 8, 9, 10])); const [form, setForm] = useState<'SOP' | 'POS'>('SOP'); const [gates, setGates] = useState<'std' | 'uni'>('std'); const [ans, setAns] = useState(0); const [mode, setMode] = useState<'edit' | 'group'>('edit'); const [sel, setSel] = useState<number[]>([]); const [mine, setMine] = useState<Term[]>([]); const [msg, setMsg] = useState<Msg | null>(null); const [at, setAt] = useState(0);
  const vars = [...V].slice(0, n), target: Bit = form === 'SOP' ? 1 : 0; const all = minimalCovers(f, n, target); const best = all[ans % all.length]; const text = (c: Term[]) => (form === 'SOP' ? sopText(c, vars) : posText(c, vars)); const show = mode === 'group' ? mine : best;
  const load = (k: number, on: number[], dc: number[] = [], fm: 'SOP' | 'POS' = 'SOP') => { setN(k); setF(cells(k, on, dc)); setForm(fm); setAns(0); setMine([]); setSel([]); setMsg(null); setMode('edit'); setAt(on[0] ?? 0); };
  const tap = (m: number) => { setAt(m); if (mode === 'edit') { setF(f.map((v, i) => (i === m ? (v === 0 ? 1 : v === 1 ? 'x' : 0) : v))); setAns(0); setMine([]); } else { setSel(sel.includes(m) ? sel.filter((x) => x !== m) : [...sel, m]); setMsg(null); } };
  const add = () => { const g = asGroup(sel, n); if (!g) { setMsg({ k: 'c1.k.bad', v: { n: sel.length } }); return; } const bad = sel.find((m) => f[m] === (target ? 0 : 1)); if (bad !== undefined) { setMsg({ k: 'c1.k.wrong', v: { m: bad } }); return; }
    const next = [...mine.filter((x) => x.care !== g.care || x.val !== g.val), g]; setMine(next); setSel([]); const left = f.flatMap((v, m) => (v === target && !next.some((x) => covers(x, m)) ? [m] : [])); const lit = (c: Term[]) => c.reduce((a, x) => a + bin(x.care, n).replace(/0/g, '').length, 0);
    setMsg(left.length ? { k: 'c1.k.left', v: { m: left.join(', ') } } : next.length === best.length && lit(next) === lit(best) ? { k: 'c1.k.done', v: { e: text(next) } } : { k: 'c1.k.big' }); };
  const s = shape(n), R = s.rows.length, K = s.cols.length, x0 = 58, y0 = 48; const kind: Impl = form === 'SOP' ? (gates === 'std' ? 'and-or' : 'nand') : gates === 'std' ? 'or-and' : 'nor'; const net = implement(show, vars, kind); const v = rowVals(vars, at);
  const lst = (x: Cell) => f.flatMap((q, m) => (q === x ? [m] : [])).join(', ') || '—';
  const now: Msg[] = mode === 'group' ? [msg ?? { k: 'c1.k.sel' }] : [{ k: 'c1.k.now', v: { f: form, e: text(best), n: best.length } }, ...(all.length > 1 ? [{ k: 'c1.k.many', v: { n: all.length, i: (ans % all.length) + 1 } } as Msg] : [])];
  return <Sim id="c1.kmap" now={now} presets={[{ label: 'Σ(3,4,6,7)', run: () => load(3, [3, 4, 6, 7]) }, { label: 'Σ(0,2,4,5,6)', run: () => load(3, [0, 2, 4, 5, 6]) }, { label: 'Σ(0,1,2,6,8,9,10)', run: () => load(4, [0, 1, 2, 6, 8, 9, 10]) }, { label: 'Σ(0,2,6), d(1,3,5)', run: () => load(3, [0, 2, 6], [1, 3, 5]) }, { label: 'Σ(0,1,2,5,8,9,10) POS', run: () => load(4, [0, 1, 2, 5, 8, 9, 10], [], 'POS') }, { label: 'Σ(1,3)', run: () => load(2, [1, 3]) }]}
    table={<><Table caption={t('c1.k.terms')} head={['', t('c1.k.term'), t('c1.k.cells')]} rows={show.map((g, i) => [L[i], form === 'SOP' ? product(g, vars) : sum(g, vars), termCells(g, n).join(', ')])} /><div className="mono ltr hint"><p><Txt k="c1.k.mint" v={{ a: lst(1) }} terms={false} /></p><p><Txt k="c1.k.maxt" v={{ a: lst(0) }} terms={false} /></p>{f.includes('x') && <p><Txt k="c1.k.dc" v={{ a: lst('x') }} terms={false} /></p>}</div></>}>
    <Row><Seg label={t('c1.k.n')} value={n} onChange={(k) => load(k, k === 2 ? [1, 3] : k === 3 ? [3, 4, 6, 7] : [0, 1, 2, 6, 8, 9, 10])} options={[2, 3, 4].map((k) => ({ v: k, l: k }))} /><Seg label={t('c1.k.form')} value={form} onChange={(x) => { setForm(x); setAns(0); setMine([]); setSel([]); setMsg(null); }} options={[{ v: 'SOP', l: 'SOP' }, { v: 'POS', l: 'POS' }]} /></Row>
    <Seg label={t('c1.k.tap')} value={mode} ltr={false} onChange={(m) => { setMode(m); setSel([]); setMsg(null); }} options={[{ v: 'edit', l: <Txt k="c1.k.edit" terms={false} /> }, { v: 'group', l: t('c1.k.group') }]} />
    <Frame w={x0 + K * C + 18} h={y0 + R * C + 20} label={t('c1.kmap.title')} max={(x0 + K * C + 18) * 1.5}>
      <path d={`M18 12L${x0 - 6} ${y0 - 4}`} stroke="var(--ink)" /><Text x={18} y={y0 - 4} c="ttl">{n === 2 ? 'A' : n === 3 ? 'A' : 'AB'}</Text><Text x={x0 - 4} y={18} c="ttl" a="end">{n === 2 ? 'B' : n === 3 ? 'BC' : 'CD'}</Text>
      {s.cols.map((c, i) => <Text key={i} x={x0 + i * C + C / 2} y={y0 - 8}>{bin(c, n === 2 ? 1 : 2)}</Text>)}{s.rows.map((r, i) => <Text key={i} x={x0 - 13} y={y0 + i * C + C / 2 + 5} a="end">{bin(r, n === 4 ? 2 : 1)}</Text>)}
      {s.rows.flatMap((_, r) => s.cols.map((_, c) => { const m = cellAt(n, r, c), q = f[m]; return <Tap key={m} on={mode === 'group' ? sel.includes(m) : undefined} label={`m${m} = ${q}`} run={() => tap(m)}><rect className={`kc ${sel.includes(m) ? 'sel' : ''} ${m === at ? 'here' : ''}`} x={x0 + c * C} y={y0 + r * C} width={C} height={C} /><text className={'big' + (q === 0 ? ' mut' : '')} x={x0 + c * C + C / 2} y={y0 + r * C + 32} textAnchor="middle" data-cell={m}>{q === 'x' ? 'X' : q}</text><text className="sm mut" x={x0 + c * C + 5} y={y0 + r * C + 14}>{m}</text></Tap>; }))}
      {show.map((g, i) => { const cs = termCells(g, n); const rr = runs(s.rows.flatMap((_, r) => (s.cols.some((_, c) => cs.includes(cellAt(n, r, c))) ? [r] : [])), R), cc = runs(s.cols.flatMap((_, c) => (s.rows.some((_, r) => cs.includes(cellAt(n, r, c))) ? [c] : [])), K); const p = 4 + (i % 4) * 3.2;
        return rr.out.flatMap(([a, b]) => cc.out.map(([d, e]) => { const l = x0 + d * C + (cc.wrap && d === 0 ? -9 : p), rt = x0 + (e + 1) * C + (cc.wrap && e === K - 1 ? 9 : -p), tp = y0 + a * C + (rr.wrap && a === 0 ? -5 : p), bt = y0 + (b + 1) * C + (rr.wrap && b === R - 1 ? 9 : -p); return <g key={`${i}${a}${d}`} className={`kg g${i % 5}`} pointerEvents="none"><rect x={l} y={tp} width={rt - l} height={bt - tp} rx={11} /><text x={rt - 9} y={bt - 5 } textAnchor="middle" className="sm">{L[i]}</text></g>; })); })}
    </Frame>
    {mode === 'group' && <Row><button className="btn primary" onClick={add} disabled={!sel.length} data-testid="addgroup">{t('c1.k.add')}</button><button className="btn" onClick={() => { setMine([]); setSel([]); setMsg(null); }}>{t('c1.k.clear')}</button></Row>}
    {mode === 'edit' && all.length > 1 && <button className="btn" style={{ justifySelf: 'start' }} onClick={() => setAns(ans + 1)}>{t('c1.k.other')}</button>}
    <p className="pulse" data-testid="answer">F = {text(show)}</p>
    <Seg label={t('c1.k.gates')} value={gates} onChange={setGates} options={[{ v: 'std', l: form === 'SOP' ? 'AND-OR' : 'OR-AND' }, { v: 'uni', l: t(form === 'SOP' ? 'c1.k.nand' : 'c1.k.nor') }]} />
    <Net net={net} vals={v} onFlip={(k) => setAt(rowOf(vars, { ...v, [k]: not(v[k]) }))} label={`F = ${text(show)}, F(${bin(at, n)}) = ${outputs(net, v).F}`} />
  </Sim>;
}
