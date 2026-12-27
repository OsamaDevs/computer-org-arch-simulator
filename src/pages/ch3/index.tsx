import { useState } from 'react';
import { bin, bit, hex, mask, type Bit } from '../../engine/bits';
import { ascii, bcd, columns, convert, dec1, dec2, divisions, enc1, enc2, fromGroups, ones, subtract, toGroups, toValue, twos, validIn, weights, type Base } from '../../engine/data';
import { complementOwn, convertOwn, signedOwn, subtractOwn } from '../../engine/own';
import { Txt, useI18n, type Key, type Msg } from '../../i18n';
import { BitRow, Field, Frame, Row, Seg, Sim, Table, useDemo, type DemoRef } from '../../ui/kit';
import { FilmPage } from '../lesson/Film';
import { LESSON3 } from '../../engine/lessons/ch3';
import { SHEET1 } from '../../engine/sheets/sheet1';
import { SHEET2 } from '../../engine/sheets/sheet2';
import { SHEET3 } from '../../engine/sheets/sheet3';
import { Tap, Text } from '../../ui/svg';
import { useOwn } from '../lesson/Own';
import { phaseOf, TimeBar, useTimeline } from '../../ui/time';

/** Every page can show the case of the prediction. */
interface D { demo?: DemoRef }

const sg = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
function Pattern({ demo }: D) {
  const { t } = useI18n(); const [x, setX] = useState(0b01000001); const b = bcd(x); const Card = ({ k, v, w }: { k: Key; v: string | null; w: string }) => <div className="mean"><span>{t(k)}</span><b dir="ltr">{v ?? '—'}</b><code dir="ltr">{v === null ? '' : w}</code>{v === null && <small>{t('c3.pat.none')}</small>}</div>;
  useDemo(demo, () => { setX(0b00111100); });
  return <Sim id="c3.pat" now={[{ k: 'c3.pat.now', v: { b: bin(x, 8), n: x } }, x < 128 ? { k: 'c3.pat.a', v: { c: ascii(x) } } : { k: 'c3.pat.noa' }, b ? { k: 'c3.pat.b', v: { d: b } } : { k: 'c3.pat.nob' }]} presets={['01000001', '00110111', '01001010'].map((p) => ({ label: p, run: () => setX(parseInt(p, 2)) }))}>
    <BitRow label="" name="Pattern" value={x} n={8} onChange={setX} />
    <div className="means"><Card k="c3.pat.num" v={String(x)} w={[7, 6, 5, 4, 3, 2, 1, 0].filter((i) => bit(x, i)).map((i) => 2 ** i).join(' + ') || '0'} /><Card k="c3.pat.let" v={x < 128 ? ascii(x) : null} w={`ASCII ${x}`} /><Card k="c3.pat.bcd" v={b} w={`${bin(x >> 4, 4)} ${bin(x & 15, 4)}`} /></div></Sim>;
}
const PRE: [string, Base, Base][] = [['37', 10, 2], ['1011.101', 2, 10], ['2AF', 16, 10], ['423', 10, 16], ['9F2', 16, 2], ['1110100110', 2, 16]];
const SUB: Record<Base, string> = { 2: '₂', 8: '₈', 10: '₁₀', 16: '₁₆' };
function Bases({ demo }: D) {
  const { t } = useI18n(); const [s, setS] = useState('37'); const [f, setF] = useState<Base>(10); const [to, setTo] = useState<Base>(2); const r = convert(s, f, to); const B: Base[] = [2, 8, 10, 16]; const bs = B.map((v) => ({ v, l: t(`c3.base.${v}` as Key) }));
  const change = (nf: Base) => { setF(nf); const c = convert(s, f, nf); setS(c ?? '37'); };
  const mid = f === 2 ? s : convert(s, f, 2); const via = f !== 10 && to !== 10 && f !== to; const steps: { m: Msg; el: React.ReactNode }[] = [];
  if (to === 10 && f !== 10) steps.push({ m: { k: 'c3.base.w', v: { r: f } }, el: <Table caption={`${s} → ${r}`} head={['', `× ${f}ⁿ`, '=']} rows={[...weights(s, f).map((w) => [w.d, <span key="p">{w.v} × {f}<sup>{w.p}</sup></span>, w.part]), ['', t('c3.base.sum'), r]]} /> });
  else if (f === 10 && to !== 10 && r !== null) steps.push({ m: { k: 'c3.base.d', v: { r: to } }, el: <div className="divs"><Table caption={`${s} → ${r}`} head={[t('c3.base.div'), t('c3.base.quo'), t('c3.base.rem')]} rows={divisions(toValue(s, 10), to).map((d) => [`${d.n} / ${to}`, d.q, d.r > 9 ? `${d.r} = ${d.d}` : d.d])} /><span className="up" aria-hidden="true">↑</span></div> });
  else if (via) { if (f !== 2) steps.push({ m: { k: 'c3.base.g', v: { k: f === 16 ? 4 : 3 } }, el: <Groups g={toGroups(s, f as 8 | 16)} /> }); if (to !== 2 && mid) steps.push({ m: { k: 'c3.base.c', v: { k: to === 16 ? 4 : 3 } }, el: <Groups g={fromGroups(mid, to as 8 | 16)} down /> }); }
  const own = useOwn(convertOwn(s, f, to));
  useDemo(demo, () => { setS('11110'); setF(2); setTo(16); });
  return <Sim id="c3.base" now={!own.seen ? { k: 'c3.base.ask', v: { a: s, f, t: to } } : r === null ? { k: 'c3.base.frac' } : f === to ? { k: 'c3.base.same' } : { k: 'c3.base.now', v: { a: s, f, b: r, t: to } }} presets={PRE.map(([a, x, y]) => ({ label: `${a}${SUB[x]} → ?${SUB[y]}`, run: () => { setS(a); setF(x); setTo(y); } }))} table={<Table caption={t('c3.base.tab')} head={['Hex', 'Binary', 'Decimal']} rows={Array.from({ length: 16 }, (_, i) => [hex(i, 1), bin(i, 4), i])} />}>
    <Seg label={t('c3.base.from')} value={f} onChange={change} ltr={false} options={bs} /><Field label={t('c3.base.num')} value={s} check={(x) => validIn(x, f)} onCommit={(x) => setS(x.trim().toUpperCase())} width={280} /><p className="hint"><Txt k="c3.base.err" v={{ r: f }} terms={false} /></p><Seg label={t('c3.base.to')} value={to} onChange={setTo} ltr={false} options={bs} />
    <p className="pulse big" data-testid="answer">{s}<sub>{f}</sub> = {own.seen ? r ?? '?' : '?'}<sub>{to}</sub></p>{own.view}{own.seen && steps.map((x, i) => <section key={i} className="stepbox"><h3><Txt {...x.m} terms={false} /></h3>{x.el}</section>)}</Sim>;
}
const Groups = ({ g, down }: { g: { d: string; b: string }[]; down?: boolean }) => <div className="groups" dir="ltr">{g.map((x, i) => x.d === '.' ? <b key={i} className="pt">.</b> : <span key={i}>{down ? <><code>{x.b}</code><i>↓</i><b>{x.d}</b></> : <><b>{x.d}</b><i>↓</i><code>{x.b}</code></>}</span>)}</div>;
function Ascii({ demo }: D) {
  const { t } = useI18n(); const [c, setC] = useState(65); const ctl = c < 32 || c === 127; const letter = /[A-Za-z]/.test(ascii(c)) && ascii(c).length === 1;
  useDemo(demo, () => { setC(72); });
  return <Sim id="c3.ascii" now={[{ k: 'c3.ascii.now', v: { c: ascii(c), b: bin(c, 7), d: c, h: hex(c, 2) } }, ...(ctl ? [{ k: 'c3.ascii.ctl', v: { c: ascii(c) } } as Msg] : letter ? [{ k: 'c3.ascii.case' } as Msg] : [])]} presets={['A', 'a', '4', '$'].map((l) => ({ label: l, run: () => setC(l.charCodeAt(0)) }))}
    table={<section><h3 style={{ marginBottom: 6 }}>{t('c3.ascii.all')}</h3><div className="asc" dir="ltr">{Array.from({ length: 128 }, (_, i) => <button key={i} aria-pressed={i === c} aria-label={`${ascii(i)} ${bin(i, 7)}`} onClick={() => setC(i)}>{ascii(i)}</button>)}</div></section>}>
    <label className="field"><span>{t('c3.ascii.in')}</span><input dir="ltr" className="mono onech" data-testid="char" value={ctl || c === 32 ? '' : ascii(c)} autoCapitalize="off" autoComplete="off" onChange={(e) => { const k = e.target.value.slice(-1).charCodeAt(0); if (k >= 0 && k < 128) setC(k); }} /></label><BitRow label="" name="ASCII" value={c} n={7} onChange={setC} /><p className="glyph" dir="ltr" aria-hidden="true">{ascii(c)}</p></Sim>;
}
/** Bits in columns, most significant on the left. `carry` row sits above the numbers. */
function Columns({ n, rows, carry, upto = n, label, end }: { n: number; rows: { l: string; v: number; cut?: boolean; rule?: boolean }[]; carry?: Bit[]; upto?: number; label: string; end?: 'drop' | 'keep' }) {
  const cw = n > 7 ? 29 : 32, x0 = 344 - n * cw, X = (i: number) => x0 + (n - 1 - i) * cw + cw / 2; let y = carry ? 54 : 26; const H = y + rows.length * 38 + 2;
  return <Frame w={346} h={H} label={label} max={600}>{carry && <><Text x={6} y={26} a="start" c="sm">carry</Text>{carry.map((c, i) => i > 0 && i <= upto && (c === 1 || (i === n && !!end)) && <g key={i} className={i === upto && upto < n ? 'cnew' : ''}><text className={'big car' + (i === n && end === 'drop' ? ' gone' : '')} x={X(i)} y={26} textAnchor="middle">{c}</text>{i === n && end === 'drop' && c === 1 && <path d={`M${X(i) - 9} 28l18 -14`} stroke="var(--bad)" strokeWidth={2.5} />}</g>)}{upto < n && <rect className="colhi" x={X(upto) - cw / 2} y={34} width={cw} height={rows.length * 38} rx={4} />}</>}
    {rows.map((r, k) => { const yy = (y += k ? 38 : 0); return <g key={k}>{r.rule && <path d={`M${x0 - 14} ${yy - 24}H342`} stroke="var(--ink)" strokeWidth={2} />}<Text x={6} y={yy} a="start" c="ttl">{r.l}</Text>{Array.from({ length: n }, (_, i) => (!r.cut || i < upto) && <text key={i} className={'big' + (bit(r.v, i) ? ' one' : '')} x={X(i)} y={yy} textAnchor="middle">{bit(r.v, i)}</text>)}</g>; })}</Frame>;
}
function Complement({ demo }: D) {
  const { t } = useI18n(); const [n, setN] = useState(8); const [x, setX] = useState(0b00001110); const o = ones(x, n), w = twos(x, n); const c = columns(o, 1, n); const len = c.carry.slice(1).filter(Boolean).length;
  const own = useOwn(complementOwn(x, n));
  useDemo(demo, () => { setN(4); setX(0); });
  return <Sim id="c3.comp" now={!own.seen ? { k: 'c3.comp.ask' } : [{ k: 'c3.comp.now', v: { x: bin(x, n), o: bin(o, n), t: bin(w, n) } }, ...(len ? [{ k: 'c3.comp.car', v: { n: len } } as Msg] : [])]} presets={['1000011', '1010100', '1101111'].map((p) => ({ label: p, run: () => { setN(7); setX(parseInt(p, 2)); } }))}>
    <Seg label={t('c3.bits')} value={n} onChange={(k) => { setN(k); setX(x & mask(k)); }} options={[4, 7, 8].map((v) => ({ v, l: v }))} /><BitRow label="X" name="X" value={x} n={n} onChange={setX} />
    {own.view}{own.seen && <Columns n={n} label={t('c3.comp.title')} carry={c.carry} rows={[{ l: 'X', v: x }, { l: '1’s', v: o }, { l: '+ 1', v: 1 }, { l: '2’s', v: w, rule: true }]} />}</Sim>;
}
function Subtract({ demo }: D) {
  const { t } = useI18n(); const [x, setX] = useState(0b1010100), [y, setY] = useState(0b1000011); const n = 7; const r = subtract(x, y, n); const txt = bin(r.magnitude, n);
  const own = useOwn(subtractOwn(x, y, n));
  useDemo(demo, () => { setX(67); setY(70); });
  return <Sim id="c3.sub" now={!own.seen ? { k: 'c3.sub.ask' } : [y === 0 ? { k: 'c3.sub.zero', v: { r: txt } } : r.end ? { k: 'c3.sub.yes', v: { r: txt } } : { k: 'c3.sub.no', v: { s: bin(r.value, n), r: txt } }, { k: 'c3.sub.dec', v: { x, y, r: r.neg ? `−${r.magnitude}` : r.magnitude } }]} presets={[{ label: '1010100 − 1000011', run: () => { setX(84); setY(67); } }, { label: '1000011 − 1010100', run: () => { setX(67); setY(84); } }]}>
    <BitRow label="X" name="X" value={x} n={n} onChange={setX} /><BitRow label="Y" name="Y" value={y} n={n} onChange={setY} />
    {own.view}{own.seen && <><Columns n={n} label={t('c3.sub.title')} carry={r.carry} end={r.end && y ? 'drop' : 'keep'} rows={[{ l: 'X', v: x }, { l: "+ Y' + 1", v: r.comp }, { l: 'Sum', v: r.value, rule: true }, ...(r.neg ? [{ l: '− 2’s', v: r.magnitude }] : [])]} />
    <p className="pulse" data-testid="answer">X − Y = {r.neg ? '−' : ''}{txt}</p></>}</Sim>;
}
function Signed({ demo }: D) {
  const { t } = useI18n(); const [v, setV] = useState(-14); const [w, setW] = useState(0b1110); const o = enc1(v, 8), c = enc2(v, 8); const P = (i: number, r: number) => { const a = ((i / 16) * 360 - 90) * Math.PI / 180; return [170 + r * Math.cos(a), 170 + r * Math.sin(a)]; };
  const own = useOwn(signedOwn(v));
  useDemo(demo, () => { setV(-1); setW(15); });
  return <Sim id="c3.sign" now={[!own.seen ? { k: 'c3.sign.ask', v: { v: sg(v) } } : v < 0 ? { k: 'c3.sign.now-', v: { v: sg(v), p: bin(-v, 8), o: bin(o, 8), t: bin(c, 8) } } : { k: 'c3.sign.now+', v: { v: sg(v), b: bin(v, 8) } }, { k: 'c3.sign.w', v: { b: bin(w, 4), a: w === 15 ? '−0' : sg(dec1(w, 4)), c: sg(dec2(w, 4)) } }]} presets={[{ label: '+14', run: () => setV(14) }, { label: '−14', run: () => setV(-14) }, { label: '−1', run: () => { setV(-1); setW(15); } }]}
    table={<section><h3 style={{ marginBottom: 6 }}>{t('c3.sign.wheel')}</h3><Frame w={340} h={340} label={t('c3.sign.wheel')} max={400}><circle cx={170} cy={170} r={86} fill="none" stroke="var(--line)" strokeWidth={2} /><path d="M170 60V280" stroke="var(--off)" strokeDasharray="4 5" transform="rotate(-11.25 170 170)" /><Text x={226} y={158} c="ttl">+</Text><Text x={112} y={158} c="ttl">−</Text>{Array.from({ length: 16 }, (_, i) => { const [a, b] = P(i, 134), [d, e] = P(i, 86); return <Tap key={i} on={i === w} label={`${bin(i, 4)} = ${dec2(i, 4)}`} run={() => setW(i)}><circle className={'wh' + (i === w ? ' on' : '') + (i > 7 ? ' neg' : '')} cx={a} cy={b} r={25} /><text x={a} y={b - 2} textAnchor="middle" className={'ttl' + (i === w ? ' inv' : '')}>{bin(i, 4)}</text><text x={a} y={b + 14} textAnchor="middle" className={i === w ? 'inv' : ''}>{sg(dec2(i, 4)).replace('+0', '0')}</text><circle cx={d} cy={e} r={i === w ? 6 : 3} fill={i === w ? 'var(--data)' : 'var(--off)'} /></Tap>; })}</Frame></section>}>
    <Row><button className="btn" onClick={() => setV(Math.max(-127, v - 1))} aria-label="− 1">−</button><Field label={t('c3.sign.num')} value={String(v)} check={(s) => /^[+-]?\d{1,3}$/.test(s.trim()) && Math.abs(+s) < 128} onCommit={(s) => setV(+s || 0)} width={100} /><button className="btn" onClick={() => setV(Math.min(127, v + 1))} aria-label="+ 1">+</button><button className="btn" onClick={() => setV(-v || 0)}>±</button></Row>
    {own.view}{own.seen && <><p className="lab"><Txt k="c3.sign.1" terms={false} /></p><BitRow label="" name="1’s" value={o} n={8} mark={(i) => (i === 7 ? 'sign' : undefined)} /><p className="lab"><Txt k="c3.sign.2" terms={false} /></p><BitRow label="" name="2’s" value={c} n={8} mark={(i) => (i === 7 ? 'sign' : undefined)} /><p className="hint">{t('c3.sign.mark')}</p></>}</Sim>;
}
function Addition({ demo }: D) {
  const { t } = useI18n(); type S = { x: number; y: number; k: number }; const tl = useTimeline<S>({ x: 6, y: 13, k: 0 }, (s) => ({ ...s, k: s.k + 1 }), (s) => s.k >= 8); const { x, y, k } = tl.s; const a = enc2(x, 8), b = enc2(y, 8), r = columns(a, b, 8); const go = (p: number, q: number) => tl.load({ x: p, y: q, k: 0 }); const i = k - 1; const done = k === 8; const ok = (s: string) => /^[+-]?\d{1,3}$/.test(s.trim()) && +s >= -128 && +s <= 127; const fits = x + y >= -128 && x + y <= 127;
  useDemo(demo, () => { go(-6, -13); });
  return <Sim id="c3.add" now={k === 0 ? { k: 'c3.add.0' } : [{ k: 'c3.add.k', v: { i, c: r.carry[i], x: bit(a, i), y: bit(b, i), t: bin(r.carry[i] + bit(a, i) + bit(b, i), 2), s: r.sum[i], o: r.carry[i + 1] } }, ...(done ? [{ k: 'c3.add.done', v: { b: bin(r.value, 8), r: sg(dec2(r.value, 8)) } } as Msg, ...(r.end ? [{ k: 'c3.add.drop' } as Msg] : []), ...(fits ? [] : [{ k: 'c3.add.big', v: { r: sg(x + y) } } as Msg])] : [])]} phase={phaseOf(tl)} time={<TimeBar tl={tl} />} presets={([[6, 13], [-6, 13], [6, -13], [-6, -13]] as const).map(([p, q]) => ({ label: `(${sg(p)}) + (${sg(q)})`, run: () => go(p, q) }))}>
    <Row><Field label="X" value={String(x)} check={ok} onCommit={(s) => go(+s, y)} width={90} /><Field label="Y" value={String(y)} check={ok} onCommit={(s) => go(x, +s)} width={90} /></Row>
    <Columns n={8} upto={k} label={t('c3.add.title')} carry={r.carry} end="drop" rows={[{ l: sg(x), v: a }, { l: `+ (${sg(y)})`, v: b }, { l: done ? sg(dec2(r.value, 8)) : '=', v: r.value, rule: true, cut: true }]} /></Sim>;
}
const MAP: Record<string, (d: DemoRef) => React.ReactNode> = { patterns: (d) => <Pattern demo={d} />, bases: (d) => <Bases demo={d} />, ascii: (d) => <Ascii demo={d} />, complements: (d) => <Complement demo={d} />, subtraction: (d) => <Subtract demo={d} />, signed: (d) => <Signed demo={d} />, addition: (d) => <Addition demo={d} /> };
export default function Ch3({ slug }: { slug: string }) { return MAP[slug] ? <FilmPage ch={3} slug={slug} films={LESSON3} sheet={[...SHEET1, ...SHEET2, ...SHEET3]} sim={MAP[slug]} /> : null; }
