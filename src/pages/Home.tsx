import { Link } from 'react-router-dom';
import { Txt, useI18n, type Key } from '../i18n';
import { CHAPTERS, SIMS, type Ch } from '../registry';
import { load } from '../store';
import { useStages } from '../ui/progress';
/** Small line drawings of what each stage adds. */
const ART: Record<number, React.ReactNode> = {
  1: <><path className="s" d="M4 30H28" /><path d="M4 54H28" /><path d="M28 18H44a24 24 0 0 1 0 48H28z" /><path className="s" d="M68 42H82" /></>,
  2: <><path d="M26 10L58 24V60L26 74z" /><path d="M6 22H26M6 48H26M6 62H26" /><path className="s" d="M6 35H26L58 42H80" /><path className="c" d="M42 67V82" /></>,
  3: <><path d="M4 28H80V56H4zM23 28V56M42 28V56M61 28V56" /><text x="9" y="48">1</text><text x="28" y="48">0</text><text x="47" y="48">1</text><text x="66" y="48">1</text></>,
  4: <><path d="M8 10H40V28H8zM44 56H76V74H44z" /><path className="s" d="M24 28V42H60V56" /><path className="s" d="M54 49l6 7l6-7" /></>,
  5: <><path className="s" d="M8 8V76H76V8" /><path d="M24 8H60V22H24zM24 30H60V44H24zM24 52H60V66H24z" /><path className="c" d="M60 37H76" /></>,
  6: <><path d="M4 26H80V44H4zM18 26V44M32 26V44M46 26V44" /><path className="s" d="M4 26H18V44H4z" /><path className="c" d="M10 58H74M10 68H50" /></>,
  7: <><path d="M26 8H58V24H26zM26 52H58V72H26z" /><path className="s" d="M42 24V52" /><path className="c" d="M58 62H74V16H58" /></>,
};
/** The page the student left, with its name: a lesson, a question of a sheet, or a sheet. */
function useLast(): { to: string; name: string } | null {
  const { t } = useI18n(); const to = load('last') ?? ''; const c = /^\/ch(\d)\/([\w-]+)$/.exec(to), s = /^\/sheets\/(\w+)(?:#q(\d+))?/.exec(to);
  const id = c && SIMS[+c[1] as Ch]?.find(([x]) => x === c[2])?.[1];
  if (c && id) return { to, name: t('home.at', { n: c[1], l: t(`${id}.title` as Key) }) };
  if (s) return { to, name: s[1] === 'mixed' ? t('sh.mixed') : s[2] ? t('home.atq', { n: s[1], q: s[2] }) : t('sh.n', { n: s[1] }) };
  return null;
}
export function Home() {
  const { t } = useI18n(); const last = useLast(); const st = useStages(); const n = st.next, begun = st.all.some((l) => st.of(l.ch, l.slug) !== 'new');
  return <div className="wrap"><h1>{t('home.title')}</h1><p className="what" style={{ marginTop: 10 }}>{t('home.what')}</p>
    {last && <p style={{ marginTop: 14 }}><Link className="btn resume" data-testid="resume" to={last.to}><span><Txt k="home.resume" v={{ n: last.name }} terms={false} /></span></Link></p>}
    <div className="doors">
      <Link className="door" data-testid="door-learn" to={`/ch${n.ch}/${n.slug}`}><b>{t('home.learn')}</b><span>{t('home.learn.d', { n: st.all.length })}</span><small><Txt k={begun ? 'home.nextl' : 'home.first'} v={{ n: t('home.at', { n: n.ch, l: t(`${n.id}.title` as Key) }) }} terms={false} /></small></Link>
      <Link className="door" data-testid="door-sheets" to="/sheets"><b>{t('home.sheets')}</b><span>{t('home.sheets.d')}</span><small>{t('home.sheets.e')}</small></Link>
    </div>
    <h2 className="h2 homeh">{t('home.path')}</h2><p className="hint">{t('home.path.d', { n: st.total, m: st.all.length })}</p>
    <ol className="path">{CHAPTERS.map((c) => <li key={c}><Link to={`/ch${c}`}><span className="st" dir="ltr"><svg viewBox="0 0 84 84" aria-hidden="true">{ART[c]}</svg></span><i>{t('ch.n', { n: c })}</i><b><Txt k={`stage.${c}` as Key} terms={false} /></b><small><Txt k={`stage.${c}d` as Key} terms={false} /></small><small className="cnt" data-testid={`count-${c}`}>{t('st.count', { n: st.count(c), m: SIMS[c].length })}</small></Link></li>)}</ol>
    <h2 className="h2 homeh">{t('home.help')}</h2><p className="homelinks">{([['/glossary', 'gl.title', 'gl.short'], ['/symbols', 'sy.title', 'sy.short'], ['/mips', 'ch.mips', 'home.mips']] as [string, Key, Key][]).map(([to, k, d]) => <Link key={to} to={to}><b>{t(k)}</b><span>{t(d)}</span></Link>)}</p>
  </div>;
}
