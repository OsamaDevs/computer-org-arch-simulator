import { useState } from 'react';
import { h32, jumpTarget } from '../../engine/mips/isa';
import type { Session } from '../../engine/mips/session';
import { Txt, useI18n, type Key } from '../../i18n';
import { Field, Frame, Row, Seg, Sim, Table } from '../../ui/kit';
import { Box, Text, Wire } from '../../ui/svg';
import { Picker } from '../ch6';
import { wrongReturn } from '../../engine/mips/calls';
import { Lesson } from '../mips/parts';
import { PROGRAMS } from '../mips/programs';

const If = () => <Picker id="c7.if" groups={[{ l: 'c6.slides', items: [['if', 'if'], ['ifelse', 'if-else']] }, { l: 'c6.sheet4', items: [['s4if', 'i++ / j--']] }]} />;
const Loops = () => <Picker id="c7.loop" groups={[{ l: 'c6.slides', items: [['loop', 'Loop: g = g + A[i]'], ['while', 'while'], ['dowhile', 'do-while'], ['for', 'for']] }, { l: 'c6.sheet4', items: [['s4abs', 'A[i] = |A[i]|'], ['s4sq', 'B[i] = A[i]²'], ['s4q2', 'Q2: trace $s4']] }]} />;
function Compare() {
  const { t } = useI18n(); const [p, setP] = useState('blt'); const items = ['blt', 'ble', 'bgt', 'bge', 'slt', 'slti'];
  return <article className="sim" data-sim="c7.cmp"><header><h2><Txt k="c7.cmp.title" terms={false} /></h2><p className="what"><Txt k="c7.cmp.what" /></p></header>
    <div className="chips" dir="ltr" style={{ marginBottom: 14 }}>{items.map((k) => <button key={k} className="chip mono" data-testid="preset" aria-pressed={k === p} onClick={() => setP(k)}>{k}</button>)}</div>
    <Lesson key={p} p={PROGRAMS[p.length === 3 && p !== 'slt' ? 'b' + p : p]}>{(m) => { const two = m.view.stmts.filter((s) => s.parts === 2); return two.length > 0 && <Table caption={t('c7.cmp.exp')} head={[t('c7.cmp.src'), t('c7.cmp.real')]} rows={two.map((s) => [s.part === 1 ? s.source.replace(/\s+/g, ' ') : '', s.text])} cur={two.indexOf(m.view.last?.stmt as never)} />; }}</Lesson>
    {(p === 'bgt' || p === 'bge') && <p className="note" style={{ marginTop: 14 }}><b>{t('sim.note')}</b> <Txt k="n.bgt" /></p>}</article>;
}
const SEG = ['stack', 'heap', 'static', 'text', 'res'] as const;
function Layout() {
  const { t } = useI18n(); const [s, setS] = useState<(typeof SEG)[number] | 'gp'>('gp'); const [off, setOff] = useState(0x20); const gp = 0x10008000; const o = (off < 0 ? '-' : '') + '0x' + Math.abs(off).toString(16); const y = { stack: 30, free: 78, heap: 128, static: 178, text: 236, res: 290 }; const at = 214 - ((off + 32768) / 65536) * 30;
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
function Fn() {
  const { t } = useI18n(); const [f, setF] = useState('10000f'); const v = parseInt(f, 16);
  return <Picker id="c7.fn" groups={[{ l: 'c6.slides', items: [['swap', 'swap(v, 1)']] }, { l: 'c6.sheet4', items: [['s4sum', 'sumArray(A, 5)'], ['s4count', 'countOccurrences(A, 8, 3)']] }]}>{() => <section className="panel" style={{ marginTop: 16 }}><h3>{t('c7.fn.jump')}</h3><Row><Field label={t('c7.fn.field')} value={f} check={(s) => /^[0-9a-f]{1,7}$/i.test(s) && parseInt(s, 16) < 2 ** 26} onCommit={setF} width={130} /><p className="mono ltr" data-testid="jump">0x{v.toString(16)} &lt;&lt; 2 = {h32(jumpTarget(0x400000, v))}</p></Row></section>}</Picker>;
}
const Stack = () => <Picker id="c7.stack" groups={[{ l: 'c6.slides', items: [['stack', 'push, pop']] }, { l: 'c6.sheet4', items: [['s4leaf', 'leaf(g, h, i, j)']] }]} />;
const BAD = (s: Session) => !!wrongReturn(s, 'sumSquare');
function Nested() {
  const { t } = useI18n(); const [k, setK] = useState<'sq' | 'dbl'>('sq'); const [save, setSave] = useState(1); const p = k === 'dbl' ? 's4double' : save ? 'nested' : 'nestedBad';
  return <article className="sim" data-sim="c7.nested"><header><h2><Txt k="c7.nested.title" terms={false} /></h2><p className="what"><Txt k="c7.nested.what" /></p></header>
    <Row><div className="chips" dir="ltr"><button className="chip mono" data-testid="preset" aria-pressed={k === 'sq'} onClick={() => setK('sq')}>sumSquare(3, 5)</button><button className="chip mono" data-testid="preset" aria-pressed={k === 'dbl'} onClick={() => setK('dbl')}>doubleArray(A, 5)</button></div>{k === 'sq' && <Seg label={t('c7.nested.save')} value={save} onChange={setSave} ltr={false} options={[{ v: 1, l: t('c7.nested.yes') }, { v: 0, l: t('c7.nested.no') }]} />}</Row><div style={{ height: 14 }} />
    <Lesson key={p} p={PROGRAMS[p]} guard={p === 'nestedBad' ? BAD : undefined} alert={(m) => { if (p !== 'nestedBad') return null; const w = m.view.stopped && m.ses.current ? wrongReturn(m.ses.current, 'sumSquare') : null; if (w) return <div className="stopbox" role="alert" data-testid="wrong-return"><p><Txt k="c7.nested.stop" v={{ w: h32(w.want) }} terms={false} /></p><button className="btn primary" onClick={() => setSave(1)} data-testid="fix">{t('c7.nested.fix')}</button></div>; const ra = (m.view.snap?.r[31] ?? 0) >>> 0; const mult = m.ses.current?.addr('mult') ?? -1; const at = m.view.stmts.find((s) => s.text === `jal ${h32(mult)}`); return at && ra === at.addr + 4 ? <p className="err" role="status" data-testid="lost"><Txt k="c7.nested.lost" v={{ r: h32(ra) }} terms={false} /></p> : null; }} /></article>;
}
const MAP: Record<string, () => React.ReactNode> = { decisions: () => <If />, loops: () => <Loops />, compare: () => <Compare />, 'memory-layout': () => <Layout />, functions: () => <Fn />, stack: () => <Stack />, nested: () => <Nested /> };
export default function Ch7({ slug }: { slug: string }) { return MAP[slug]?.() ?? null; }
