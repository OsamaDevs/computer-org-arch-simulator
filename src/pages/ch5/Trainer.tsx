import { useEffect, useState } from 'react';
import { applyControls, BUS, grade, IMPOSSIBLE, newCpu, TASKS, type Alu, type Controls, type Fault, type Reg, type Task } from '../../engine/basic';
import { bin, hex } from '../../engine/bits';
import { check as judgeWork } from '../../engine/sheets/check';
import type { Report } from '../../engine/sheets/types';
import { Txt, useI18n, type Key, type Msg } from '../../i18n';
import { Row, Seg, Sim, Table, useNarrow } from '../../ui/kit';
import { Says } from '../sheets/text';
import { Line } from '../sheets/work';
import { Datapath, type Lit } from './Datapath';

const START = newCpu({ PC: 0x030, AR: 0x120, DR: 0x0009, AC: 0x0005, IR: 0x2120, TR: 0x0014 }, { 0x030: 0x1111, 0x120: 0x00ab });
const OFF: Controls = { bus: 0, ld: [], read: false, write: false, alu: null };
const lit = (c: Controls, v: number | null): Lit => ({ ...c, busValue: v, lines: Object.fromEntries(c.ld.map((r) => [r, 'LD'])) });
const words = (c: Controls) => [c.bus ? `S2S1S0 = ${bin(c.bus, 3)}` : '', c.read ? 'Read = 1' : '', c.write ? 'Write = 1' : '', c.ld.length ? `LD = 1: ${c.ld.join(', ')}` : '', c.alu ? `Adder & Logic: ${c.alu}` : ''].filter(Boolean);
/** Order of the reverse tasks: from one word on the bus to two places at once. */
const BACK = ['f', 'e', 'c', 'h', 'b', 'g', 'i', 'a', 'd'].map((id) => TASKS.find((q) => q.id === id)!);

export function Trainer({ demo }: { demo?: { current: (() => void) | null } }) {
  const { t } = useI18n(); const phone = useNarrow('(max-width: 960px)'); const [rev, setRev] = useState(false);
  const [task, setTask] = useState<Task>(TASKS[0]); const [k, setK] = useState<Controls>(OFF); const [res, setRes] = useState<Fault[] | null>(null);
  const [cpu, setCpu] = useState(START); const [prev, setPrev] = useState<typeof START | null>(null);
  const [imp, setImp] = useState<{ i: number; n: number } | null>(null); const [ri, setRi] = useState(0); const [a, setA] = useState(''); const [rr, setRr] = useState<Report | null>(null);
  const clean = () => { setRes(null); setCpu(START); setPrev(null); setImp(null); };
  const change = (o: Partial<Controls>) => { setK({ ...k, ...o }); clean(); };
  const pick = (x: Task) => { setRev(false); setTask(x); setK(OFF); clean(); };
  const check = (c: Controls = k) => { const f = grade(task.want, c); setK(c); setRes(f); if (!f.length) { setPrev(START); setCpu(applyControls(START, c)); } };
  const seq = (i: number, n: number) => { let c = START, p = START; IMPOSSIBLE[i].seq.slice(0, n).forEach((s) => { p = c; c = applyControls(c, s.want); }); setRev(false); setImp({ i, n }); setCpu(c); setPrev(n ? p : null); setK(n ? IMPOSSIBLE[i].seq[n - 1].want : OFF); setRes(null); };
  const back = BACK[ri]; const turn = (r: boolean) => { setRev(r); clean(); setK(r ? BACK[ri].want : OFF); setRr(null); setA(''); }; const fresh = () => { const n = (ri + 1) % BACK.length; setRi(n); clean(); setK(BACK[n].want); setRr(null); setA(''); };
  const read = (s = a) => { const r = judgeWork({ t: 'transfer', want: back.want }, { s }); setRr(r); if (r.ok) { setPrev(START); setCpu(applyControls(START, back.want)); } else { setPrev(null); setCpu(START); } };
  useEffect(() => { if (demo) demo.current = () => { const e = TASKS.find((q) => q.id === 'e')!; setRev(false); setTask(e); setImp(null); setK(e.want); setRes([]); setPrev(START); setCpu(applyControls(START, e.want)); }; });
  const src = BUS[k.bus]; const before = prev ?? cpu; const val = k.bus === 7 ? before.M[before.AR] : src ? before[src as 'AR'] : null;
  let now: Msg[] = [val === null ? { k: 'c5.train.tap' } : { k: 'c5.train.idle', v: { v: hex(val, 4), src: src === 'M' ? 'M[AR]' : src } }];
  if (res) now = res.length ? res.map((f) => ({ k: `c5.train.f.${f}` as Key })) : [{ k: 'c5.train.ok', v: { t: task.text } }];
  if (imp) { const q = IMPOSSIBLE[imp.i]; now = [{ k: `c5.train.${q.id}` as Key }, ...(imp.n ? [{ k: 'c5.train.seq', v: { n: imp.n, m: q.seq.length, t: q.seq[imp.n - 1].text } } as Msg] : [])]; }
  const ldFlip = (r: Reg) => change({ ld: k.ld.includes(r) ? k.ld.filter((x) => x !== r) : [...k.ld, r] }); const hold = rev || !!imp;
  const Buttons = <details className="panel" open={!phone}><summary>{t('c5.train.buttons')}</summary>
    <Seg label={t('c5.train.sel')} value={k.bus} options={BUS.map((_, i) => ({ v: i, l: bin(i, 3) }))} onChange={(v) => change({ bus: v })} />
    <div className="seg" role="group" aria-label={t('c5.train.ld')}><span className="seglabel">{t('c5.train.ld')}</span><span className="segbtns" dir="ltr">{(['AR', 'PC', 'DR', 'AC', 'IR', 'TR'] as Reg[]).map((r) => <button key={r} aria-pressed={k.ld.includes(r)} onClick={() => ldFlip(r)}>{r}</button>)}</span></div>
    <Row><div className="seg" role="group" aria-label={t('c5.train.memc')}><span className="seglabel">{t('c5.train.memc')}</span><span className="segbtns" dir="ltr"><button aria-pressed={k.read} onClick={() => change({ read: !k.read, write: false })}>Read</button><button aria-pressed={k.write} onClick={() => change({ write: !k.write, read: false })}>Write</button></span></div>
      <Seg label={t('c5.train.alu')} value={k.alu ?? ''} options={[{ v: '', l: t('c5.train.none') }, { v: 'DR', l: 'DR' }, { v: 'ADD', l: 'ADD' }, { v: 'AND', l: 'AND' }]} onChange={(v) => change({ alu: (v || null) as Alu | null })} /></Row></details>;
  const Dock = <div className="dock" data-testid="traindock">{rev ? <>
      <p className="target"><span>{t('c5.train.given')}</span><code dir="ltr" data-testid="target">{words(back.want).join('   ')}</code></p>
      <form onSubmit={(e) => { e.preventDefault(); read(); }} className="revform"><Line k="s" label={t('c5.train.write')} w={{ a: { s: a }, set: (_, v) => { setA(v); setRr(null); }, r: rr, id: 'rev' }} keys={['←', 'M[AR]', '∧']} hold="" />
        <div className="now slim" aria-live="polite" data-testid="revsay">{rr ? rr.ok ? <p><Txt k="c5.train.revok" v={{ t: back.text }} /></p> : rr.say.length ? rr.say.map((s, i) => <p key={i}><Says s={s} /></p>) : <p><Txt k="c5.train.rev" /></p> : <p><Txt k="c5.train.rev" /></p>}</div>
        <div className="qbtns"><button className="btn primary" data-testid="revcheck">{t('c5.train.check')}</button><button type="button" className="btn" data-testid="revnew" onClick={fresh}>{t('c5.train.new')}</button></div></form></> : <>
      <p className="target"><span>{t(imp ? 'c5.train.imp' : 'c5.train.target')}</span><code dir="ltr" data-testid="target">{imp ? IMPOSSIBLE[imp.i].text : task.text}</code></p>
      <section className="now slim" aria-live="polite">{now.map((m, i) => <p key={i} data-testid={i ? undefined : 'now'}><Txt {...m} /></p>)}</section>
      {imp ? <div className="qbtns"><button className="btn primary" disabled={imp.n >= IMPOSSIBLE[imp.i].seq.length} onClick={() => seq(imp.i, imp.n + 1)} data-testid="seqnext">{t('c5.train.seqnext')}</button><button className="btn" disabled={!imp.n} onClick={() => seq(imp.i, imp.n - 1)}>{t('time.back')}</button></div>
        : <div className="qbtns"><button className="btn primary" onClick={() => check()} data-testid="check">{t('c5.train.check')}</button><button className="btn" onClick={() => check(task.want)}>{t('c5.train.show')}</button><button className="btn" onClick={() => change(OFF)}>{t('c5.train.clear')}</button></div>}</>}</div>;
  const Pick = <><section className="try"><h3>{t('c5.train.pick')}</h3><div className="chips" dir="ltr">{TASKS.map((x) => <button key={x.id} className="chip mono" aria-pressed={x === task && !imp} data-testid="task" onClick={() => pick(x)}>{x.text}</button>)}</div></section>
      <section className="try"><h3>{t('c5.train.imp')}</h3><div className="chips" dir="ltr">{IMPOSSIBLE.map((x, i) => <button key={x.id} className="chip mono" aria-pressed={imp?.i === i} data-testid="impossible" onClick={() => seq(i, 0)}>{x.text}</button>)}</div></section></>;
  return <Sim id="c5.train" legend={['data', 'control', 'address']} time={Dock}
    table={<>{!rev && !phone && Pick}{!hold && Buttons}
      <Table caption={t('c5.train.sel')} head={['S2 S1 S0', 'Bus ←']} rows={BUS.map((b, i) => [bin(i, 3).split('').join(' '), b === 'M' ? 'M[AR]' : b || '—'])} cur={k.bus} onPick={hold ? undefined : (i) => change({ bus: i })} />
    </>}>
    <Seg label={t('c5.train.dir')} value={rev ? 1 : 0} options={[{ v: 0, l: t('c5.train.to') }, { v: 1, l: t('c5.train.from') }]} onChange={(v) => turn(!!v)} ltr={false} />
    {!rev && phone && <details className="examples"><summary><span>{t('c5.train.pick')}: <b dir="ltr">{imp ? IMPOSSIBLE[imp.i].text : task.text}</b></span></summary>{Pick}</details>}
    <Datapath c={cpu} prev={prev} p={lit(k, val)} base="hex" quiet={rev && !rr?.ok} tap={hold ? undefined : { bus: (n) => change({ bus: k.bus === n ? 0 : n }), ld: ldFlip, mem: (s) => change(s === 'READ' ? { read: !k.read, write: false } : { write: !k.write, read: false }), alu: (o) => change({ alu: k.alu === o ? null : o }) }} />
  </Sim>;
}
