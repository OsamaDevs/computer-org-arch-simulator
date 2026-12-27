import { useState } from 'react';
import { LESSON7 } from '../../engine/lessons/ch7';
import { holds, opp, OPS, opposite } from '../../engine/mips/branch';
import { h32, jumpTarget } from '../../engine/mips/isa';
import type { Session } from '../../engine/mips/session';
import { Txt, useI18n, type Key } from '../../i18n';
import { SHEET4 } from '../../engine/sheets/sheet4';
import { Field, Frame, Row, Seg, Sim, SimHead, Table, useDemo, type DemoRef } from '../../ui/kit';
import { Box, Text, Wire } from '../../ui/svg';
import { Picker } from '../ch6';
import { wrongReturn } from '../../engine/mips/calls';
import { FilmPage } from '../lesson/Film';
import { Lesson } from '../mips/Lesson';
import { PROGRAMS } from '../mips/programs';

type D = { demo?: DemoRef };
const int = (s: string) => /^-?\d{1,4}$/.test(s.trim());
/** Which branch skips the body? The assembly tests the opposite of the C condition. */
function Opposite({ demo }: D) {
  const { t } = useI18n(); const [i, setI] = useState(0); const [a, setA] = useState('3'); const [b, setB] = useState('4'); useDemo(demo, () => { setI(2); setA('5'); setB('5'); }); const o = OPS[i], x = int(a) ? +a : 0, y = int(b) ? +b : 0, run = holds(o, x, y), br = opposite(o);
  return <section className="panel opposite" data-testid="opposite"><h3><Txt k="c7.opp.t" terms={false} /></h3><p><Txt k="c7.opp.w" terms={false} /></p>
    <div className="oppgrid"><Table caption={t('c7.opp.cap')} head={[t('c7.opp.c'), t('c7.opp.not'), t('c7.opp.br')]} rows={OPS.map((q) => [`a ${q} b`, `a ${opp(q)} b`, opposite(q)])} cur={i} onPick={setI} />
      <div><Row><Field label="a" value={a} check={int} onCommit={setA} width={90} /><Field label="b" value={b} check={int} onCommit={setB} width={90} /></Row>
        <pre className="oppcode" dir="ltr"><span className={run ? '' : 'on'}>{`      ${br}  $s0, $s1, Skip`}</span><span className={run ? 'on' : 'gone'}>{`      ${t('c7.opp.body')}`}</span><span className={run ? '' : 'on'}>Skip:</span></pre>
        <p role="status" aria-live="polite" data-testid="opp-say"><Txt k={run ? 'c7.opp.run' : 'c7.opp.skip'} v={{ a: x, b: y, c: `a ${o} b`, i: br }} terms={false} /></p></div></div></section>;
}
const If = ({ demo }: D) => <><Opposite demo={demo} /><Picker id="c7.if" groups={[{ l: 'c6.slides', items: [['if', 'if'], ['ifelse', 'if-else']] }, { l: 'c6.more', items: [['ifelse2', 'if-else, bne']] }, { l: 'c6.sheet4', items: [['s4if', 'i++ / j--']] }]} /></>;
const Loops = ({ demo }: D) => <Picker id="c7.loop" demo={demo} show="for" groups={[{ l: 'c6.slides', items: [['loop', 'Loop: g = g + A[i]'], ['while', 'while'], ['dowhile', 'do-while'], ['for', 'for']] }, { l: 'c6.more', items: [['trace', 'while (a < b): trace']] }, { l: 'c6.sheet4', items: [['s4abs', 'A[i] = |A[i]|'], ['s4sq', 'B[i] = A[i]²'], ['s4q2', 'Q2: trace $s4']] }]} />;
function Compare({ demo }: D) {
  const { t } = useI18n(); const [p, setP] = useState('blt'); useDemo(demo, () => setP('slt')); const items = ['blt', 'ble', 'bgt', 'bge', 'slt', 'slti'];
  return <article className="sim" data-sim="c7.cmp"><SimHead id="c7.cmp" />
    <div className="chips" dir="ltr" style={{ marginBottom: 14 }}>{items.map((k) => <button key={k} className="chip mono" data-testid="preset" aria-pressed={k === p} onClick={() => setP(k)}>{k}</button>)}</div>
    <Lesson key={p} p={PROGRAMS[p.length === 3 && p !== 'slt' ? 'b' + p : p]}>{(m) => { const two = m.view.stmts.filter((s) => s.parts === 2); return two.length > 0 && <Table caption={t('c7.cmp.exp')} head={[t('c7.cmp.src'), t('c7.cmp.real')]} rows={two.map((s) => [s.part === 1 ? s.source.replace(/#.*/, '').replace(/\s+/g, ' ').trim() : '', s.text])} cur={two.indexOf(m.view.last?.stmt as never)} />; }}</Lesson>
    {(p === 'bgt' || p === 'bge') && <p className="note" style={{ marginTop: 14 }}><b>{t('sim.note')}</b> <Txt k="n.bgt" /></p>}</article>;
}
const SEG = ['stack', 'heap', 'static', 'text', 'res'] as const;
function Layout({ demo }: D) {
  const { t } = useI18n(); const [s, setS] = useState<(typeof SEG)[number] | 'gp'>('gp'); const [off, setOff] = useState(0x20); useDemo(demo, () => { setOff(0x20); setS('gp'); }); const gp = 0x10008000; const o = (off < 0 ? '-' : '') + '0x' + Math.abs(off).toString(16); const y = { stack: 30, free: 78, heap: 128, static: 178, text: 236, res: 290 }; const at = 214 - ((off + 32768) / 65536) * 30;
  const seg = (id: (typeof SEG)[number], yy: number, h: number, a: string, adr: string) => <g role="button" tabIndex={0} aria-pressed={s === id} aria-label={t(`c7.layout.${id}` as Key)} className="tapg" onClick={() => setS(id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setS(id); } }}><Box x={112} y={yy} w={134} h={h} title={a} on={s === id} k="address" /><Text x={106} y={yy + h - 1} a="end" c="sm">{adr}</Text></g>;
  const parse = (x: string) => { const m = /^(-?)(0x[0-9a-f]+|\d+)$/i.exec(x.trim()); return m ? (m[1] ? -1 : 1) * Number(m[2]) : NaN; };
  return <Sim id="c7.layout" phase={s === 'gp' ? 'result' : 'about'} now={s === 'gp' ? { k: 'c7.layout.gp', v: { o, d: off, a: h32(gp + off) } } : { k: `c7.layout.${s}` as Key }} notes={['n.layout']} legend={['address']}
    presets={[{ label: 'lw $v0, 0x20($gp)', run: () => { setOff(0x20); setS('gp'); } }, { label: '-0x8000($gp)', run: () => { setOff(-0x8000); setS('gp'); } }, { label: '0x7fff($gp)', run: () => { setOff(0x7fff); setS('gp'); } }]}
    table={<Table caption={t('c7.layout.map')} head={['', t('mp.addr')]} rows={[['Stack', '0x7FFFFFFF ↓'], ['Dynamic data (heap)', '↑'], ['Static data', '0x10000000'], ['Text', '0x00400000'], ['Reserved', '0x00000000']]} cur={SEG.indexOf(s as never)} onPick={(i) => setS(SEG[i])} />}
    extra={<section className="panel"><h3><Txt k="c7.layout.try" terms={false} /></h3><Lesson p={PROGRAMS.gp} /></section>}>
    <Frame w={336} h={340} label={t('c7.layout.title')} max={500}>
      <Text x={106} y={40} a="end" c="sm">0x7FFFFFFF</Text>{seg('stack', y.stack, 48, 'Stack', '')}<rect x={112} y={y.free} width={134} height={50} className="gapm" /><Wire k="address" v p={[[150, 80], [150, 98]]} arrow /><Wire k="address" v p={[[208, 126], [208, 108]]} arrow />{seg('heap', y.heap, 50, 'Dynamic (heap)', '')}{seg('static', y.static, 58, 'Static data', '0x10000000')}{seg('text', y.text, 54, 'Text', '0x00400000')}{seg('res', y.res, 40, 'Reserved', '0x00000000')}
      <path d="M250 184h8v30h-8" className="arc" style={{ fill: 'none', stroke: 'var(--address)', strokeWidth: 2 }} /><Text x={262} y={190} a="start" c="sm">$gp</Text><Text x={262} y={205} a="start" c="sm">±32 KB</Text><g className="pin"><circle cx={250} cy={at} r={5} fill="var(--address)" /></g>
    </Frame>
    <Row><Field label={t('c7.layout.off')} value={o} check={(x) => { const n = parse(x); return n >= -32768 && n <= 32767; }} onCommit={(x) => { setOff(parse(x)); setS('gp'); }} width={120} /><label className="field"><span>{h32(gp + off)}</span><input type="range" min={-32768} max={32764} step={4} value={off} aria-label={t('c7.layout.off')} onChange={(e) => { setOff(+e.target.value); setS('gp'); }} /></label></Row>
  </Sim>;
}
function Fn({ demo }: D) {
  const { t } = useI18n(); const [f, setF] = useState('10000f'); const v = parseInt(f, 16);
  return <Picker id="c7.fn" demo={demo} show="swap" groups={[{ l: 'c6.slides', items: [['swap', 'swap(v, 1)']] }, { l: 'c6.sheet4', items: [['s4sum', 'sumArray(A, 5)'], ['s4count', 'countOccurrences(A, 8, 3)']] }]}>{() => <section className="panel" style={{ marginTop: 16 }}><h3>{t('c7.fn.jump')}</h3><Row><Field label={t('c7.fn.field')} value={f} check={(s) => /^[0-9a-f]{1,7}$/i.test(s) && parseInt(s, 16) < 2 ** 26} onCommit={setF} width={130} /><p className="mono ltr" data-testid="jump">0x{v.toString(16)} &lt;&lt; 2 = {h32(jumpTarget(0x400000, v))}</p></Row></section>}</Picker>;
}
const Stack = ({ demo }: D) => <Picker id="c7.stack" demo={demo} show="stack" groups={[{ l: 'c6.slides', items: [['stack', 'push, pop']] }, { l: 'c6.sheet4', items: [['s4leaf', 'leaf(g, h, i, j)']] }]} />;
const BAD = (s: Session) => !!wrongReturn(s, 'sumSquare');
function Nested({ demo }: D) {
  const { t } = useI18n(); const [k, setK] = useState<'sq' | 'dbl' | 'plus'>('sq'); const [save, setSave] = useState(1); const [again, setAgain] = useState(1); const p = k === 'dbl' ? 's4double' : k === 'plus' ? (again ? 'plus' : 'plusBad') : save ? 'nested' : 'nestedBad'; useDemo(demo, () => { setK('sq'); setSave(0); });
  const chip = (v: typeof k, l: string) => <button className="chip mono" data-testid="preset" aria-pressed={k === v} onClick={() => setK(v)}>{l}</button>;
  return <article className="sim" data-sim="c7.nested"><SimHead id="c7.nested" />
    <Row><div className="chips" dir="ltr">{chip('sq', 'sumSquare(3, 5)')}{chip('dbl', 'doubleArray(A, 5)')}{chip('plus', 'A[i] = addFive(A[i])')}</div>{k === 'sq' && <Seg label={t('c7.nested.save')} value={save} onChange={setSave} ltr={false} options={[{ v: 1, l: t('c7.nested.yes') }, { v: 0, l: t('c7.nested.no') }]} />}{k === 'plus' && <Seg label={t('c7.nested.addr')} value={again} onChange={setAgain} ltr={false} options={[{ v: 1, l: t('c7.nested.again') }, { v: 0, l: t('c7.nested.keep') }]} />}</Row><div style={{ height: 14 }} />
    <Lesson key={p} p={PROGRAMS[p]} guard={p === 'nestedBad' ? BAD : undefined} alert={(m) => { if (p === 'plusBad') return m.view.error ? <div className="stopbox" role="alert" data-testid="wrong-address"><p><Txt k="c7.nested.astop" terms={false} /></p><button className="btn primary" onClick={() => setAgain(1)} data-testid="fix">{t('c7.nested.afix')}</button></div> : null; if (p !== 'nestedBad') return null; const w = m.view.stopped && m.ses.current ? wrongReturn(m.ses.current, 'sumSquare') : null; if (w) return <div className="stopbox" role="alert" data-testid="wrong-return"><p><Txt k="c7.nested.stop" v={{ w: h32(w.want) }} terms={false} /></p><button className="btn primary" onClick={() => setSave(1)} data-testid="fix">{t('c7.nested.fix')}</button></div>; const ra = (m.view.snap?.r[31] ?? 0) >>> 0; const mult = m.ses.current?.addr('mult') ?? -1; const at = m.view.stmts.find((s) => s.text === `jal ${h32(mult)}`); return at && ra === at.addr + 4 ? <p className="err" role="status" data-testid="lost"><Txt k="c7.nested.lost" v={{ r: h32(ra) }} terms={false} /></p> : null; }} /></article>;
}
const MAP: Record<string, (d: DemoRef) => React.ReactNode> = { decisions: (d) => <If demo={d} />, loops: (d) => <Loops demo={d} />, compare: (d) => <Compare demo={d} />, 'memory-layout': (d) => <Layout demo={d} />, functions: (d) => <Fn demo={d} />, stack: (d) => <Stack demo={d} />, nested: (d) => <Nested demo={d} /> };
export default function Ch7({ slug }: { slug: string }) { return MAP[slug] ? <FilmPage ch={7} slug={slug} films={LESSON7} sheet={SHEET4} sim={MAP[slug]} /> : null; }
