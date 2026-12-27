import { useEffect, useMemo, useRef, useState } from 'react';
import { friendlyAll } from '../../engine/mips/friendly';
import { Txt, useI18n, type Key } from '../../i18n';
import { load, save } from '../../store';
import { Row, Seg, useNarrow } from '../../ui/kit';
import type { Base } from '../ch5/data';
import { Editor } from './Editor';
import { BaseSeg, Explain, LineKey, MachineCode, MemTable, MipsBar, RegTable } from './parts';
import { PROGRAMS } from './programs';
import { useMips } from './useMips';

const EX = [['hello', 'lw + sw'], ['ex1', 'f = (g + h) - (i + j)'], ['ex3', 'A[12] = h + A[8]'], ['ifelse', 'if-else'], ['loop', 'Loop: g = g + A[i]'], ['while', 'while (save[i] == k)'], ['for', 'for'], ['swap', 'swap(v, 1)'], ['stack', 'push, pop'], ['nested', 'sumSquare(3, 5)']];
type Tab = 'code' | 'machine' | 'regs' | 'mem';
export default function MipsPage() {
  const { t } = useI18n(); const narrow = useNarrow('(max-width: 960px)'); const [start] = useState(() => load('code') ?? PROGRAMS.hello.src);
  const [code, setCode] = useState(start); const m = useMips(start); const { view: v } = m; const [tab, setTab] = useState<Tab>('code'); const [base, setBase] = useState<Base>('hex'); const [seg, setSeg] = useState<'data' | 'stack' | 'gp'>('data'); const [speed, setSpeed] = useState(5); const [bps, setBps] = useState<ReadonlySet<number>>(new Set()); const [ans, setAns] = useState('');
  useEffect(() => { const id = setTimeout(() => save('code', code), 300); return () => clearTimeout(id); }, [code]);
  const dirty = v.src !== null && v.src !== code; const go = (s = code) => { save('code', s); return m.assemble(s); };
  const errs = useMemo(() => (dirty ? [] : friendlyAll(v.errors, v.src ?? '').map((e) => { const say = t(`mp.e.${e.k}` as Key, e.v); return { line: e.line, col: e.col, k: e.k, v: e.v, mars: e.msg, say, msg: `${say}\n${t('mp.mars')}: ${e.msg}` }; })), [v.errors, v.src, dirty, t]);
  const box = useRef<HTMLDivElement>(null); useEffect(() => { if (errs.length) box.current?.scrollIntoView({ block: 'nearest' }); }, [errs]);
  const on = (x: Tab) => !narrow || tab === x; const live = !dirty && !v.errors.length;
  return <div className="wrap mips"><article className="sim" data-sim="mips">
    <header><h1 className="h2">{t('mp.title')}</h1><p className="what"><Txt k="mp.what" /></p></header>
    <Row className="top-row"><label className="field"><span>{t('mp.example')}</span><select dir="ltr" value="" data-testid="example" onChange={(e) => { const s = PROGRAMS[e.target.value].src; setCode(s); setBps(new Set()); setTab('code'); void go(s); }}><option value="" disabled>…</option>{EX.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>{(!narrow || tab === 'regs' || tab === 'mem') && <BaseSeg base={base} set={setBase} />}</Row>
    {narrow && <div className="tabs" role="tablist" aria-label={t('mp.views')} dir="ltr">{(['code', 'machine', 'regs', 'mem'] as const).map((x) => <button key={x} role="tab" id={`tab-${x}`} aria-controls={`panel-${x}`} aria-selected={tab === x} onClick={() => setTab(x)} data-testid={`tab-${x}`}>{t(`mp.${x}` as Key)}</button>)}</div>}
    <div className="mgrid">
      <section id="panel-code" className="a-code" hidden={!on('code')}><h2 className="h3">{t('mp.codeT')}</h2><Editor value={code} onChange={setCode} label={t('mp.editor')} breaks={bps} onBreaks={setBps} cur={live ? v.last?.stmt.line : undefined} nxt={live ? v.next?.line : undefined} errors={errs} /><p className="hint">{t('mp.edhelp')}</p><LineKey /></section>
      <section className="a-now">{!v.loaded ? <p role="status">{t('mp.loading')}</p> : dirty ? <p data-testid="now" className="now">{t('mp.changed')}</p> : errs.length > 0 ? <div className="errbox" role="alert" ref={box}><h3>{t('mp.notasm')}</h3><ul className="errs" data-testid="errors">{errs.map((e, i) => <li key={i}><p className="err" data-testid={i ? undefined : 'now'}><Txt k={`mp.e.${e.k}` as Key} v={e.v} terms={false} /></p><p className="hint">{t('mp.mars')}: <bdi dir="ltr">{e.mars}</bdi></p></li>)}</ul></div> : <Explain m={m} fields={!narrow || tab !== 'code'} />}</section>
      <section id="panel-machine" className="a-mc" hidden={!on('machine')}><h2 className="h3">{t('mp.machineT')}</h2><MachineCode m={m} /></section>
      <section id="panel-regs" className="a-regs" hidden={!on('regs')}><h2 className="h3">{t('mp.regsT')}</h2><RegTable m={m} base={base} /></section>
      <section id="panel-mem" className="a-mem" hidden={!on('mem')}><h2 className="h3">{t('mp.memT')}</h2><Seg label={t('mp.views')} value={seg} onChange={setSeg} ltr={false} options={[{ v: 'data', l: t('mp.dataseg') }, { v: 'stack', l: t('mp.stackseg') }, { v: 'gp', l: t('mp.gpseg') }]} /><MemTable m={m} seg={seg} base={base} /></section>
      {v.usesSyscall && <section className="a-con"><h2 className="h3">{t('mp.console')}</h2><p className="hint">{t('mp.syscall')}</p><div className="paper" data-testid="console">{v.console || ' '}</div>{v.asking && <form onSubmit={(e) => { e.preventDefault(); m.send(ans); setAns(''); }}><Row><label className="field"><span>{t('mp.input')}</span><input dir="ltr" autoFocus value={ans} onChange={(e) => setAns(e.target.value)} /></label><button className="btn primary">{t('mp.send')}</button></Row></form>}</section>}
    </div>
    <div className="mbar">{narrow && live && v.next && <p className="nextline" dir="ltr"><b>{t('mp.next')}</b> <code>{v.next.text}</code></p>}<MipsBar m={m} speed={speed} setSpeed={setSpeed} bps={bps} disabled={dirty}><button className={'btn' + (dirty || !v.snap ? ' primary' : '')} onClick={() => go()} data-testid="assemble">{t('mp.assemble')}</button></MipsBar></div>
  </article></div>;
}
