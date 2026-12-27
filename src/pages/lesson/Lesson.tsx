import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { Guess, Lesson } from '../../engine/lessons/types';
import type { PartDef, Question, Tx } from '../../engine/sheets/types';
import { Txt, useI18n, type Key } from '../../i18n';
import { SIMS } from '../../registry';
import { load, save } from '../../store';
import { InLesson } from '../../ui/kit';
import { PartView } from '../sheets/Part';
import { book } from '../sheets/progress';
import { L, T } from '../sheets/text';

const Lines = ({ l }: { l: Tx[] }) => <>{l.map((x, i) => <p key={i}><T x={x} /></p>)}</>;
/** The name of the page behind a path such as ch4/bus. */
const titleOf = (p: string) => { const [c, s] = p.split('/'); return `${(SIMS[+c[2] as keyof typeof SIMS] as readonly (readonly [string, string])[]).find(([z]) => z === s)![1]}.title` as Key; };
const calm = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth') as ScrollBehavior;

/** One small guided example. Each stop lights one part and says why. */
function Watch({ stops, after, fig, say, onDone }: { stops: Tx[][]; after?: Tx[]; fig: (i: number) => ReactNode; say?: (i: number) => ReactNode; onDone: () => void }) {
  const { t } = useI18n(); const [i, setI] = useState(0); const last = i === stops.length - 1;
  return <div className="watch"><div className="wfig">{fig(i)}</div><div className="wtext">
    <p className="wn">{t('ls.stop', { n: i + 1, m: stops.length })}</p>
    <div className="wsay" aria-live="polite" data-testid="watch-say">{say ? say(i) : <Lines l={stops[i]} />}{last && after && <div className="wafter"><Lines l={after} /></div>}</div>
    <div className="qbtns">{last ? <button type="button" className="btn primary" data-testid="watch-go" onClick={onDone}>{t('ls.go')}</button> : <button type="button" className="btn primary" data-testid="watch-next" onClick={() => setI(i + 1)}>{t('ls.next')}</button>}<button type="button" className="btn" data-testid="watch-back" disabled={!i} onClick={() => setI(last ? 0 : i - 1)}>{t(last ? 'ls.again' : 'ls.back')}</button></div>
  </div></div>;
}
/** A prediction. Every answer gets its own reason, and the simulator can show the case. */
function Predict({ g, demo }: { g: Guess; demo?: () => void }) {
  const { t } = useI18n(); const [got, setGot] = useState<number | null>(null); const ok = got === g.want;
  return <div className="guess"><div className="qtask"><Lines l={g.q} />{g.code && <pre dir="ltr" tabIndex={0}>{g.code}</pre>}</div><p className="hint">{t('ls.choose')}</p>
    <div className="gopts">{g.opts.map((o, i) => <button key={i} type="button" className="btn" data-testid="guess" aria-pressed={got === i} onClick={() => setGot(i)}><span><L l={o.l} /></span></button>)}</div>
    <div role="status" aria-live="polite">{got !== null && <div className={'qfb ' + (ok ? 'yes' : 'no')} data-testid="guess-say"><b>{t(ok ? 'ls.right' : 'sh.no')}</b><p><T x={g.opts[got].say} /></p></div>}</div>
    {ok && demo && <div className="qbtns"><button type="button" className="btn" data-testid="demo" onClick={demo}>{t('ls.demo')}</button></div>}</div>;
}
/** Three questions, one at a time, from the first idea to the level of the sheet. */
function Check({ qid, parts, sheets, meet }: { qid: string; parts: PartDef[]; sheets: Question[]; meet: Lesson['again'] }) {
  const { t } = useI18n(); const [n, setN] = useState(0); const [, again] = useState(0); const b = book(); const st = parts.map((p) => b[qid + p.id] ?? 'new'); const done = st.filter((s) => s === 'done').length;
  return <div className="chk"><p>{t('ls.three')}</p>
    <div className="chkbar" role="group" aria-label={t('ls.5')}>{parts.map((p, i) => <button key={p.id} type="button" className="btn" aria-pressed={n === i} data-testid={`cq${i + 1}`} onClick={() => setN(i)}><span>{t('ls.qn', { n: i + 1 })}</span>{st[i] === 'done' && <span className="mk yes" aria-label={t('sh.st.done')}>✓</span>}</button>)}<span className="qcount" data-testid="solved-n">{t('ls.solved', { n: done })}</span></div>
    <PartView key={n} qid={qid} def={parts[n]} lesson onStatus={() => again((q) => q + 1)} />
    {st[n] === 'done' && n < 2 && <div className="qbtns"><button type="button" className="btn primary" data-testid="cnext" onClick={() => setN(n + 1)}>{t('ls.nextq')}</button></div>}
    {done === 3 && <p className="qfb yes" data-testid="passed"><b>{t('ls.passed')}</b></p>}
    <div className="learn">{sheets.length > 0 ? <><b>{t('ls.sheets')}</b>{sheets.map((q) => <Link key={q.id} to={`/sheets/${q.sheet}#${q.id.slice(2)}`}><span>{t('sh.n', { n: q.sheet })} <L l={q.n} />: <L l={q.title} /></span></Link>)}</> : <span className="hint"><Txt k="ls.nosheet" /></span>}</div>
    {meet && <div className="learn" data-testid="meet"><b>{t('ls.meet')}</b><p><T x={meet.t} /></p>{meet.to.map((p) => <Link key={p} to={'/' + p}><span><Txt k={titleOf(p)} terms={false} /></span></Link>)}</div>}
  </div>;
}
interface Props { id: string; qid: string; lesson: Lesson; sheets: Question[]; fig: (i: number) => ReactNode; say?: (i: number) => ReactNode; stops?: Tx[][]; /** Runs the predicted case in the simulator. */ demo?: () => void; children: ReactNode }
/** The five calm parts of a lesson, on one page. The simulator is the third part, and people who know the idea can start there. */
export function LessonPage({ id, qid, lesson: l, sheets, fig, say, stops = l.stops, demo, children }: Props) {
  const { t } = useI18n(); const [quick, setQuick] = useState(() => load('start') === 'try'); const h = useId(); const tryRef = useRef<HTMLElement>(null); const jump = useRef(false);
  const toTry = () => tryRef.current?.scrollIntoView({ block: 'start', behavior: calm() });
  const start = (q: boolean) => { save('start', q ? 'try' : 'lesson'); setQuick(q); jump.current = true; };
  useEffect(() => { if (jump.current) { jump.current = false; window.scrollTo(0, 0); } }, [quick]);
  const H = ({ n }: { n: 1 | 2 | 3 | 4 | 5 }) => <h3 className="ph"><i>{n}</i>{t(`ls.${n}` as Key)}</h3>;
  return <InLesson.Provider value><article className="lessonpage" aria-labelledby={h} data-lesson={qid}>
    <header className="lhead"><h2 id={h}><Txt k={`${id}.title` as Key} terms={false} /></h2><button type="button" className="btn" data-testid={quick ? 'full-lesson' : 'skip-lesson'} onClick={() => start(!quick)}>{t(quick ? 'ls.full' : 'ls.skip')}</button></header>
    {!quick && <><section className="lpart" data-lp="problem"><H n={1} /><div className="story"><Lines l={l.problem} /></div></section>
      <section className="lpart" data-lp="watch"><H n={2} /><Watch stops={stops} after={l.after} fig={fig} say={say} onDone={toTry} /></section></>}
    <section className="lpart" data-lp="try" ref={tryRef}><H n={3} />{children}</section>
    <section className="lpart" data-lp="predict"><H n={4} /><Predict g={l.guess} demo={demo && (() => { demo(); toTry(); })} /></section>
    <section className="lpart" data-lp="check"><H n={5} /><Check qid={qid} parts={l.parts} sheets={sheets} meet={l.again} /></section>
  </article></InLesson.Provider>;
}
