import { useMemo, useState } from 'react';
import { bit, not, type Bit } from '../../engine/bits';
import { evalNet, gate, outputs, type GateType } from '../../engine/net';
import { evalAst, gateCount, IDENTITIES, LogicError, parse, rowOf, rowVals, SIMPLIFY, table, toNet, varsOf, type Ast } from '../../engine/logic';
import { FIG125, fig125, FULL, HALF, nextQ, type FF } from '../../engine/seq';
import { flopOwn } from '../../engine/own';
import { Txt, useI18n, type Key, type Msg } from '../../i18n';
import { Field, Frame, Row, Seg, Sim, Table, useDemo, type DemoRef } from '../../ui/kit';
import { FilmPage } from '../lesson/Film';
import { LESSON1 } from '../../engine/lessons/ch1';
import { SHEET1 } from '../../engine/sheets/sheet1';
import { SHEET2 } from '../../engine/sheets/sheet2';
import { Net } from '../../ui/Net';
import { Box, Bus, Gate, Pin, Tap, Text, Wire } from '../../ui/svg';
import { useOwn } from '../lesson/Own';
import { phaseOf, TimeBar, useTimeline } from '../../ui/time';
import { KMap } from './KMap';

/** Every page can show the case of the prediction. */
interface D { demo?: DemoRef }

type Vals = Record<string, Bit>;
const flip = (v: Vals, n: string): Vals => ({ ...v, [n]: not(v[n] ?? 0) });
const list = (v: Vals, vars: string[]) => vars.map((n) => `${n} = ${v[n] ?? 0}`).join(', ');
function Blocks({ demo }: D) {
  const { t } = useI18n(); const [view, setView] = useState<'hw' | 'sw'>('hw'); const [s, setS] = useState<string>('b.cpu');
  const B = (id: string, x: number, y: number, w: number, h: number, a: string, b?: string) => <Tap key={id} on={s === id} label={t(`c1.${id}` as Key)} run={() => setS(id)}><Box x={x} y={y} w={w} h={h} title={a} sub={b} on={s === id} /></Tap>;
  const L = ['l.app', 'l.api', 'l.os', 'l.bios', 'l.hw'];
  useDemo(demo, () => { setS('org.d'); });
  return <Sim id="c1.blocks" phase="about" now={{ k: `c1.${s}` as Key }} table={<section className="panel"><h3>{t('c1.arch')}</h3>{(['isa', 'org'] as const).map((k) => <button key={k} className="chip" aria-pressed={s === k + '.d'} onClick={() => setS(k + '.d')}><Txt k={`c1.${k}`} terms={false} /></button>)}<p className="hint"><Txt k={s === 'org.d' ? 'c1.org.d' : 'c1.isa.d'} /></p></section>}>
    <Seg label={t('c1.view')} value={view} ltr={false} onChange={(v) => { setView(v); setS(v === 'hw' ? 'b.cpu' : 'l.app'); }} options={[{ v: 'hw', l: t('c1.v.hw') }, { v: 'sw', l: t('c1.v.sw') }]} />
    {view === 'hw' ? <Frame w={340} h={300} label={t('c1.v.hw')} max={560}>
      {B('b.mem', 100, 14, 140, 62, 'Memory', 'ROM, RAM')}{B('b.cpu', 100, 112, 140, 62, 'CPU')}{B('b.iop', 112, 212, 116, 62, 'Interface', 'or IOP')}{B('b.in', 6, 212, 76, 62, 'Input', 'device')}{B('b.out', 258, 212, 76, 62, 'Output', 'device')}
      <Wire v={s === 'b.mem' || s === 'b.cpu'} p={[[140, 76], [140, 112]]} arrow /><Wire v={s === 'b.mem' || s === 'b.cpu'} p={[[200, 112], [200, 76]]} arrow /><Wire v={s === 'b.iop' || s === 'b.cpu'} p={[[140, 174], [140, 212]]} arrow /><Wire v={s === 'b.iop' || s === 'b.cpu'} p={[[200, 212], [200, 174]]} arrow />
      <Wire v={s === 'b.in' || s === 'b.iop'} p={[[82, 243], [112, 243]]} arrow /><Wire v={s === 'b.out' || s === 'b.iop'} p={[[228, 243], [258, 243]]} arrow />
    </Frame> : <Frame w={340} h={300} label={t('c1.v.sw')} max={560}>{L.map((id, i) => B(id, 60 - i * 10, 14 + i * 55, 220 + i * 20, 48, ['Application S/W', 'API', 'Operating System', 'ROM BIOS', 'Computer H/W'][i]))}</Frame>}
  </Sim>;
}
const GATES: GateType[] = ['AND', 'OR', 'NOT', 'BUF', 'NAND', 'NOR', 'XOR', 'XNOR'];
const FORM: Record<string, string> = { AND: 'xy', OR: 'x + y', NOT: "x'", BUF: 'x', NAND: "(xy)'", NOR: "(x + y)'", XOR: 'x ⊕ y', XNOR: "(x ⊕ y)'" };
const NAME: Record<string, string> = { NOT: 'Inverter', BUF: 'Buffer' };
function Gates({ demo }: D) {
  const { t } = useI18n(); const [g, setG] = useState<GateType>('AND'); const [v, setV] = useState<Vals>({ x: 1, y: 0 }); const one = g === 'NOT' || g === 'BUF'; const ins: Bit[] = one ? [v.x] : [v.x, v.y]; const q = gate(g, ins); const alt = g === 'NAND' || g === 'NOR';
  const n = one ? 2 : 4; const draw = (y: number, a: boolean) => <g><g transform={`translate(120 ${y - 40}) scale(2)`}><Gate t={g} x={0} y={20} h={30} v={q} alt={a} n={ins.length} /></g>
    {(one ? [y] : [y - 15, y + 15]).map((yy, i) => <Wire key={i} v={ins[i]} p={[[45, one ? y : y - 32 + i * 64], [82, one ? y : y - 32 + i * 64], [82, yy], [a ? 122 : ['OR', 'NOR', 'XOR', 'XNOR'].includes(g) ? 128 : 120, yy]]} />)}<Wire v={q} p={[[one && g === 'BUF' ? 200 : g === 'NOT' ? 204 : (g === 'NAND' || g === 'NOR' || g === 'XNOR') && !a ? 216 : 200, y], [268, y]]} />
    <Pin x={32} y={one ? y : y - 32} v={v.x} name="x" at="top" onFlip={() => setV(flip(v, 'x'))} />{!one && <Pin x={32} y={y + 32} v={v.y} name="y" at="bottom" onFlip={() => setV(flip(v, 'y'))} />}<Pin x={282} y={y} v={q} name="F" /><Text x={300} y={y + 36} a="end">{a ? (g === 'NOR' ? "x'y'" : "x' + y'") : FORM[g]}</Text></g>;
  useDemo(demo, () => { setG('NOR'); setV({ x: 0, y: 0 }); });
  return <Sim id="c1.gates" now={{ k: `c1.g.${g}` as Key, v: { q } }} legend={['data']} presets={[{ label: 'NAND 1, 1', run: () => { setG('NAND'); setV({ x: 1, y: 1 }); } }, { label: 'NOR 0, 0', run: () => { setG('NOR'); setV({ x: 0, y: 0 }); } }, { label: 'XOR 1, 1', run: () => { setG('XOR'); setV({ x: 1, y: 1 }); } }]}
    table={<Table caption={t('tab.truth')} head={one ? ['x', FORM[g]] : ['x', 'y', FORM[g]]} split={one ? 1 : 2} cur={one ? v.x : v.x * 2 + v.y} onPick={(i) => setV(one ? { ...v, x: i as Bit } : { x: bit(i, 1), y: bit(i, 0) })} rows={Array.from({ length: n }, (_, i) => { const w: Bit[] = one ? [i as Bit] : [bit(i, 1), bit(i, 0)]; return [...w, gate(g, w)]; })} />}>
    <Seg label={t('c1.gate')} value={g} onChange={setG} options={GATES.map((x) => ({ v: x, l: NAME[x] ?? x }))} />
    <Frame w={320} h={alt ? 312 : 170} label={NAME[g] ?? g} max={520}>{draw(82, false)}{alt && <><Text x={160} y={174}>{t('c1.gates.alt')}</Text>{draw(236, true)}</>}</Frame>
  </Sim>;
}
function Func({ demo }: D) {
  const { t } = useI18n(); const [s, setS] = useState("x + y'z"); const [v, setV] = useState<Vals>({ x: 0, y: 0, z: 1 });
  const r = useMemo((): { a: Ast; vars: string[] } | LogicError => { try { const a = parse(s), vars = varsOf(a); if (vars.length < 2 || vars.length > 4) throw new LogicError('vars', 0); return { a, vars }; } catch (e) { return e as LogicError; } }, [s]);
  const good = useMemo(() => ('a' in r ? r : null), [r]); const [last, setLast] = useState<{ a: Ast; vars: string[] }>(() => { const a = parse("x + y'z"); return { a, vars: varsOf(a) }; }); if (good && good !== last) setLast(good); const cur = good ?? last;
  const F = table(cur.a, cur.vars), m = rowOf(cur.vars, v);
  useDemo(demo, () => { setS("x + y'z"); setV({ x: 1, y: 1, z: 1 }); });
  return <Sim id="c1.func" legend={['data']} now={good ? { k: 'c1.func.now', v: { i: list(v, cur.vars), q: F[m], m, vs: cur.vars.join(''), b: m.toString(2).padStart(cur.vars.length, '0') } } : { k: `c1.e.${(r as LogicError).kind}` as Key, v: { n: (r as LogicError).at + 1 } }}
    presets={["x + y'z", "x'y + xy", "AB' + C'D", "(A + B)(C + D)'"].map((l) => ({ label: 'F = ' + l, run: () => setS(l) }))}
    table={<Table caption={t('tab.truth')} head={['', ...cur.vars, 'F']} split={cur.vars.length + 1} cur={m} rows={F.map((q, i) => [`m${i}`, ...cur.vars.map((n) => rowVals(cur.vars, i)[n]), q])} onPick={(i) => setV(rowVals(cur.vars, i))} />}>
    <Field label={<Txt k="c1.func.in" terms={false} />} value={s} check={(x) => { try { const n = varsOf(parse(x)).length; return n > 1 && n < 5; } catch { return false; } }} onCommit={setS} width={280} /><Raw s={s} set={setS} />
    <Net net={toNet(cur.a, 'F', cur.vars)} vals={v} onFlip={(n) => setV(flip(v, n))} label={'F = ' + s} />
  </Sim>;
}
/** Buttons for symbols that are hard to reach on a phone keyboard. */
const Raw = ({ s, set }: { s: string; set: (x: string) => void }) => { const ok = (x: string) => { try { parse(x); return true; } catch { return false; } }; const { t } = useI18n(); return <div className="chips" dir="ltr">{["'", ' + x', 'y', "z'"].filter((k) => ok(s + k)).map((k) => <button key={k} className="chip mono" onClick={() => set(s + k)} aria-label={`${t('c1.func.title')}: ${k}`}>{k.trim()}</button>)}</div>; };
function Ident({ demo }: D) {
  const { t } = useI18n(); const [i, setI] = useState(13); const all = [...IDENTITIES, ...SIMPLIFY]; const [l, r] = all[i]; const A = parse(l), B = parse(r); const vars = varsOf({ t: 'or', a: [A, B] }); const [v, setV] = useState<Vals>({ x: 0, y: 1, z: 1 }); const a = evalAst(A, v), b = evalAst(B, v); const na = toNet(A, 'F', varsOf(A)), nb = toNet(B, 'F', varsOf(B)); const ca = gateCount(na), cb = gateCount(nb); const simp = i >= 17;
  const side = (n: typeof na, e: string, k: 'c1.left' | 'c1.right', c: typeof ca) => <section className="panel"><h3>{t(k)}: <code dir="ltr">{e}</code></h3><Net net={n} vals={v} onFlip={(x) => setV(flip(v, x))} label={e} />{simp && <p className="hint" data-testid={k}><Txt k="c1.count" v={{ a: c.and, o: c.or, i: c.inv }} terms={false} /></p>}</section>;
  useDemo(demo, () => { setI(15); setV({ x: 1, y: 0, z: 1 }); });
  return <Sim id="c1.ident" layout="stack" legend={['data']} notes={i === 13 ? ['n.id14'] : undefined} now={[{ k: 'c1.ident.now', v: { a, b, n: 2 ** vars.length } }, ...(simp ? [{ k: 'c1.ident.gates', v: { a: ca.total, b: cb.total } } as Msg] : [])]}
    presets={[{ label: "(x + y)' = x'y'", run: () => setI(14) }, ...SIMPLIFY.map(([p], j) => ({ label: 'F = ' + p, run: () => setI(17 + j) }))]}
    table={<Table caption={t('tab.truth')} head={[...vars, l, r]} split={vars.length} cur={rowOf(vars, v)} onPick={(m) => setV({ ...v, ...rowVals(vars, m) })} rows={Array.from({ length: 2 ** vars.length }, (_, m) => { const w = rowVals(vars, m); return [...vars.map((n) => w[n]), evalAst(A, w), evalAst(B, w)]; })} />}>
    <label className="field"><span><Txt k="c1.ident.pick" terms={false} /></span><select dir="ltr" value={i} onChange={(e) => setI(+e.target.value)} data-testid="identity">{all.map(([p, q], j) => <option key={j} value={j}>{j < 17 ? `${j + 1}.` : '•'} {p} = {q}</option>)}</select></label>
    <div className="two">{side(na, l, 'c1.left', ca)}{side(nb, r, 'c1.right', cb)}</div>
  </Sim>;
}
function Adder({ demo }: D) {
  const { t } = useI18n(); const [full, setFull] = useState(1); const [st, setSt] = useState(1); const [v, setV] = useState<Vals>({ x: 1, y: 0, z: 1 }); const vars = full ? ['x', 'y', 'z'] : ['x', 'y']; const net = full ? FULL : HALF; const o = outputs(net, v); const n = vars.reduce((a, k) => a + v[k], 0);
  const fs = full ? 'x ⊕ y ⊕ z' : 'x ⊕ y', fc = full ? 'z(x ⊕ y) + xy' : 'xy'; const now: Msg = st === 1 ? { k: full ? 'c1.ad.1' : 'c1.ad.1h' } : st === 2 ? { k: full ? 'c1.ad.2' : 'c1.ad.2h' } : st === 3 ? { k: 'c1.ad.3', v: { i: list(v, vars), c: o.C, s: o.S } } : st === 4 ? { k: 'c1.ad.4', v: { fs, fc } } : { k: 'c1.ad.5', v: { sum: vars.map((k) => v[k]).join(' + '), n, b: `${o.C}${o.S}` } };
  const map = (name: 'S' | 'C') => <div className="minimap" dir="ltr"><b>{name}</b><table><thead><tr><td className="ax">{full ? 'x \\ yz' : 'x \\ y'}</td>{(full ? ['00', '01', '11', '10'] : ['0', '1']).map((c) => <th key={c}>{c}</th>)}</tr></thead><tbody>{[0, 1].map((r) => <tr key={r}><th>{r}</th>{(full ? [0, 1, 3, 2] : [0, 1]).map((c) => { const m = r * (full ? 4 : 2) + c; const q = outputs(net, rowVals(vars, m))[name]; return <td key={c} className={(q ? 'on ' : '') + (m === rowOf(vars, v) ? 'here' : '')}>{q}</td>; })}</tr>)}</tbody></table><code>{name} = {name === 'S' ? (full ? "x'y'z + x'yz' + xy'z' + xyz" : "x'y + xy'") : full ? "xy'z + x'yz + xy" : 'xy'}<br />{name} = {name === 'S' ? fs : fc}</code></div>;
  useDemo(demo, () => { setFull(1); setSt(5); setV({ x: 1, y: 1, z: 1 }); });
  return <Sim id="c1.adder" now={now} legend={st === 5 ? ['data'] : undefined} presets={[{ label: '1 + 1 + 1', run: () => { setFull(1); setSt(5); setV({ x: 1, y: 1, z: 1 }); } }, { label: '1 + 0 + 1', run: () => { setFull(1); setSt(5); setV({ x: 1, y: 0, z: 1 }); } }, { label: '1 + 1', run: () => { setFull(0); setSt(5); setV({ x: 1, y: 1, z: 0 }); } }]}
    table={st >= 3 && <Table caption={t('tab.truth')} head={[...vars, 'C', 'S']} split={vars.length} cur={rowOf(vars, v)} onPick={(m) => setV({ ...v, ...rowVals(vars, m) })} rows={Array.from({ length: 2 ** vars.length }, (_, m) => { const w = rowVals(vars, m), q = outputs(net, w); return [...vars.map((k) => w[k]), q.C, q.S]; })} />}>
    <Row><Seg label={t('c1.ad.kind')} value={full} onChange={setFull} ltr={false} options={[{ v: 1, l: t('c1.ad.full') }, { v: 0, l: t('c1.ad.half') }]} /><Seg label={t('c1.ad.step')} value={st} onChange={setSt} options={[1, 2, 3, 4, 5].map((k) => ({ v: k, l: k }))} /></Row>
    {st <= 3 && <Frame w={336} h={190} label={t('c1.ad.kind')} max={480}><Box x={110} y={40} w={116} h={110} title={st === 1 ? 'x + y' + (full ? ' + z' : '') : full ? 'Full adder' : 'Half adder'} on />{st > 1 ? <>{vars.map((k, i) => { const y = full ? 60 + i * 35 : 70 + i * 50; return <g key={k}><Wire v={v[k]} p={[[50, y], [110, y]]} /><Pin x={38} y={y} v={v[k]} name={k} at="left" onFlip={() => setV(flip(v, k))} /></g>; })}{(['S', 'C'] as const).map((k, i) => <g key={k}><Wire v={o[k]} p={[[226, 70 + i * 50], [276, 70 + i * 50]]} /><Pin x={290} y={70 + i * 50} v={o[k]} name={k} at="right" /></g>)}</> : <><Bus p={[[40, 95], [110, 95]]} arrow /><Bus p={[[226, 95], [296, 95]]} arrow /><Text x={70} y={84}>{full ? '3' : '2'} bits</Text><Text x={264} y={84}>sum</Text></>}</Frame>}
    {st === 4 && <div className="two">{map('S')}{map('C')}</div>}
    {st === 5 && <Net net={net} vals={v} onFlip={(k) => setV(flip(v, k))} label={t(full ? 'c1.ad.full' : 'c1.ad.half')} />}
  </Sim>;
}
interface FS { q: Bit | null; log: { a: Bit; b: Bit; q: Bit | null; act: string }[] }
const act = (k: FF, a: Bit, b: Bit) => (k === 'D' ? (a ? 'set' : 'clr') : k === 'T' ? (a ? 'tog' : 'hold') : a && b ? (k === 'SR' ? 'ind' : 'tog') : a ? 'set' : b ? 'clr' : 'hold');
function Flops({ demo }: D) {
  const { t } = useI18n(); const [k, setK] = useState<FF>('SR'); const [a, setA] = useState<Bit>(1); const [b, setB] = useState<Bit>(0); const [n1, n2] = k === 'SR' ? ['S', 'R'] : k === 'JK' ? ['J', 'K'] : [k, ''];
  const tl = useTimeline<FS>({ q: 0, log: [] }, (s) => { const q = nextQ(k, a, b, s.q); return { q, log: [...s.log, { a, b, q, act: act(k, a, b) }] }; }); const { q, log } = tl.s; const last = log[log.length - 1]; const w = nextQ(k, a, b, q); const Q = (x: Bit | null) => (x === null ? '?' : x);
  const own = useOwn(flopOwn(k, a, b, q)); const pick = (x: FF, p: Bit = 1, r: Bit = 0) => { setK(x); setA(p); setB(r); tl.load({ q: 0, log: [] }); };
  const one = !n2; const rows = one ? [0, 1].map((i) => [i, k === 'D' ? i : i ? "Q'(t)" : 'Q(t)', t(`c1.ff.a.${act(k, i as Bit, 0)}` as Key)]) : [0, 1, 2, 3].map((i) => { const p = bit(i, 1), r = bit(i, 0), c = act(k, p, r); return [p, r, c === 'hold' ? 'Q(t)' : c === 'clr' ? 0 : c === 'set' ? 1 : c === 'tog' ? "Q'(t)" : '?', t(`c1.ff.a.${c}` as Key)]; });
  const CW = 44, N = Math.max(7, log.length + 1); const sig: [string, (Bit | null)[], string][] = [[n1, [...log.map((l) => l.a), a], 'data'], ...(one ? [] : [[n2, [...log.map((l) => l.b), b], 'data'] as [string, Bit[], string]]), ['Q', [0, ...log.map((l) => l.q)] as (Bit | null)[], 'data']];
  const wave = (s: (Bit | null)[], y: number) => { let d = ''; s.forEach((x, i) => { const yy = y - (x === null ? 9 : x ? 18 : 0), x0 = 34 + i * CW; d += (d && x !== null && s[i - 1] !== null ? `V${yy}` : `M${x0} ${yy}`) + `H${x0 + CW}`; }); return d; };
  const H = 44 + sig.length * 40;
  useDemo(demo, () => { pick('D'); });
  return <Sim id="c1.ff" legend={['data', 'clock']} notes={k === 'SR' ? ['n.sr'] : k === 'D' ? ['n.d'] : undefined} now={[...(last ? [{ k: 'c1.ff.did', v: { t: log.length, a: t(`c1.ff.a.${last.act}` as Key), q: Q(q) } } as Msg] : []), !own.seen ? { k: 'c1.ff.ask', v: { q: Q(q) } } : k === 'SR' && a && b ? { k: 'c1.ff.ind' } : { k: 'c1.ff.wait', v: { q: Q(q), n: Q(w) } }]}
    presets={[{ label: 'SR = 11', run: () => pick('SR', 1, 1) }, { label: 'JK = 11', run: () => pick('JK', 1, 1) }, { label: 'T = 1', run: () => pick('T', 1) }]} phase={phaseOf(tl)} time={<TimeBar tl={tl} stepLabel={t('time.clock')} />}
    table={<Table caption={t('tab.func')} head={one ? [n1, 'Q(t+1)', ''] : [n1, n2, 'Q(t+1)', '']} split={one ? 1 : 2} rows={rows} cur={one ? a : a * 2 + b} onPick={(i) => { if (one) setA(i as Bit); else { setA(bit(i, 1)); setB(bit(i, 0)); } }} />}>
    <Seg label={t('c1.ff.kind')} value={k} onChange={(x) => pick(x)} options={(['SR', 'D', 'JK', 'T'] as const).map((x) => ({ v: x, l: x }))} /><p className="hint" data-testid="ff-use"><Txt k={`c1.ff.use.${k}` as Key} /></p>
    <Frame w={320} h={180} label={k} max={480}><Box x={110} y={24} w={104} h={132} /><Text x={120} y={50} a="start" c="big">{n1}</Text>{!one && <Text x={120} y={136} a="start" c="big">{n2}</Text>}<path className="arc" d="M110 82l12 8l-12 8" /><Text x={204} y={50} a="end" c="big">Q</Text><Text x={204} y={136} a="end" c="big">Q'</Text>
      <Wire v={a} p={[[52, 45], [110, 45]]} /><Pin x={40} y={45} v={a} name={n1} at="left" onFlip={() => setA(not(a))} />{!one && <><Wire v={b} p={[[52, 131], [110, 131]]} /><Pin x={40} y={131} v={b} name={n2} at="left" onFlip={() => setB(not(b))} /></>}<Wire k="clock" p={[[70, 90], [110, 90]]} /><Text x={64} y={94} a="end">Clock</Text>
      <Wire v={q === 1} p={[[214, 45], [262, 45]]} /><Wire v={q === 0} p={[[214, 131], [262, 131]]} />{q === null ? <><text className="bad" x={270} y={50}>?</text><text className="bad" x={270} y={136}>?</text></> : <><Pin x={276} y={45} v={q} name="Q" at="none" /><Pin x={276} y={131} v={not(q)} name="Q'" at="none" /></>}</Frame>
    {own.view}<section><h3 style={{ marginBottom: 6 }}>{t('c1.ff.time')}</h3><Frame w={40 + N * CW} h={H} label={t('c1.ff.time')} max={40 + N * CW}><Text x={4} y={26} a="start" c="sm">Clk</Text><path className="wv clock" d={Array.from({ length: N }, (_, i) => `M${34 + i * CW} 28H${34 + i * CW + CW - 12}V12H${34 + i * CW + CW}${i < N - 1 ? 'V28' : ''}`).slice(0, Math.max(1, log.length)).join('')} style={{ opacity: log.length ? 1 : 0.3 }} />
      {log.map((_, i) => <path key={i} className="edge" d={`M${34 + (i + 1) * CW} 10V${H - 8}`} />)}{sig.map(([n, s], j) => <g key={n}><Text x={4} y={70 + j * 40} a="start">{n}</Text><path className="wv" d={wave(s, 72 + j * 40)} />{s.map((x, i) => x === null && <g key={i}><rect className="ind" x={34 + i * CW} y={54 + j * 40} width={CW} height={18} /><text className="bad" x={34 + i * CW + CW / 2} y={68 + j * 40} textAnchor="middle">?</text></g>)}</g>)}</Frame></section>
  </Sim>;
}
function Seq({ demo }: D) {
  const { t } = useI18n(); const tl = useTimeline<Vals>({ A: 0, B: 0, x: 1 }, (s) => { const n = fig125(s.A, s.B, s.x); return { ...s, A: n.A, B: n.B }; }); const v = tl.s; const o = evalNet(FIG125, v), n = fig125(v.A, v.B, v.x); const load = (m: number) => { const [A, B, x] = [bit(m, 2), bit(m, 1), bit(m, 0)]; tl.commit({ A, B, x }); };
  useDemo(demo, () => { tl.load({ A: 1, B: 1, x: 0 }); });
  return <Sim id="c1.seq" legend={['data', 'clock']} now={{ k: 'c1.seq.now', v: { s: `${v.A}${v.B}`, x: v.x, y: o.y, n: `${n.A}${n.B}` } }} phase={phaseOf(tl)} time={<TimeBar tl={tl} stepLabel={t('time.clock')} />} presets={[{ label: 'AB = 00, x = 1', run: () => tl.load({ A: 0, B: 0, x: 1 }) }, { label: 'AB = 11, x = 0', run: () => tl.load({ A: 1, B: 1, x: 0 }) }]}
    table={<Table caption={t('c1.seq.tab')} head={['A', 'B', 'x', 'A(t+1)', 'B(t+1)', 'y']} split={3} cur={v.A * 4 + v.B * 2 + v.x} onPick={load} rows={Array.from({ length: 8 }, (_, m) => { const e = fig125(bit(m, 2), bit(m, 1), bit(m, 0)); return [bit(m, 2), bit(m, 1), bit(m, 0), e.A, e.B, e.y]; })} />}>
    <Net net={FIG125} vals={v} onFlip={(k) => k === 'x' && tl.commit({ ...v, x: not(v.x) })} fixed={['A', 'B']} ff={[{ out: 'DA', q: 'A' }, { out: 'DB', q: 'B' }]} label={t('c1.seq.title')} /><p className="pulse">DA = Ax + Bx<br />DB = A'x<br />y = Ax' + Bx'</p>
  </Sim>;
}
const MAP: Record<string, (d: DemoRef) => React.ReactNode> = { blocks: (d) => <Blocks demo={d} />, gates: (d) => <Gates demo={d} />, function: (d) => <Func demo={d} />, identities: (d) => <Ident demo={d} />, kmap: (d) => <KMap demo={d} />, adder: (d) => <Adder demo={d} />, flipflops: (d) => <Flops demo={d} />, sequential: (d) => <Seq demo={d} /> };
export default function Ch1({ slug }: { slug: string }) { return MAP[slug] ? <FilmPage ch={1} slug={slug} films={LESSON1} sheet={[...SHEET1, ...SHEET2]} sim={MAP[slug]} /> : null; }
