import { useEffect, useRef, useState } from 'react';
import { judgeAnswer } from '../../engine/sheets/judge';
import { isTx } from '../../engine/sheets/make';
import type { Answer, PartDef, Report, Step } from '../../engine/sheets/types';
import { useI18n } from '../../i18n';
import { load, save } from '../../store';
import { Figure } from './figs';
import { mark, type Status } from './progress';
import { Says, T } from './text';
import { Checklist, GridView, Workspace } from './work';

interface Draft { seed: number; a: Answer; help: number[]; tried: boolean }
const fresh = (seed: number): Draft => ({ seed, a: {}, help: [], tried: false });
const read = (id: string): Draft | null => { try { const d = JSON.parse(load('draft.' + id) ?? 'null') as Draft | null; return d && typeof d.seed === 'number' && typeof d.a === 'object' ? { ...fresh(d.seed), ...d } : null; } catch { return null; } };
export function Steps({ steps }: { steps: Step[] }) {
  const { t } = useI18n(); let n = 0;
  return <div className="qsteps">{steps.map((s, i) => (isTx(s) ? <p key={i}><b>{++n}</b><span><T x={s} /></span></p> : 'code' in s ? <pre key={i} dir="ltr" tabIndex={0}>{s.code}</pre> : 'grid' in s ? <GridView key={i} g={s.grid} label={t('sh.sol')} /> : <Figure key={i} f={s.fig} />))}</div>;
}
/** One answerable part. `seed` 0 is the paper's own question; `keep` stores the draft and the progress on this device. */
export function PartView({ qid, def, prev, seed: start = 0, keep = true, lesson, onStatus }: { /** A question of a lesson, not of a sheet. */ lesson?: boolean; qid: string; def: PartDef; /** The part above: text it already said is shown quietly. */ prev?: PartDef; seed?: number; keep?: boolean; onStatus?: (s: Status) => void }) {
  const { t } = useI18n(); const id = qid + def.id; const [d, setD] = useState<Draft>(() => (keep && read(id)) || fresh(start)); const [r, setR] = useState<Report | null>(null); const [busy, setBusy] = useState(false); const [ask, setAsk] = useState(false);
  const p = def.build(d.seed), work = p.work; const said = new Set(prev && !d.seed ? prev.build(0).task.map((x) => x[0]) : []); const self = work.t === 'self'; const fb = useRef<HTMLDivElement>(null); const sol = d.help.includes(3); const turn = useRef(0);
  useEffect(() => { if (keep) save('draft.' + id, JSON.stringify(d)); }, [d, id, keep]);
  const tell = (s: Status) => { if (keep) mark(id, s); onStatus?.(s); };
  const set = (k: string, v: string) => { const a = { ...d.a, [k]: v }; setD({ ...d, a }); if (k !== 'ticks') setR((q) => (!q ? q : q.ok ? null : q.cells && k in q.cells ? { ...q, cells: Object.fromEntries(Object.entries(q.cells).filter(([z]) => z !== k)) } : q)); else if (work.t === 'self') tell(a.ticks.split(',').filter(Boolean).length === work.list.length ? 'done' : 'try'); };
  const open = (n: number) => { if (n === 3 && !d.tried) { setAsk(true); return; } setD({ ...d, help: d.help.includes(n) && n < 3 ? d.help.filter((q) => q !== n) : [...d.help, n] }); if (n === 3 && !r?.ok) tell('shown'); };
  const anyway = () => { setAsk(false); setD({ ...d, tried: true, help: [...d.help, 3] }); tell('shown'); };
  const go = async () => {
    if (busy) return; const me = ++turn.current; setBusy(true); const a = work.t === 'mips' ? { src: d.a.src ?? work.spec.starter } : d.a; const q = await judgeAnswer(work, a); if (me !== turn.current) return; setBusy(false); setR(q); setAsk(false);
    if (!q.empty) { setD((z) => ({ ...z, tried: true })); tell(q.ok ? (sol ? 'shown' : 'done') : 'try'); }
    requestAnimationFrame(() => fb.current?.scrollIntoView({ block: 'nearest' }));
  };
  const renew = (seed: number) => { turn.current++; setBusy(false); setR(null); setAsk(false); setD(fresh(seed)); };
  const compare = () => { setD({ ...d, tried: true, help: [...d.help, 3] }); tell('try'); }; const wrote = work.t === 'self' && (work.how === 'draw' || !!d.a.text?.trim()); const ticked = work.t === 'self' ? (d.a.ticks ?? '').split(',').filter(Boolean).length : 0;
  const cells = r?.cells ? Object.values(r.cells) : []; const W = { a: d.a, set, r, id };
  const similar = def.more && (sol || r?.ok || (keep && d.seed > 0)) && <button type="button" className="btn" data-testid="similar" onClick={() => renew(1 + Math.floor(Math.random() * 999999))}>{t('sh.similar')}</button>;
  return <form className="qpart" data-part={id} onSubmit={(e) => { e.preventDefault(); if (self) { if (wrote && !sol) compare(); } else void go(); }}>
    {d.seed > 0 && keep && <p className="newnum"><b>{t('sh.new')}</b><button type="button" className="linkbtn" onClick={() => renew(0)}>{t(lesson ? 'ls.firstq' : 'sh.paper')}</button></p>}
    <div className="qtask">{p.task.map((x, i) => <p key={i} className={said.has(x[0]) && i < p.task.length - 1 ? 'same' : undefined}><T x={x} /></p>)}{p.given?.code && <pre dir="ltr" tabIndex={0}>{p.given.code}</pre>}{p.given?.grid && <GridView g={p.given.grid} label={t('sh.q', { n: 1, m: 1 })} />}</div>
    <Workspace key={d.seed} work={work} w={W} />
    <div className="qbtns">
      {self ? !sol && <button className="btn primary" data-testid="check" disabled={!wrote}>{t(work.how === 'draw' ? 'sh.drew' : 'sh.wrote')}</button> : <button className="btn primary" data-testid="check" disabled={busy}>{t('sh.check')}</button>}
      <button type="button" className="btn" data-testid="hint" aria-pressed={d.help.includes(1)} onClick={() => open(1)}>{t('sh.hint')}</button><button type="button" className="btn" data-testid="first" aria-pressed={d.help.includes(2)} onClick={() => open(2)}>{t('sh.first')}</button>
      {!self && <button type="button" className="btn" data-testid="solution" disabled={sol} onClick={() => open(3)}>{t('sh.sol')}</button>}
    </div>
    {ask && <div className="qask" role="status"><p>{t('sh.try')}</p><button type="button" className="btn" data-testid="anyway" onClick={anyway}>{t('sh.anyway')}</button></div>}
    {d.help.includes(1) && <div className="qhelp" data-testid="help1"><b>{t('sh.hint')}</b><p><T x={p.hint} /></p></div>}
    {d.help.includes(2) && <div className="qhelp" data-testid="help2"><b>{t('sh.first')}</b><p><T x={p.first} /></p></div>}
    <div ref={fb} role="status" aria-live="polite">{busy && work.t === 'mips' ? <p className="hint">{t('sh.wait')}</p> : r && <div className={'qfb ' + (r.ok ? 'yes' : 'no')} data-testid="feedback"><b>{t(r.ok ? 'sh.ok' : r.empty || (cells.length > 0 && cells.every(Boolean)) ? 'sh.sofar' : 'sh.no')}</b>
      {r.ok && work.t === 'mips' && <p>{t('sh.runs', { n: work.spec.cases.length + (work.spec.fn?.main ? 1 : 0) })}</p>}{!r.ok && cells.length > 2 && !cells.every(Boolean) && <p className="cnt">{t('sh.count', { n: cells.filter(Boolean).length, m: cells.length })}</p>}{r.say.map((s, i) => <p key={i}><Says s={s} /></p>)}</div>}</div>
    {sol && <section className="qsol" data-testid="solved"><h4>{t(self ? 'sh.model' : 'sh.sol')}</h4><Steps steps={p.steps} /></section>}
    {sol && work.t === 'self' && <><Checklist work={work} w={W} />{ticked === work.list.length ? <p className="qfb yes" data-testid="feedback"><b>{t('sh.st.done')}</b></p> : ticked > 0 ? <p className="hint">{t('sh.miss')}</p> : <p className="hint">{t('sh.self')}</p>}</>}
    {(sol || r?.ok) && p.notes?.map((n, i) => <p className="note" key={i}><b>{t('sh.note')}</b> <T x={n} /></p>)}
    {(similar || d.tried) && <div className="qbtns after">{similar}{(d.tried || Object.keys(d.a).length > 0) && <button type="button" className="btn quiet" data-testid="clear" onClick={() => renew(d.seed)}>{t('sh.again')}</button>}</div>}
  </form>;
}
