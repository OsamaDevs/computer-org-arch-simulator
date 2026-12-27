import { useState } from 'react';
import { applyControls, BUS, grade, IMPOSSIBLE, newCpu, TASKS, type Alu, type Controls, type Fault, type Pulse, type Reg, type Task } from '../../engine/basic';
import { bin, hex } from '../../engine/bits';
import { useI18n, type Key, type Msg } from '../../i18n';
import { Row, Seg, Sim, Table } from '../../ui/kit';
import { Datapath } from './Datapath';

const START = newCpu({ PC: 0x030, AR: 0x120, DR: 0x0009, AC: 0x0005, IR: 0x2120, TR: 0x0014 }, { 0x030: 0x1111, 0x120: 0x00ab });
const OFF: Controls = { bus: 0, ld: [], read: false, write: false, alu: null };
const lit = (c: Controls, v: number | null): Pick<Pulse, 'bus' | 'busValue' | 'lines' | 'read' | 'write' | 'alu'> => ({ ...c, busValue: v, lines: Object.fromEntries(c.ld.map((r) => [r, 'LD'])) });
export function Trainer() {
  const { t } = useI18n();
  const [task, setTask] = useState<Task>(TASKS[0]); const [k, setK] = useState<Controls>(OFF); const [res, setRes] = useState<Fault[] | null>(null);
  const [cpu, setCpu] = useState(START); const [prev, setPrev] = useState<typeof START | null>(null);
  const [imp, setImp] = useState<{ i: number; n: number } | null>(null);
  const change = (o: Partial<Controls>) => { setK({ ...k, ...o }); setRes(null); setCpu(START); setPrev(null); setImp(null); };
  const pick = (x: Task) => { setTask(x); setK(OFF); setRes(null); setCpu(START); setPrev(null); setImp(null); };
  const check = (c: Controls = k) => { const f = grade(task.want, c); setK(c); setRes(f); if (!f.length) { setPrev(START); setCpu(applyControls(START, c)); } };
  const seq = (i: number, n: number) => { let c = START, p = START; IMPOSSIBLE[i].seq.slice(0, n).forEach((s) => { p = c; c = applyControls(c, s.want); }); setImp({ i, n }); setCpu(c); setPrev(n ? p : null); setK(n ? IMPOSSIBLE[i].seq[n - 1].want : OFF); setRes(null); };
  const src = BUS[k.bus]; const before = prev ?? cpu; const val = k.bus === 7 ? before.M[before.AR] : src ? before[src as 'AR'] : null;
  let now: Msg[] = [val === null ? { k: 'c5.train.idle0' } : { k: 'c5.train.idle', v: { v: hex(val, 4), src: src === 'M' ? 'M[AR]' : src } }];
  if (res) now = res.length ? res.map((f) => ({ k: `c5.train.f.${f}` as Key })) : [{ k: 'c5.train.ok', v: { t: task.text } }];
  if (imp) { const q = IMPOSSIBLE[imp.i]; now = [{ k: `c5.train.${q.id}` as Key }, ...(imp.n ? [{ k: 'c5.train.seq', v: { n: imp.n, m: q.seq.length, t: q.seq[imp.n - 1].text } } as Msg] : [])]; }
  return <Sim id="c5.train" phase={imp ? (imp.n ? 'now' : 'before') : res ? 'result' : 'before'} now={now} legend={['data', 'control', 'address']}
    table={<>
      <section className="try"><h3>{t('c5.train.pick')}</h3><div className="chips" dir="ltr">{TASKS.map((x) => <button key={x.id} className="chip mono" aria-pressed={x === task && !imp} data-testid="task" onClick={() => pick(x)}>{x.text}</button>)}</div></section>
      <section className="try"><h3>{t('c5.train.imp')}</h3><div className="chips" dir="ltr">{IMPOSSIBLE.map((x, i) => <button key={x.id} className="chip mono" aria-pressed={imp?.i === i} data-testid="impossible" onClick={() => seq(i, 0)}>{x.text}</button>)}</div></section>
      <Table caption={t('c5.train.sel')} head={['S2 S1 S0', 'Bus ←']} rows={BUS.map((b, i) => [bin(i, 3).split('').join(' '), b === 'M' ? 'M[AR]' : b || '—'])} cur={k.bus} onPick={(i) => change({ bus: i })} />
    </>}>
    {!imp && <p className="pulse">{task.text}</p>}
    <Datapath c={cpu} prev={prev} p={lit(k, val)} base="hex" />
    {imp ? <Row><button className="btn primary" disabled={imp.n >= IMPOSSIBLE[imp.i].seq.length} onClick={() => seq(imp.i, imp.n + 1)} data-testid="seqnext">{t('c5.train.seqnext')}</button><button className="btn" disabled={!imp.n} onClick={() => seq(imp.i, imp.n - 1)}>{t('time.back')}</button></Row> : <>
      <Seg label={t('c5.train.sel')} value={k.bus} options={BUS.map((_, i) => ({ v: i, l: bin(i, 3) }))} onChange={(v) => change({ bus: v })} />
      <div className="seg" role="group" aria-label={t('c5.train.ld')}><span className="seglabel">{t('c5.train.ld')}</span><span className="segbtns" dir="ltr">{(['AR', 'PC', 'DR', 'AC', 'IR', 'TR'] as Reg[]).map((r) => <button key={r} aria-pressed={k.ld.includes(r)} onClick={() => change({ ld: k.ld.includes(r) ? k.ld.filter((x) => x !== r) : [...k.ld, r] })}>{r}</button>)}</span></div>
      <Row><div className="seg" role="group" aria-label={t('c5.train.memc')}><span className="seglabel">{t('c5.train.memc')}</span><span className="segbtns" dir="ltr"><button aria-pressed={k.read} onClick={() => change({ read: !k.read, write: false })}>Read</button><button aria-pressed={k.write} onClick={() => change({ write: !k.write, read: false })}>Write</button></span></div>
        <Seg label={t('c5.train.alu')} value={k.alu ?? ''} options={[{ v: '', l: t('c5.train.none') }, { v: 'DR', l: 'DR' }, { v: 'ADD', l: 'ADD' }, { v: 'AND', l: 'AND' }]} onChange={(v) => change({ alu: (v || null) as Alu | null })} /></Row>
      <Row><button className="btn primary" onClick={() => check()} data-testid="check">{t('c5.train.check')}</button><button className="btn" onClick={() => check(task.want)}>{t('c5.train.show')}</button></Row></>}
  </Sim>;
}
