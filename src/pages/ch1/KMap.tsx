import { useState } from 'react';
import type { Bit } from '../../engine/bits';
import { bin, not } from '../../engine/bits';
import { rowOf, rowVals } from '../../engine/logic';
import { asGroup, covers, implement, minimalCovers, posText, primes, product, sopText, sum, termCells, type Cell, type Impl, type Term } from '../../engine/kmap';
import { outputs } from '../../engine/net';
import { useI18n, type Msg } from '../../i18n';
import { Txt } from '../../i18n';
import { Row, Seg, Sim, Table, useDemo, type DemoRef } from '../../ui/kit';
import { Net } from '../../ui/Net';
import { KPic, L } from '../../ui/KPic';

const cells = (n: number, on: number[], dc: number[] = []): Cell[] => Array.from({ length: 2 ** n }, (_, m) => (on.includes(m) ? 1 : dc.includes(m) ? 'x' : 0));
const V = 'ABCD';
/** The cells of a larger legal group around this one, or null when it cannot grow. */
export const growTo = (g: Term, f: Cell[], n: number, target: Bit): number[] | null => { const p = primes(f, n, target).find((q) => (q.care & g.care) === q.care && q.care !== g.care && (g.val & q.care) === q.val); return p ? termCells(p, n) : null; };
export function KMap({ demo }: { demo?: DemoRef }) {
  const { t } = useI18n(); const [n, setN] = useState(4); const [f, setF] = useState<Cell[]>(cells(4, [0, 1, 2, 6, 8, 9, 10])); const [form, setForm] = useState<'SOP' | 'POS'>('SOP'); const [gates, setGates] = useState<'std' | 'uni'>('std'); const [ans, setAns] = useState(0); const [mode, setMode] = useState<'edit' | 'group'>('group'); const [sel, setSel] = useState<number[]>([]); const [mine, setMine] = useState<Term[]>([]); const [msg, setMsg] = useState<Msg | null>(null); const [at, setAt] = useState(0);
  const vars = [...V].slice(0, n), target: Bit = form === 'SOP' ? 1 : 0; const all = minimalCovers(f, n, target); const best = all[ans % all.length]; const text = (c: Term[]) => (form === 'SOP' ? sopText(c, vars) : posText(c, vars)); const show = mode === 'group' ? mine : best;
  const load = (k: number, on: number[], dc: number[] = [], fm: 'SOP' | 'POS' = 'SOP') => { setN(k); setF(cells(k, on, dc)); setForm(fm); setAns(0); setMine([]); setSel([]); setMsg(null); setAt(on[0] ?? 0); };
  const tap = (m: number) => { setAt(m); if (mode === 'edit') { setF(f.map((v, i) => (i === m ? (v === 0 ? 1 : v === 1 ? 'x' : 0) : v))); setAns(0); setMine([]); } else { setSel(sel.includes(m) ? sel.filter((x) => x !== m) : [...sel, m]); setMsg(null); } };
  const add = () => { const g = asGroup(sel, n); if (!g) { setMsg({ k: Number.isInteger(Math.log2(sel.length)) ? 'c1.k.shape' : 'c1.k.pow', v: { n: sel.length } }); return; } const bad = sel.find((m) => f[m] === (target ? 0 : 1)); if (bad !== undefined) { setMsg({ k: 'c1.k.wrong', v: { m: bad } }); return; }
    const wider = growTo(g, f, n, target);
    const next = [...mine.filter((x) => x.care !== g.care || x.val !== g.val), g]; setMine(next); setSel([]); const left = f.flatMap((v, m) => (v === target && !next.some((x) => covers(x, m)) ? [m] : [])); const lit = (c: Term[]) => c.reduce((a, x) => a + bin(x.care, n).replace(/0/g, '').length, 0);
    setMsg(wider ? { k: 'c1.k.grow', v: { m: wider.join(', ') } } : left.length ? { k: 'c1.k.left', v: { m: left.join(', ') } } : next.length === best.length && lit(next) === lit(best) ? { k: 'c1.k.done', v: { e: text(next) } } : { k: 'c1.k.big' }); };
  const kind: Impl = form === 'SOP' ? (gates === 'std' ? 'and-or' : 'nand') : gates === 'std' ? 'or-and' : 'nor'; const net = implement(show, vars, kind); const v = rowVals(vars, at);
  const lst = (x: Cell) => f.flatMap((q, m) => (q === x ? [m] : [])).join(', ') || '—';
  const now: Msg[] = mode === 'group' ? [msg ?? { k: mine.length ? 'c1.k.sel2' : 'c1.k.sel' }] : [{ k: 'c1.k.now', v: { f: form, e: text(best), n: best.length } }, ...(all.length > 1 ? [{ k: 'c1.k.many', v: { n: all.length, i: (ans % all.length) + 1 } } as Msg] : [])];
  useDemo(demo, () => { load(3, [4, 5, 6, 7]); setMode('group'); setSel([4, 5, 6, 7]); });
  return <Sim id="c1.kmap" now={now} presets={[{ label: 'Σ(3,4,6,7)', run: () => load(3, [3, 4, 6, 7]) }, { label: 'Σ(0,2,4,5,6)', run: () => load(3, [0, 2, 4, 5, 6]) }, { label: 'Σ(0,1,2,6,8,9,10)', run: () => load(4, [0, 1, 2, 6, 8, 9, 10]) }, { label: 'Σ(0,2,6), d(1,3,5)', run: () => load(3, [0, 2, 6], [1, 3, 5]) }, { label: 'Σ(0,1,2,5,8,9,10) POS', run: () => load(4, [0, 1, 2, 5, 8, 9, 10], [], 'POS') }, { label: 'Σ(1,3)', run: () => load(2, [1, 3]) }]}
    table={<><Table caption={t('c1.k.terms')} head={['', t('c1.k.term'), t('c1.k.cells')]} rows={show.map((g, i) => [L[i], form === 'SOP' ? product(g, vars) : sum(g, vars), termCells(g, n).join(', ')])} /><div className="mono ltr hint"><p><Txt k="c1.k.mint" v={{ a: lst(1) }} terms={false} /></p><p><Txt k="c1.k.maxt" v={{ a: lst(0) }} terms={false} /></p>{f.includes('x') && <p><Txt k="c1.k.dc" v={{ a: lst('x') }} terms={false} /></p>}</div></>}>
    <Row><Seg label={t('c1.k.n')} value={n} onChange={(k) => load(k, k === 2 ? [1, 3] : k === 3 ? [3, 4, 6, 7] : [0, 1, 2, 6, 8, 9, 10])} options={[2, 3, 4].map((k) => ({ v: k, l: k }))} /><Seg label={t('c1.k.form')} value={form} onChange={(x) => { setForm(x); setAns(0); setMine([]); setSel([]); setMsg(null); }} options={[{ v: 'SOP', l: 'SOP' }, { v: 'POS', l: 'POS' }]} /></Row>
    <Seg label={t('c1.k.tap')} value={mode} ltr={false} onChange={(m) => { setMode(m); setSel([]); setMsg(null); }} options={[{ v: 'group', l: t('c1.k.group') }, { v: 'edit', l: <Txt k="c1.k.edit" terms={false} /> }]} />
    <KPic n={n} f={f} groups={show} sel={sel} at={at} group={mode === 'group'} tap={tap} label={t('c1.kmap.title')} />
    {mode === 'group' && <Row><button className="btn primary" onClick={add} disabled={!sel.length} data-testid="addgroup">{t('c1.k.add')}</button><button className="btn" onClick={() => { setMine([]); setSel([]); setMsg(null); }}>{t('c1.k.clear')}</button></Row>}
    {mode === 'edit' && all.length > 1 && <button className="btn" style={{ justifySelf: 'start' }} onClick={() => setAns(ans + 1)}>{t('c1.k.other')}</button>}
    <p className="pulse" data-testid="answer">F = {mode === 'group' && !mine.length ? '?' : text(show)}</p>
    {(mode === 'edit' || mine.length > 0) && <><Seg label={t('c1.k.gates')} value={gates} onChange={setGates} options={[{ v: 'std', l: form === 'SOP' ? 'AND-OR' : 'OR-AND' }, { v: 'uni', l: t(form === 'SOP' ? 'c1.k.nand' : 'c1.k.nor') }]} />
    <Net net={net} vals={v} onFlip={(k) => setAt(rowOf(vars, { ...v, [k]: not(v[k]) }))} label={`F = ${text(show)}, F(${bin(at, n)}) = ${outputs(net, v).F}`} /></>}
  </Sim>;
}
