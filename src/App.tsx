import { Component, lazy, Suspense, useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { Link, Navigate, NavLink, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { translate, Txt, useI18n, type Key } from './i18n';
import { CHAPTERS, SIMS, type Ch } from './registry';
import { load, save } from './store';
import { Icon } from './ui/icons';
import { ChapterNav, Menu } from './ui/nav';
import { begin } from './ui/progress';
import { Home } from './pages/Home';
import { About } from './pages/About';

type Page = ComponentType<{ slug: string }>;
const pages: Record<Ch, Page> = {
  1: lazy(() => import('./pages/ch1')), 2: lazy(() => import('./pages/ch2')), 3: lazy(() => import('./pages/ch3')), 4: lazy(() => import('./pages/ch4')),
  5: lazy(() => import('./pages/ch5')), 6: lazy(() => import('./pages/ch6')), 7: lazy(() => import('./pages/ch7')),
};
const Mips = lazy(() => import('./pages/mips'));
const Sheets = lazy(() => import('./pages/sheets'));
const Glossary = lazy(() => import('./pages/Glossary'));
const Symbols = lazy(() => import('./pages/Symbols'));

class Guard extends Component<{ children: ReactNode; at: string }, { bad: string | null }> {
  state = { bad: null as string | null };
  static getDerivedStateFromError() { return { bad: 'x' }; }
  componentDidUpdate(p: { at: string }) { if (p.at !== this.props.at && this.state.bad) this.setState({ bad: null }); }
  render() { const l = document.documentElement.lang === 'ar' ? 'ar' : 'en'; return this.state.bad ? <div className="wrap"><h1>{translate(l, 'err.title')}</h1><p><button className="btn" onClick={() => location.reload()}>{translate(l, 'err.retry')}</button></p></div> : this.props.children; }
}
function Theme() {
  const { t } = useI18n();
  const [dark, set] = useState(() => { const s = load('theme'); return s ? s === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; });
  useEffect(() => { document.documentElement.dataset.theme = dark ? 'dark' : 'light'; }, [dark]);
  return <button className="tool" aria-label={t(dark ? 'nav.light' : 'nav.dark')} onClick={() => { set(!dark); save('theme', dark ? 'light' : 'dark'); }}><Icon n={dark ? 'sun' : 'moon'} /></button>;
}
function Chapter() {
  const { ch, slug } = useParams(); const { t } = useI18n();
  const n = Number(ch?.slice(2)) as Ch; const list = SIMS[n];
  const i = list?.findIndex(([s]) => s === slug) ?? -1;
  const { pathname } = useLocation();
  useEffect(() => { if (i >= 0) save('last', pathname); }, [pathname, i]);
  if (!list) return <Missing />;
  if (!slug) return <Navigate to={`/${ch}/${list[0][0]}`} replace />;
  if (i < 0) return <Missing />;
  const P = pages[n];
  const flat = CHAPTERS.flatMap((c) => SIMS[c].map(([s, id]) => ({ to: `/ch${c}/${s}`, id }))); const at = flat.findIndex((f) => f.to === `/ch${n}/${slug}`);
  const link = (o: number, k: 'nav.next' | 'nav.prev') => flat[at + o] ? <Link to={flat[at + o].to}><span><Txt k={k} v={{ n: t(`${flat[at + o].id}.title` as Key) }} terms={false} /></span></Link> : <span />;
  return (
    <div className="wrap">
      <div className="chaphead"><strong>{t('ch.n', { n })}</strong><p><Txt k={`ch.${n}` as Key} terms={false} /></p></div>
      <ChapterNav ch={n} i={i} />
      <div onClickCapture={() => begin(n, slug)} onInputCapture={() => begin(n, slug)}><Suspense fallback={<p role="status">{t('load.wait')}</p>}><P key={slug} slug={slug} /></Suspense></div>
      <div className="nextprev">{link(-1, 'nav.prev')}{link(1, 'nav.next')}</div>
    </div>
  );
}
const TITLES: Record<string, Key> = { '/mips': 'ch.mips', '/glossary': 'gl.title', '/symbols': 'sy.title', '/about': 'about.title' };
const sheetName = (t: ReturnType<typeof useI18n>['t'], p: string) => { const m = /^\/sheets(?:\/(\w+))?$/.exec(p); return !m ? null : m[1] === 'mixed' ? t('sh.mixed') : m[1] ? t('sh.n', { n: m[1] }) : t('sh.title'); };
function Missing() { const { t } = useI18n(); return <div className="wrap"><h1>{t('404.title')}</h1><p><Link to="/">{t('404.home')}</Link></p></div>; }

export function App() {
  const { t, lang, setLang } = useI18n(); const loc = useLocation();
  useEffect(() => { window.scrollTo(0, 0); const m = /^\/ch(\d)\/([^/]+)/.exec(loc.pathname); const id = m && SIMS[+m[1] as Ch]?.find(([s]) => s === m[2])?.[1];
    document.title = [id ? t(`${id}.title` as Key) : loc.pathname in TITLES ? t(TITLES[loc.pathname]) : sheetName(t, loc.pathname), t('app.name')].filter(Boolean).join(' | '); }, [loc.pathname, t]);
  return <>
    <a className="skip" href="#main">{t('app.skip')}</a>
    <header className="top"><Menu /><Link className="brand" to="/" aria-label={t('app.name')}><span className="long">{t('app.name')}</span><span className="brief">CE2411</span></Link>
      <nav aria-label={t('nav.main')}>{CHAPTERS.map((c) => <NavLink key={c} to={`/ch${c}`} aria-label={`${t('ch.n', { n: c })}: ${t(`ch.${c}` as Key)}`}><span><bdi>{c}</bdi> {t(`stage.${c}` as Key)}</span></NavLink>)}</nav>
      <NavLink className="tool" to="/sheets">{t('nav.sheets')}</NavLink><NavLink className="tool tomips" to="/mips">{t('nav.mips')}</NavLink>
      <button className="tool" data-testid="lang" lang={lang === 'en' ? 'ar' : 'en'} onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}>{t('nav.lang')}</button><Theme />
    </header>
    <main id="main"><Guard at={loc.pathname}><Routes>
      <Route path="/" element={<Home />} /><Route path="/about" element={<About />} />
      <Route path="/mips" element={<Suspense fallback={<p className="wrap" role="status">{t('load.wait')}</p>}><Mips /></Suspense>} />
      {([['/glossary', Glossary], ['/symbols', Symbols]] as const).map(([p, P]) => <Route key={p} path={p} element={<Suspense fallback={<p className="wrap" role="status">{t('load.wait')}</p>}><P /></Suspense>} />)}
      {['/sheets', '/sheets/:n'].map((p) => <Route key={p} path={p} element={<Suspense fallback={<p className="wrap" role="status">{t('load.wait')}</p>}><Sheets /></Suspense>} />)}
      <Route path="/:ch" element={<Chapter />} /><Route path="/:ch/:slug" element={<Chapter />} /><Route path="*" element={<Missing />} />
    </Routes></Guard></main>
    <footer className="wrap foot"><Link to="/glossary">{t('gl.title')}</Link><Link to="/symbols">{t('sy.title')}</Link><Link to="/about">{t('nav.about')}</Link></footer>
  </>;
}
