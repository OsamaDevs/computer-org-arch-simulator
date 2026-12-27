import { useState } from 'react';
import { JOBS, jobName, listenHint, listens, pulsesOf, talkHint, talks, WHO, why, type Job, type Who } from '../../engine/slow';
import type { Tx } from '../../engine/sheets/types';
import { hex } from '../../engine/bits';
import { whoName } from '../../engine/lessons/ch5';
import { useI18n } from '../../i18n';
import { Seg, Sim } from '../../ui/kit';
import { L, pick as say1, T } from '../sheets/text';
import { Mini } from './Mini';

const wordsOf = (j: Job) => [0x010, ...Object.keys(j.mem).map(Number)];
const moved = (m: string[]) => m.filter((s) => s !== 'SC ← 0' && !/Decode|^I ←|^E ←/.test(s)).join(', ');
const value = (p: ReturnType<typeof pulsesOf>[number]['p']) => (p.busValue === null || !p.bus ? undefined : hex(p.busValue, p.bus < 3 ? 3 : 4));
/** Stop i of the guided example: the pulse as it happens. */
export function SlowFig({ i }: { i: number }) {
  const l = pulsesOf(JOBS[0]), { b, p } = l[i], w = talks(p), z = listens(p); const on = [w, z, ...(p.alu ? (['DR'] as Who[]) : []), ...(p.lines.PC === 'INR' ? (['PC'] as Who[]) : [])].filter((q) => q !== '-'); return <Mini c={b} words={wordsOf(JOBS[0])} talk={w} listen={z} value={value(p)} on={on} changed={[z, ...(p.lines.PC ? (['PC'] as Who[]) : [])]} />;
}
export function SlowSay({ i }: { i: number }) {
  const { t } = useI18n(); const { a, b, p } = pulsesOf(JOBS[0])[i];
  return <dl className="who3"><dt>{t('ls.who.t')}</dt><dd><b><L l={whoName(talks(p))} /></b></dd><dt>{t('ls.who.l')}</dt><dd><b><L l={whoName(listens(p))} /></b></dd><dt>{t('ls.why')}</dt><dd>{why(a, b, p).map((x, j) => <p key={j}><T x={x} /></p>)}</dd></dl>;
}
/** The student plays the control unit: one question, then the next, then the pulse happens with its reason. */
export function Slow() {
  const { t, lang } = useI18n(); const [j, setJ] = useState(0); const [n, setN] = useState(0); const [q, setQ] = useState<0 | 1 | 2>(0); const [hint, setHint] = useState<Tx | null>(null);
  const job = JOBS[j], l = pulsesOf(job), { a, b, p } = l[n]; const w = talks(p), z = listens(p); const over = q === 2 && n === l.length - 1; const go = (k: number) => { setJ(k); setN(0); setQ(0); setHint(null); };
  const right = () => { setHint(null); setQ(q === 0 ? 1 : 2); }; const tap = (g: Who) => { if (q === 2) return; const want = q ? z : w; if (g === want) right(); else setHint(q ? listenHint(p, g) : talkHint(p, g)); };
  const back = () => { setHint(null); if (q) setQ(0); else if (n) { setN(n - 1); setQ(0); } }; const next = () => { setHint(null); setN(n + 1); setQ(0); };
  const rows = l.slice(0, q === 2 ? n + 1 : n); const name = say1(lang, whoName(w));
  return <Sim id="c5.slow" layout="wide" table={<section className="slog"><h3>{t('ls.s.log')}</h3>{rows.length ? <div className="gridwrap"><table className="qgrid" dir="ltr" data-testid="slowlog"><thead><tr><th scope="col">{t('ls.s.pulse')}</th><th scope="col">{t('ls.talks')}</th><th scope="col">{t('ls.listens')}</th><th scope="col">{t('ls.s.transfer')}</th></tr></thead><tbody>{rows.map(({ p: r }) => <tr key={r.T}><td>T{r.T}</td><td><L l={whoName(talks(r))} /></td><td><L l={whoName(listens(r))} /></td><td>{moved(r.micro) || '—'}</td></tr>)}</tbody></table></div> : <p className="hint">{t('ls.s.empty')}</p>}</section>}
    time={<div className="dock" data-testid="slowdock"><div className="dsay" data-testid="now" aria-live="polite">
      {q < 2 ? <><p className="ask" data-testid="ask">{q === 0 ? t('ls.s.t', { t: 'T' + p.T }) : w === '-' ? t('ls.s.l0', { t: 'T' + p.T }) : t('ls.s.l', { t: 'T' + p.T, w: name })}</p>{hint && <p className="dhint" data-testid="slowhint"><T x={hint} /></p>}</>
        : <div data-testid="slowwhy"><p className="ask">{t('ls.s.done', { t: 'T' + p.T })} {moved(p.micro) && <code dir="ltr">{moved(p.micro)}</code>}</p>{why(a, b, p).map((x, k) => <p key={k}><T x={x} /></p>)}{over && <p className="wafter">{t('ls.s.end', { n: jobName(job), m: l.length })}</p>}</div>}</div>
      {q < 2 && <div className="who8">{WHO.map((g) => <button key={g} type="button" className="btn" data-who={g} onClick={() => tap(g)}><span><L l={whoName(g)} /></span></button>)}</div>}
      <div className="qbtns">{q === 2 ? <button type="button" className="btn primary" data-testid="slownext" onClick={over ? () => go(j) : next}>{t(over ? 'ls.s.restart' : 'ls.s.next')}</button> : <button type="button" className="btn" data-testid="tell" onClick={right}>{t('ls.s.tell')}</button>}<button type="button" className="btn" disabled={!n && !q} onClick={back} data-testid="slowback">{t('time.back')}</button></div></div>}>
    <Seg label={t('ls.s.pick')} value={j} options={JOBS.map((x, k) => ({ v: k, l: jobName(x) }))} onChange={go} />
    <Mini c={q === 2 ? b : a} words={wordsOf(job)} talk={q ? w : undefined} listen={q === 2 ? z : undefined} value={q ? value(p) : undefined} changed={q === 2 ? [z, ...(p.lines.PC ? (['PC'] as Who[]) : [])] : []} pick={q === 2 ? undefined : tap} />
  </Sim>;
}
