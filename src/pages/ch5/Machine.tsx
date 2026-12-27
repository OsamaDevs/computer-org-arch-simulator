import { useEffect, useRef, useState } from 'react';
import { assemble, clock, keyPress, newCpu, pulse, type Cpu, type Pulse } from '../../engine/basic';
import { bin, hex } from '../../engine/bits';
import { conds } from '../../engine/slow';
import { rowCells, rowOf, type Col } from '../../engine/trace';
import { judge } from '../../engine/sheets/check';
import { working } from '../../engine/working';
import { Txt, useI18n, type Key, type Msg } from '../../i18n';
import { load, save } from '../../store';
import { Icon } from '../../ui/icons';
import { Field, Legend, Row, Seg, SimHead, useNarrow } from '../../ui/kit';
import { phaseOf, TimeBar, useTimeline } from '../../ui/time';
import { Datapath } from './Datapath';
import { FIRST, fmt, INTERRUPT, mnemonic, PRINT, PROGS, type Base, type Prog } from './data';
import { Flow } from './Flow';
import { Trace, type Seen } from './Trace';
import { Work } from './Work';

interface St { c: Cpu; prev: Cpu | null; p: Pulse | null; msg: Msg[]; /** Every pulse of the last Full instruction: state before, state after, pulse. */ log?: [Cpu, Cpu, Pulse][]; /** Finished instructions, one row each. */ rows: Seen[]; /** State at the start of the running instruction. */ from: Cpu; first: Cpu }
const fresh = (g: Pick<Prog, 'src' | 'pc' | 'ac' | 'e' | 'o'>): St => { const c = newCpu({ PC: g.pc, AC: g.ac, E: g.e, ...g.o }, assemble(g.src, g.pc).words); return { c, prev: null, p: null, msg: [{ k: 'm.start' }], rows: [], from: c, first: c }; };
const next = (s: St): St => { const p = pulse(s.c), c = clock(s.c), from = s.c.SC === 0 ? s.c : s.from; return { c, prev: s.c, p, msg: [], from, first: s.first, rows: p && (c.SC === 0 || !c.S) ? [...s.rows, rowOf(from, c)] : s.rows }; };
/** Runs until SC is 0 again. */
const whole = (s: St): St => { const log: NonNullable<St['log']> = []; do { const n = next(s); if (n.p) log.push([s.c, n.c, n.p]); s = n; } while (s.c.S && s.c.SC !== 0); return { ...s, log }; };

/** Sentence for the pulse that just ran, from the real before and after states. */
export function describe(a: Cpu, b: Cpu, p: Pulse | null, base: Base): Msg[] {
  const f = (v: number, bits: number) => fmt(v, bits, base);
  if (!p) return [{ k: 'm.halted' }, ...(b.busy ? [{ k: 'm.dev', v: { n: b.busy } } as Msg] : [])];
  const w = { pc: f(b.PC, 12), ar: f(b.AR, 12), ir: `${hex(b.IR, 4)} (${mnemonic(b.IR, base)})`, dr: f(b.DR, 16), ac: f(b.AC, 16), tr: f(b.TR, 16), e: b.E, i: b.I, n: p.name };
  const out: Msg[] = [];
  const say = (k: Key, v: Record<string, string | number> = {}) => out.push({ k, v: { ...w, ...v } });
  switch (p.box) {
    case 'decode': say('m.decode', { op: bin(b.D ?? 0, 3), d: b.D ?? 0 }); break;
    case 'ind': say('m.ind', { old: f(a.AR, 12) }); break;
    case 'mem': {
      const D = p.D!, T = p.T;
      if (T === 4 && (D < 3 || D === 6)) say('m.read');
      else if (D < 3) say(`m.${p.name}` as Key, { old: f(a.AC, 16) });
      else if (D === 5) say(T === 4 ? 'm.BSA4' : 'm.BSA5', { old: f(a.AR, 12) });
      else if (D === 6) say(T === 5 ? 'm.ISZ5' : p.skip ? 'm.ISZ6z' : 'm.ISZ6', { old: f(a.DR, 16) });
      else say(`m.${p.name}` as Key); break;
    }
    case 'reg': case 'io': if (p.skip !== undefined) say(p.skip ? 'm.skip' : 'm.noskip'); else if (['HLT', 'INP', 'OUT', 'ION', 'IOF'].includes(p.name)) say(`m.${p.name}` as Key); else say('m.reg'); break;
    default: say(`m.${p.box}` as Key);
  }
  if (p.setR) say('m.setR');
  return out;
}
const Lamps = ({ title, items, next }: { title: string; items: [string, boolean][]; next?: string }) => <section className="lamps"><h3>{title}</h3><div>{items.map(([l, on]) => <span key={l} className={'lamp' + (on ? ' on' : l === next ? ' nx' : '')}>{l}</span>)}</div></section>;

type Tab = 'mc' | 'tr' | 'fl' | 'mem' | 'pr'; type Extra = 'flow' | 'time' | 'ff'; const TABS: Tab[] = ['mc', 'tr', 'fl', 'mem', 'pr'];
const GROUPS: [Key, Prog[]][] = [['m.g.start', [FIRST]], ['m.g.sheet', PROGS.slice(0, 3)], ['m.g.slides', [INTERRUPT, ...PROGS.slice(3)]]]; const IOGROUPS: [Key, Prog[]][] = [['m.g.slides', [INTERRUPT]], ['m.g.start', [PRINT]]];
/** A key arrives while interrupts are off: the flag rises and the program goes on. */
const QUIET: Prog = { id: 'm.p0', src: '010: INC\n011: BUN 010', pc: 0x10, ac: 0, e: 0, o: { FGI: 0, FGO: 0 } };

export function Machine({ io, demo }: { io?: boolean; demo?: { current: (() => void) | null } }) {
  const { t } = useI18n(); const phone = useNarrow('(max-width: 960px)');
  const first = io ? INTERRUPT : FIRST; const mem = io ? 'show.io' : 'show';
  const [base, setBase] = useState<Base>(first.base ?? 'hex'); const [tab, setTab] = useState<Tab>('mc'); const [name, setName] = useState<string | null>(first.id);
  const [show, setShow] = useState<Extra[]>(() => (load(mem) ?? (io ? 'ff' : '')).split(',').filter(Boolean) as Extra[]); const flip = (x: Extra) => { const l = show.includes(x) ? show.filter((q) => q !== x) : [...show, x]; setShow(l); save(mem, l.join(',')); };
  const F = (v: number, b: number) => fmt(v, b, base);
  const tl = useTimeline<St>(fresh(first), next, (s) => !s.c.S && !s.c.busy);
  const { c, prev, p, log, rows } = tl.s;
  const msgs = tl.s.msg.length ? tl.s.msg : describe(prev!, c, p, base);
  const [src, setSrc] = useState(first.src); const [pc, setPc] = useState(hex(first.pc, 3)); const [ac, setAc] = useState(hex(first.ac, 4)); const [e, setE] = useState<0 | 1>(first.e);
  const err = assemble(src, parseInt(pc, 16) || 0).error;
  const choose = (g: Prog) => { setSrc(g.src); setPc(hex(g.pc, 3)); setAc(hex(g.ac, 4)); setE(g.e); setBase(g.base ?? 'hex'); setSlide(g.base === 'dec'); setName(g.id); tl.load(fresh(g)); };
  const full = () => tl.commit(whole(tl.s), true);
  const compare = (yours: Partial<Record<Col, string>>) => {
    const n = whole(tl.s), cells = rowCells(tl.s.c, n.c), l = Object.entries(yours) as [Col, string][]; const bad = l.map(([k, v]) => [k, judge(cells[k], v)] as const);
    tl.commit({ ...n, rows: [...n.rows.slice(0, -1), { ...n.rows[n.rows.length - 1], ...(l.length ? { yours, good: Object.fromEntries(bad.map(([k, x]) => [k, !x])), say: bad.flatMap(([k, x]) => (x ? [[k, x] as [Col, typeof x]] : [])) } : {}) }] }, true);
  };
  const [bin2, setBin2] = useState(false); const np = pulse(c); const T = p ? p.T : -1;
  const [key, setKey] = useState('A'); const [slide, setSlide] = useState(first.base === 'dec');
  const pressed = (s: St, code: number): St => { const n = keyPress(s.c, code); return { ...s, c: n, prev: s.c, p: null, log: undefined, from: s.c.SC === 0 ? n : s.from, msg: [{ k: 'm.key', v: { v: F(n.INPR, 8) } }] }; };
  const press = () => { if (c.FGI || !key) return; tl.commit(pressed(tl.s, key.charCodeAt(0)), true); };
  useEffect(() => { if (demo) demo.current = () => { const g = io ? QUIET : FIRST; choose(g); setTab('mc'); if (io) { const s = pressed(fresh(g), 65); tl.commit(s, true); tl.commit(whole(s), true); } else tl.commit(whole(fresh(g)), true); }; });
  const id = io ? 'c5.io' : 'c5.machine'; const groups = io ? IOGROUPS : GROUPS; const cond = p ? conds(p.ctl) : '';
  const Io = <section className="panel" data-testid="io">
    <h3>{t('m.kb')}</h3><Row><label className="field"><span>{t('m.kbtype')}</span><input dir="ltr" className="mono" style={{ width: 64 }} maxLength={1} value={key} onChange={(ev) => setKey(ev.target.value)} onKeyDown={(ev) => ev.key === 'Enter' && press()} /></label><button className="btn" style={{ alignSelf: 'end' }} onClick={press} disabled={!!c.FGI || !key || key.charCodeAt(0) > 255} data-testid="key">{t('m.send')}</button></Row>
    {c.FGI === 1 && <p className="hint"><Txt k="m.kbwait" /></p>}
    <h3>{t('m.printer')}</h3><p><Txt k={c.FGO ? 'm.ready' : c.busy ? 'm.printing' : 'm.idle'} />{c.busy > 0 && <> <Txt k="m.dev" v={{ n: c.busy }} /></>}</p><div className="paper" role="group" aria-label={t('m.paper')}>{c.paper || ' '}</div>
  </section>;
  const has = (x: Tab) => !phone || tab === x; const panel = (x: Tab) => (phone ? { role: 'tabpanel', id: `mp-${x}`, 'aria-labelledby': `mt-${x}` } : {});
  const Shows = <div className="seg shows" role="group" aria-label={t('m.show')}><span className="seglabel">{t('m.show')}</span><span className="segbtns">{((phone ? ['time', 'ff'] : ['flow', 'time', 'ff']) as Extra[]).map((x) => <button key={x} type="button" aria-pressed={show.includes(x)} data-testid={`show-${x}`} onClick={() => flip(x)}>{t(`m.s.${x}`)}</button>)}</span></div>;
  const Lights = <>{show.includes('time') && <><Lamps title={t('m.timing')} next={np ? 'T' + np.T : undefined} items={Array.from({ length: 16 }, (_, i) => ['T' + i, i === T])} />
    <p data-testid="sc"><code className="ltr">SC = {bin(c.SC, 4)}</code> <Txt {...(!c.S ? { k: 'm.scend' } : p ? { k: 'm.sc', v: { p: 'T' + p.T, n: c.SC } } : { k: 'm.sc0', v: { n: c.SC } })} terms={false} /></p>
    <Lamps title={t('m.dec')} items={Array.from({ length: 8 }, (_, i) => ['D' + i, i === (p?.D ?? c.D)])} /></>}
    {show.includes('ff') && <Lamps title={t('m.ff')} items={(['I', 'S', 'E', 'R', 'IEN', 'FGI', 'FGO'] as const).map((f) => [`${f}=${c[f]}`, !!c[f]])} />}</>;
  const Prog = <details open className="panel"><summary>{t('m.prog')}</summary><p className="hint"><Txt k="m.proghelp" terms={false} /></p><textarea aria-label={t('m.prog')} spellCheck={false} value={src} onChange={(ev) => setSrc(ev.target.value)} />
    {err && <p className="err" role="alert"><Txt k={`m.e.${err.kind}` as Key} v={{ n: err.line }} terms={false} /></p>}
    <Row><Field label={t('m.startat')} value={pc} onCommit={setPc} check={(s) => /^[0-9a-f]{1,3}$/i.test(s)} width={90} /><Field label={t('m.initac')} value={ac} onCommit={setAc} check={(s) => /^[0-9a-f]{1,4}$/i.test(s)} width={90} /><Seg label={t('m.inite')} value={e} onChange={setE} options={[{ v: 0, l: '0' }, { v: 1, l: '1' }]} /></Row>
    <Row><button className="btn primary" disabled={!!err} data-testid="load" onClick={() => { setSlide(false); setName(null); tl.load(fresh({ src, pc: parseInt(pc, 16), ac: parseInt(ac, 16), e })); setTab('mc'); }}>{t('m.load')}</button></Row></details>;
  const Mem = <Memory c={c} base={base} fmtA={(v) => F(v, 12)} onEdit={(a, v) => { const M = c.M.slice(); M[a] = v; const n = { ...c, M }; tl.set({ ...tl.s, c: n, from: c.SC === 0 ? n : tl.s.from }); }} />;
  const Tr = <Trace rows={rows} first={tl.s.first} c={c} onRun={compare} />; const math = p && (p.alu === 'ADD' || p.alu === 'AND') && prev ? working(p.alu, prev.AC, prev.DR) : null;
  const Bin = math && <details className="bin panel" data-testid="binary" open={bin2} onToggle={(ev) => setBin2(ev.currentTarget.open)}><summary>{t('m.bin')}</summary><Work w={math} /></details>;
  return (
    <article className="sim" data-sim={id} aria-label={t(`${id}.title`)}>
      <SimHead id={id} />
      <details className="examples" open={!phone}><summary><span>{t('m.example')}: <b><Txt k={(name ?? 'm.own') as Key} terms={false} /></b></span></summary>
        <div className="pgroups">{groups.map(([g, l]) => <div key={g} className="pgroup"><span className="seglabel">{t(g)}</span><div className="chips">{l.map((q) => <button key={q.id} type="button" className="chip" aria-pressed={name === q.id} data-testid="preset" data-prog={q.id} onClick={() => choose(q)}><span><Txt k={q.id as Key} terms={false} /></span></button>)}</div></div>)}</div>
        <Seg label={t('base.label')} value={base} onChange={setBase} options={(['hex', 'dec', 'bin'] as const).map((v) => ({ v, l: t(`base.${v}`) }))} /></details>
      {phone && <div className="tabs five" role="tablist" aria-label={t('m.t')}>{TABS.map((x) => <button key={x} type="button" role="tab" id={`mt-${x}`} aria-controls={`mp-${x}`} aria-selected={tab === x} data-testid={`mt-${x}`} onClick={() => setTab(x)}>{t(`m.t.${x}`)}</button>)}</div>}
      <div className="machine">
        {has('mc') && <div {...panel('mc')}>{phone && io && Io}{slide && base === 'dec' && <p className="note" data-testid="decimal"><Txt k="m.decnote" /></p>}<Datapath c={c} prev={prev} p={p} base={base} />{phone && Bin}<Legend kinds={['data', 'control', 'address', 'clock']} />{phone && Shows}{phone && Lights}</div>}
        {phone ? <>{tab === 'tr' && <div {...panel('tr')}>{Tr}</div>}{tab === 'fl' && <div {...panel('fl')}><Flow p={p} i={c.I} /></div>}{tab === 'mem' && <div {...panel('mem')}>{Mem}</div>}{tab === 'pr' && <div {...panel('pr')}>{Prog}{!io && Io}</div>}</>
          : <div>{io && Io}{Shows}{Lights}{show.includes('flow') && <section><h3 style={{ marginBottom: 6 }}>{t('m.flow')}</h3><Flow p={p} i={c.I} /></section>}{Tr}{Bin}</div>}
      </div>
      {!phone && <div className="machine" style={{ marginTop: 20 }}>{Mem}<div>{Prog}{!io && Io}</div></div>}
      {!io && has('pr') && <p className="note" style={{ marginTop: 14 }}><b>{t('sim.note')}</b> <Txt k="n.bi" /></p>}
      <div className="dock">
        <div className={'dgrid' + (log ? ' haslog' : '')}><div className="pulse" data-testid="pulse">{p ? <><b>{p.ctl}:</b> {p.micro.join(', ') || t('c5.train.none')}{p.setR && <><br /><b>T0'T1'T2'(IEN)(FGI + FGO):</b> R ← 1</>}</> : '—'}{cond && <small dir="auto"><Txt k="m.cond" v={{ c: cond }} terms={false} /></small>}<small className="nextp">{t('m.next')}: {np ? `${np.ctl}: ${np.micro.join(', ') || t('c5.train.none')}` : t('c5.train.none')}</small></div>
          <section className="now" aria-live="polite"><h3 data-phase={phaseOf(tl)}>{t(`sim.${phaseOf(tl)}`)}</h3>{log && log.length > 0 ? <><p data-testid="now"><Txt k={log.length > 1 ? 'm.log' : 'm.log1'} v={{ n: log.length }} /></p><ol className="pulses" data-testid="log" tabIndex={0} hidden={phone && tab === 'tr'}>{log.map(([a, b, q], i) => <li key={i}><code dir="ltr">{q.ctl}</code><span>{describe(a, b, q, base).map((m, j) => <span key={j}>{j > 0 && ' '}<Txt {...m} terms={false} /></span>)}</span></li>)}</ol></> : msgs.map((m, i) => <p key={i} data-testid={i ? undefined : 'now'}><Txt {...m} /></p>)}</section></div>
        <TimeBar tl={tl}><button className="btn" onClick={full} disabled={!c.S} data-testid="full"><Icon n="skip" />{t('m.instr')}</button></TimeBar>
      </div>
    </article>
  );
}
function Memory({ c, onEdit, fmtA, base }: { c: Cpu; base: Base; onEdit: (a: number, v: number) => void; fmtA: (v: number) => string }) {
  const { t } = useI18n(); const [follow, setFollow] = useState(true); const [at, setAt] = useState(0); const keep = useRef(c.PC);
  if (follow && (c.PC < keep.current || c.PC > keep.current + 11)) keep.current = Math.max(0, c.PC - 1);
  const top = Math.min(4096 - 14, follow ? Math.max(0, keep.current - 1) : at);
  return <section className="panel"><h3>{t('m.mem')}</h3><Row><button className="btn" aria-pressed={follow} onClick={() => { setAt(top); setFollow(!follow); }}>{t('m.follow')}</button><Field label={t('m.goto')} width={100} value={hex(top, 3)} check={(s) => /^[0-9a-f]{1,3}$/i.test(s)} onCommit={(s) => { setFollow(false); setAt(parseInt(s, 16)); }} /></Row>
    <div className="tablewrap mem" dir="ltr"><table><thead><tr><th scope="col"><span className="vh">PC AR</span></th><th scope="col">{t('m.addr')}</th><th scope="col">{t('m.word')}</th><th scope="col">{t('m.means')}</th></tr></thead><tbody>
      {Array.from({ length: 14 }, (_, i) => top + i).map((a) => <tr key={a} className={a === c.PC ? 'cur' : ''}><td className="who">{[a === c.PC && 'PC', a === c.AR && 'AR'].filter(Boolean).join(' ')}</td><td>{fmtA(a)}</td><td><MemCell v={c.M[a]} label={`M[${hex(a, 3)}]`} on={(v) => onEdit(a, v)} /></td><td>{mnemonic(c.M[a], base)}</td></tr>)}
    </tbody></table></div></section>;
}
function MemCell({ v, on, label }: { v: number; on: (v: number) => void; label: string }) {
  const [d, setD] = useState<string | null>(null);
  return <input aria-label={label} value={d ?? hex(v, 4)} maxLength={4} spellCheck={false} onFocus={(e) => { setD(hex(v, 4)); e.target.select(); }} onChange={(e) => setD(e.target.value.replace(/[^0-9a-f]/gi, '').toUpperCase())} onBlur={() => { if (d) on(parseInt(d, 16)); setD(null); }} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />;
}
