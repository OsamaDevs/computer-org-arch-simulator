import { useRef, useState } from 'react';
import { assemble, clock, keyPress, newCpu, pulse, type Cpu, type Pulse } from '../../engine/basic';
import { bin, hex } from '../../engine/bits';
import { Txt, useI18n, type Key, type Msg } from '../../i18n';
import { Icon } from '../../ui/icons';
import { Field, Legend, Row, Seg } from '../../ui/kit';
import { phaseOf, TimeBar, useTimeline } from '../../ui/time';
import { Datapath } from './Datapath';
import { fmt, INTERRUPT, mnemonic, PRINT, PROGS, type Base, type Prog } from './data';
import { Flow } from './Flow';

interface St { c: Cpu; prev: Cpu | null; p: Pulse | null; msg: Msg[]; /** Every pulse of the last Full instruction: state before, state after, pulse. */ log?: [Cpu, Cpu, Pulse][] }
const fresh = (g: Pick<Prog, 'src' | 'pc' | 'ac' | 'e' | 'o'>): St => ({ c: newCpu({ PC: g.pc, AC: g.ac, E: g.e, ...g.o }, assemble(g.src, g.pc).words), prev: null, p: null, msg: [{ k: 'm.start' }] });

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

export function Machine({ io }: { io?: boolean }) {
  const { t } = useI18n();
  const first = io ? INTERRUPT : PROGS[0];
  const [base, setBase] = useState<Base>(first.base ?? 'hex');
  const F = (v: number, b: number) => fmt(v, b, base);
  const next = (s: St): St => { const p = pulse(s.c), c = clock(s.c); return { c, prev: s.c, p, msg: [] }; };
  const tl = useTimeline<St>(fresh(first), next, (s) => !s.c.S && !s.c.busy);
  const { c, prev, p } = tl.s;
  const msgs = tl.s.msg.length ? tl.s.msg : describe(prev!, c, p, base);
  const [src, setSrc] = useState(first.src); const [pc, setPc] = useState(hex(first.pc, 3)); const [ac, setAc] = useState(hex(first.ac, 4)); const [e, setE] = useState<0 | 1>(first.e);
  const err = assemble(src, parseInt(pc, 16) || 0).error;
  const choose = (g: Prog) => { setSrc(g.src); setPc(hex(g.pc, 3)); setAc(hex(g.ac, 4)); setE(g.e); setBase(g.base ?? 'hex'); setSlide(g.base === 'dec'); tl.load(fresh(g)); };
  const full = () => { let s = tl.s; const log: NonNullable<St['log']> = []; do { const n = next(s); if (n.p) log.push([s.c, n.c, n.p]); s = n; } while (s.c.S && s.c.SC !== 0); tl.commit({ ...s, log }, true); };
  const np = pulse(c); const T = p ? p.T : -1;
  const [key, setKey] = useState('A'); const { log } = tl.s; const [slide, setSlide] = useState(first.base === 'dec');
  const press = () => { if (c.FGI || !key) return; const n = keyPress(c, key.charCodeAt(0)); tl.commit({ c: n, prev: c, p: null, msg: [{ k: 'm.key', v: { v: F(n.INPR, 8) } }] }, true); };
  const id = io ? 'c5.io' : 'c5.machine';
  const list = io ? [INTERRUPT, PRINT] : [...PROGS, INTERRUPT];
  const Io = <section className="panel" data-testid="io">
    <h3>{t('m.kb')}</h3><Row><label className="field"><span>{t('m.kbtype')}</span><input dir="ltr" className="mono" style={{ width: 64 }} maxLength={1} value={key} onChange={(ev) => setKey(ev.target.value)} onKeyDown={(ev) => ev.key === 'Enter' && press()} /></label><button className="btn" style={{ alignSelf: 'end' }} onClick={press} disabled={!!c.FGI || !key || key.charCodeAt(0) > 255} data-testid="key">{t('m.send')}</button></Row>
    {c.FGI === 1 && <p className="hint"><Txt k="m.kbwait" /></p>}
    <h3>{t('m.printer')}</h3><p><Txt k={c.FGO ? 'm.ready' : c.busy ? 'm.printing' : 'm.idle'} />{c.busy > 0 && <> <Txt k="m.dev" v={{ n: c.busy }} /></>}</p><div className="paper" role="group" aria-label={t('m.paper')}>{c.paper || ' '}</div>
  </section>;
  return (
    <article className="sim" data-sim={id}>
      <header><h2>{t(`${id}.title`)}</h2><p className="what"><Txt k={`${id}.what`} /></p></header>
      <Row className="top-row"><div className="chips">{list.map((g) => <button key={g.id} className="chip" data-testid="preset" onClick={() => choose(g)}><span><Txt k={g.id as Key} terms={false} /></span></button>)}</div><Seg label={t('base.label')} value={base} onChange={setBase} options={(['hex', 'dec', 'bin'] as const).map((v) => ({ v, l: t(`base.${v}`) }))} /></Row>
      <div className="machine" style={{ marginTop: 14 }}>
        <div>
          <div className="pulse" data-testid="pulse">{p ? <><b>{p.ctl}:</b> {p.micro.join(', ') || t('c5.train.none')}{p.setR && <><br /><b>T0'T1'T2'(IEN)(FGI + FGO):</b> R ← 1</>}</> : '—'}<small>{t('m.next')}: {np ? `${np.ctl}: ${np.micro.join(', ') || t('c5.train.none')}` : t('c5.train.none')}</small></div>
          <section className="now" aria-live="polite"><h3 data-phase={phaseOf(tl)}>{t(`sim.${phaseOf(tl)}`)}</h3>{log && log.length > 0 ? <><p data-testid="now"><Txt k={log.length > 1 ? 'm.log' : 'm.log1'} v={{ n: log.length }} /></p><ol className="pulses" data-testid="log">{log.map(([a, b, q], i) => <li key={i}><code dir="ltr">{q.ctl}</code><span>{describe(a, b, q, base).map((m, j) => <span key={j}>{j > 0 && ' '}<Txt {...m} terms={!i} /></span>)}</span></li>)}</ol></> : msgs.map((m, i) => <p key={i} data-testid={i ? undefined : 'now'}><Txt {...m} /></p>)}</section>
          {slide && base === 'dec' && <p className="note" data-testid="decimal"><Txt k="m.decnote" /></p>}<Datapath c={c} prev={prev} p={p} base={base} /><Legend kinds={['data', 'control', 'address', 'clock']} />
        </div>
        <div>
          {io && Io}
          <Lamps title={t('m.timing')} next={np ? 'T' + np.T : undefined} items={Array.from({ length: 16 }, (_, i) => ['T' + i, i === T])} />
          <p data-testid="sc"><code className="ltr">SC = {bin(c.SC, 4)}</code> <Txt {...(!c.S ? { k: 'm.scend' } : p ? { k: 'm.sc', v: { p: 'T' + p.T, n: c.SC } } : { k: 'm.sc0', v: { n: c.SC } })} terms={false} /></p>
          <Lamps title={t('m.dec')} items={Array.from({ length: 8 }, (_, i) => ['D' + i, i === (p?.D ?? c.D)])} />
          <Lamps title={t('m.ff')} items={(['I', 'S', 'E', 'R', 'IEN', 'FGI', 'FGO'] as const).map((f) => [`${f}=${c[f]}`, !!c[f]])} />
          <section><h3 style={{ marginBottom: 6 }}>{t('m.flow')}</h3><Flow p={p} i={c.I} /></section>
        </div>
      </div>
      <TimeBar tl={tl}><button className="btn" onClick={full} disabled={!c.S} data-testid="full"><Icon n="skip" />{t('m.instr')}</button></TimeBar>
      <div className="machine" style={{ marginTop: 20 }}>
        <Memory c={c} base={base} fmtA={(v) => F(v, 12)} onEdit={(a, v) => { const M = c.M.slice(); M[a] = v; tl.set({ ...tl.s, c: { ...c, M } }); }} />
        <div>
          <details open className="panel"><summary>{t('m.prog')}</summary><p className="hint"><Txt k="m.proghelp" terms={false} /></p><textarea aria-label={t('m.prog')} spellCheck={false} value={src} onChange={(ev) => setSrc(ev.target.value)} />
            {err && <p className="err" role="alert"><Txt k={`m.e.${err.kind}` as Key} v={{ n: err.line }} terms={false} /></p>}
            <Row><Field label={t('m.startat')} value={pc} onCommit={setPc} check={(s) => /^[0-9a-f]{1,3}$/i.test(s)} width={90} /><Field label={t('m.initac')} value={ac} onCommit={setAc} check={(s) => /^[0-9a-f]{1,4}$/i.test(s)} width={90} /><Seg label={t('m.inite')} value={e} onChange={setE} options={[{ v: 0, l: '0' }, { v: 1, l: '1' }]} /></Row>
            <Row><button className="btn primary" disabled={!!err} data-testid="load" onClick={() => { setSlide(false); tl.load(fresh({ src, pc: parseInt(pc, 16), ac: parseInt(ac, 16), e })); }}>{t('m.load')}</button></Row></details>
          {!io && Io}
        </div>
      </div>
      {!io && <p className="note" style={{ marginTop: 14 }}><b>{t('sim.note')}</b> <Txt k="n.bi" /></p>}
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
