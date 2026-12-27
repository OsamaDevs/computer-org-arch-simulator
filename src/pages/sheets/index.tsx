import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate, useParams } from 'react-router-dom';
import { QUESTIONS, SHEETS, type SheetNo } from '../../engine/sheets';
import type { Question } from '../../engine/sheets/types';
import { Txt, useI18n, type Key } from '../../i18n';
import { SIMS, type Ch } from '../../registry';
import { save } from '../../store';
import { Seg, useNarrow } from '../../ui/kit';
import { PartView } from './Part';
import { book, doneOf, statusOf, type Status } from './progress';
import { L, T } from './text';

const NOS: SheetNo[] = [1, 2, 3, 4]; const CH: Record<SheetNo, number> = { 1: 4, 2: 5, 3: 6, 4: 7 };
const hash = (q: Question) => q.id.slice(2);
const lessonId = (to: string) => { const m = /^\/ch(\d)\/(.+)$/.exec(to)!; return SIMS[+m[1] as Ch].find(([s]) => s === m[2])![1]; };
const Chip = ({ s }: { s: Status }) => { const { t } = useI18n(); return <span className={'st st-' + s}>{s === 'done' && <i aria-hidden="true">✓</i>}{t(`sh.st.${s}` as Key)}</span>; };
function Nav() { const { t } = useI18n(); const nr = useNarrow(); return <nav className="subnav" aria-label={t('sh.title')}>{NOS.map((n) => <NavLink key={n} to={`/sheets/${n}`} aria-label={t('sh.n', { n })}><span>{nr ? n : t('sh.n', { n })}</span></NavLink>)}<NavLink to="/sheets/mixed"><span>{t('sh.mixed')}</span></NavLink></nav>; }
const Learn = ({ q }: { q: Question }) => { const { t } = useI18n(); return <p className="learn"><b>{t('sh.learn')}</b>{q.learn.map((l) => <Link key={l} to={l}><span><Txt k={`${lessonId(l)}.title` as Key} terms={false} /></span></Link>)}</p>; };

function Overview() {
  const { t } = useI18n(); const b = book();
  return <div className="wrap"><h1>{t('sh.title')}</h1><p className="what" style={{ marginTop: 10 }}>{t('sh.what')}</p><p className="hint" style={{ marginTop: 6 }}>{t('sh.rule')}</p>
    <ul className="cards">{NOS.map((n) => { const l = SHEETS[n], d = doneOf(l, b); return <li key={n}><Link to={`/sheets/${n}`}><i>{t('sh.ch', { n: CH[n] })}</i><b>{t('sh.n', { n })}</b><span>{t(`sh.${n}` as Key)}</span><progress max={l.length} value={d} aria-label={t('sh.of', { n: d, m: l.length })} /><small>{t('sh.of', { n: d, m: l.length })}</small></Link></li>; })}
      <li><Link to="/sheets/mixed"><i>{t('sh.new')}</i><b>{t('sh.mixed')}</b><span>{t('sh.mixed.d')}</span></Link></li></ul></div>;
}
function QuestionView({ q, onStatus }: { q: Question; onStatus: () => void }) {
  const { t } = useI18n(); return <><Learn q={q} />{q.parts.map((p, i) => <section className="qp" key={p.id} aria-label={t('sh.part', { p: p.id })}>{q.parts.length > 1 && <h3>{t('sh.part', { p: p.id })}</h3>}<PartView qid={q.id} def={p} prev={q.parts[i - 1]} onStatus={onStatus} /></section>)}</>;
}
function Sheet({ n }: { n: SheetNo }) {
  const { t } = useI18n(); const loc = useLocation(), nav = useNavigate(); const nr = useNarrow('(max-width: 960px)'); const list = SHEETS[n]; const [b, setB] = useState(book); const again = () => setB(book());
  const asked = list.find((q) => hash(q) === loc.hash.slice(1)); const [first] = useState(() => list.find((q) => statusOf(q, book()) !== 'done') ?? list[0]); const cur = asked ?? (nr ? null : first);
  useEffect(() => { save('last', loc.pathname + loc.hash); }, [loc]);
  useEffect(() => { if (asked) document.getElementById(hash(asked))?.scrollIntoView({ block: 'start' }); }, [asked, nr]);
  const go = (q: Question | null) => nav(q ? '#' + hash(q) : '#', { replace: true }); const at = cur ? list.indexOf(cur) : -1; const next = at >= 0 ? list[at + 1] : null;
  const body = cur && <div className="qbody" key={cur.id}><QuestionView q={cur} onStatus={again} />{next && <p className="qnext"><button type="button" className="btn" onClick={() => go(next)}><span>{t('sh.nextq')}: <L l={next.n} /></span></button></p>}</div>;
  const item = (q: Question) => <button type="button" className="qitem" aria-expanded={nr ? q === cur : undefined} aria-current={!nr && q === cur ? 'true' : undefined} onClick={() => go(nr && q === cur ? null : q)}><b><L l={q.n} /></b><span><T x={q.title} terms={false} /></span><Chip s={statusOf(q, b)} /></button>;
  const d = doneOf(list, b);
  return <div className="wrap"><Nav /><header className="shead"><h1 className="h2">{t('sh.n', { n })}: {t(`sh.${n}` as Key)}</h1><p className="hint">{t('sh.of', { n: d, m: list.length })}. {t('sh.short')}</p></header>
    {nr ? <ol className="qacc">{list.map((q) => <li key={q.id} id={hash(q)}><h2>{item(q)}</h2>{q === cur && body}</li>)}</ol>
      : <div className="qlay"><nav aria-label={t('sh.list')}><ol>{list.map((q) => <li key={q.id}>{item(q)}</li>)}</ol></nav>{cur && <article id={hash(cur)}><h2><L l={cur.n} /> <T x={cur.title} terms={false} /></h2>{body}</article>}</div>}</div>;
}
interface Pick { q: Question; p: number; seed: number }
function draw(from: number): Pick[] {
  const pool = QUESTIONS.filter((q) => !from || q.sheet === from).flatMap((q) => q.parts.map((p, i) => ({ q, p: i, more: p.more }))).filter((x) => x.more); const o: Pick[] = [];
  while (o.length < 5 && pool.length) { const [x] = pool.splice(Math.floor(Math.random() * pool.length), 1); if (pool.length + o.length >= 5 && o.some((y) => y.q === x.q)) continue; o.push({ q: x.q, p: x.p, seed: 1 + Math.floor(Math.random() * 999999) }); }
  return o;
}
function Mixed() {
  const { t, lang } = useI18n(); const [from, setFrom] = useState(0); const [set, setSet] = useState(() => draw(0)); const [i, setI] = useState(0); const [st, setSt] = useState<Status[]>([]);
  const start = (f: number) => { setFrom(f); setSet(draw(f)); setI(0); setSt([]); }; const c = set[i]; const weak = set.filter((_, j) => st[j] !== 'done');
  return <div className="wrap"><Nav /><header className="shead"><h1 className="h2">{t('sh.mixed')}</h1><p className="hint">{t('sh.mixed.d')}</p></header>
    <Seg label={t('sh.from')} value={from} options={[0, ...NOS].map((v) => ({ v, l: v ? String(v) : t('sh.all') }))} onChange={start} ltr={lang === 'en'} />
    {c ? <article className="qmix" key={`${c.q.id}${c.p}${c.seed}`}><p className="qcount">{t('sh.q', { n: i + 1, m: set.length })}</p><h2>{t('sh.n', { n: c.q.sheet })}{lang === 'ar' ? '، ' : ', '}<L l={c.q.n} />: <T x={c.q.title} terms={false} /></h2><Learn q={c.q} />
      <PartView qid={c.q.id} def={c.q.parts[c.p]} seed={c.seed} keep={false} onStatus={(s) => setSt((l) => { const n = [...l]; if (n[i] !== 'done' && !(n[i] === 'shown' && s === 'try')) n[i] = s; return n; })} />
      <p className="qnext"><button type="button" className="btn primary" data-testid="next" onClick={() => { setI(i + 1); window.scrollTo(0, 0); }}>{t(i + 1 < set.length ? 'sh.nextq' : 'sh.finish')}</button></p></article>
      : <article className="qmix"><h2>{t('sh.end')}</h2>{weak.length ? <><p>{t('sh.end.look')}</p><ul className="again">{weak.map((w, j) => <li key={j}><Link to={`/sheets/${w.q.sheet}#${hash(w.q)}`}><span>{t('sh.n', { n: w.q.sheet })}{lang === 'ar' ? '، ' : ', '}<L l={w.q.n} />: <T x={w.q.title} terms={false} /></span></Link></li>)}</ul></> : <p>{t('sh.end.all')}</p>}<p className="qnext"><button type="button" className="btn primary" onClick={() => start(from)}>{t('sh.set')}</button></p></article>}</div>;
}
export default function Sheets() { const { n } = useParams(); return n === 'mixed' ? <Mixed /> : NOS.includes(Number(n) as SheetNo) ? <Sheet key={n} n={Number(n) as SheetNo} /> : <Overview />; }
