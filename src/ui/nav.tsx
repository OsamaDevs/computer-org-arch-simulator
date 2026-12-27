import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Txt, useI18n, type Key } from '../i18n';
import { CHAPTERS, SIMS, type Ch } from '../registry';
import { Icon } from './icons';
import { useNarrow } from './kit';
import { useStages, type Stage } from './progress';

/** Empty ring, half ring or tick. The word is there for screen readers. */
export function Mark({ s }: { s: Stage }) { const { t } = useI18n(); return <span className={'lmark ' + s} data-stage={s}><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7.5" />{s === 'started' && <path className="half" d="M10 4.5a5.5 5.5 0 0 1 0 11z" />}{s === 'done' && <path className="tick" d="M6 10.2l2.8 2.8L14 7.3" />}</svg><span className="vh">{t(`st.${s}`)}</span></span>; }
const Key3 = () => { const { t } = useI18n(); return <p className="stkey">{(['new', 'started', 'done'] as Stage[]).map((s) => <span key={s}><Mark s={s} /><span aria-hidden="true">{t(`st.${s}`)}</span></span>)}</p>; };
function Lessons({ ch, go }: { ch: Ch; go?: () => void }) {
  const st = useStages(); const { pathname } = useLocation();
  return <ol>{SIMS[ch].map(([s, id], i) => { const to = `/ch${ch}/${s}`; return <li key={s}><Link to={to} onClick={go} aria-current={pathname === to ? 'page' : undefined}><Mark s={st.of(ch, s)} /><i>{i + 1}</i><span><Txt k={`${id}.title` as Key} terms={false} /></span></Link></li>; })}</ol>;
}
const PAGES: [string, Key][] = [['/', 'nav.home'], ['/sheets', 'home.sheets'], ['/mips', 'ch.mips'], ['/glossary', 'gl.title'], ['/symbols', 'sy.title'], ['/about', 'nav.about']];
/** Every chapter and lesson, one press away on every screen. */
export function Menu() {
  const { t } = useI18n(); const [open, setOpen] = useState(false); const ref = useRef<HTMLDialogElement>(null); const nr = useNarrow('(max-width: 960px)'); const { pathname } = useLocation(); const st = useStages(); const at = Number(/^\/ch(\d)/.exec(pathname)?.[1] ?? 0);
  useEffect(() => { if (open) ref.current?.showModal(); }, [open]);
  const shut = () => ref.current?.close();
  const head = (c: Ch) => <><b>{t('ch.n', { n: c })}</b><span><Txt k={`ch.${c}` as Key} terms={false} /></span><small>{t('st.count', { n: st.count(c), m: SIMS[c].length })}</small></>;
  return <><button type="button" className="tool menubtn" data-testid="menu" aria-haspopup="dialog" onClick={() => setOpen(true)}><Icon n="menu" /><span>{t('nav.menu')}</span></button>
    {open && <dialog ref={ref} className="menu" aria-label={t('nav.all')} onClose={() => setOpen(false)} onClick={(e) => { if (e.target === e.currentTarget) shut(); }}><div className="menuin">
      <div className="menuhead"><h2>{t('nav.all')}</h2><button type="button" className="btn" data-testid="menu-close" onClick={shut}><Icon n="close" />{t('nav.close')}</button></div>
      <nav className="menupages" aria-label={t('nav.main')}>{PAGES.map(([to, k]) => <Link key={to} to={to} onClick={shut} aria-current={pathname === to ? 'page' : undefined}><span>{t(k)}</span></Link>)}</nav><Key3 />
      <div className="menuch">{CHAPTERS.map((c) => nr ? <details key={c} name="chapters" open={c === at}><summary>{head(c)}</summary><Lessons ch={c} go={shut} /></details> : <section key={c}><h3>{head(c)}</h3><Lessons ch={c} go={shut} /></section>)}</div>
    </div></dialog>}</>;
}
/** The lessons of one chapter: wrapped tabs on a laptop, "Lesson 3 of 8" with a list on a phone. */
export function ChapterNav({ ch, i }: { ch: Ch; i: number }) {
  const { t } = useI18n(); const nr = useNarrow('(max-width: 960px)'); const st = useStages(); const list = SIMS[ch];
  if (nr) return <nav className="lpick" aria-label={t('nav.sims')}><details key={i}><summary data-testid="lesson-of"><Mark s={st.of(ch, list[i][0])} /><b>{t('nav.of', { n: i + 1, m: list.length })}</b><span className="lall">{t('nav.list')}</span></summary><Lessons ch={ch} /></details></nav>;
  return <nav className="subnav" aria-label={t('nav.sims')}>{list.map(([s, id], j) => <NavLink key={s} to={`/ch${ch}/${s}`}><Mark s={st.of(ch, s)} /><span><bdi>{j + 1}</bdi> <Txt k={`${id}.title` as Key} terms={false} /></span></NavLink>)}</nav>;
}
