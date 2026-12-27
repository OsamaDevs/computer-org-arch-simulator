import { useState } from 'react';
import { Link } from 'react-router-dom';
import { iso, Txt, useI18n, type Key } from '../i18n';
import { glossary } from '../i18n/dict';
import { TERMS } from '../i18n/terms';
import { CHAPTERS, SIMS } from '../registry';

const ALL = CHAPTERS.map((ch) => ({ ch, l: TERMS[ch].map(([term, slug, en, ar]) => ({ term, slug, id: SIMS[ch].find(([s]) => s === slug)![1], en: en ?? glossary[term][0], ar: ar ?? glossary[term][1] })) }));
/** Every term of the course, in both languages, with the lesson that teaches it. */
export default function Glossary() {
  const { t, lang } = useI18n(); const [q, setQ] = useState(''); const s = q.trim().toLowerCase();
  const hit = ALL.map((g) => ({ ...g, l: g.l.filter((x) => !s || [x.term, x.en, x.ar].some((v) => v.toLowerCase().includes(s))) })).filter((g) => g.l.length); const n = hit.reduce((a, g) => a + g.l.length, 0);
  return <div className="wrap"><h1>{t('gl.title')}</h1><p className="what" style={{ marginTop: 10 }}>{t('gl.what')}</p>
    <label className="field glfind"><span>{t('gl.find')}</span><input type="search" dir="auto" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" spellCheck={false} /></label>
    <p className="hint" role="status" data-testid="gl-count">{n ? t('gl.count', { n }) : t('gl.none')}</p>
    {hit.map((g) => <section key={g.ch} className="glch"><h2 className="h2">{t('ch.n', { n: g.ch })}: <Txt k={`ch.${g.ch}` as Key} terms={false} /></h2>
      <dl>{g.l.map((x) => { const both = [<p key="en" lang="en" dir="ltr">{x.en}</p>, <p key="ar" lang="ar" dir="rtl">{iso(x.ar)}</p>]; return <div key={x.term} data-term={x.term}><dt><bdi dir="ltr">{x.term}</bdi></dt><dd>{lang === 'ar' ? both.reverse() : both}</dd><dd><Link to={`/ch${g.ch}/${x.slug}`}><Txt k="gl.lesson" v={{ n: t(`${x.id}.title` as Key) }} terms={false} /></Link></dd></div>; })}</dl></section>)}</div>;
}
