import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { dict, glossary } from './dict';
import { load, save } from '../store';

export type Lang = 'en' | 'ar';
export type Key = keyof typeof dict;
export type Params = Record<string, string | number>;
/** A sentence to show: a dictionary key plus the live values it mentions. */
export interface Msg { k: Key; v?: Params }

export function translate(lang: Lang, k: Key, v?: Params): string {
  const s = dict[k]?.[lang === 'en' ? 0 : 1] ?? k;
  return v ? s.replace(/\{(\w+)\}/g, (m, p: string) => (p in v ? String(v[p]) : m)) : s;
}
interface Ctx { lang: Lang; setLang: (l: Lang) => void; t: (k: Key, v?: Params) => string }
const C = createContext<Ctx>({ lang: 'en', setLang: () => {}, t: (k, v) => translate('en', k, v) });

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => (load('lang') === 'ar' ? 'ar' : 'en'));
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    save('lang', lang);
  }, [lang]);
  const value = useMemo<Ctx>(() => ({ lang, setLang, t: (k, v) => translate(lang, k, v) }), [lang]);
  return <C.Provider value={value}>{children}</C.Provider>;
}
export const useI18n = () => useContext(C);

const terms = Object.keys(glossary).sort((a, b) => b.length - a.length);
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const termRe = new RegExp(`(?<![\\w$'])(${terms.map(esc).join('|')})(?![\\w'])`, 'g');
const latinRun = /[^\u0600-\u06FF\s«»،؛؟.,:()](?:[^\u0600-\u06FF«»،؛؟\n]*[^\u0600-\u06FF\s«»،؛؟.,:(])?/g;

export function Term({ name, children }: { name: string; children?: ReactNode }) {
  const { lang } = useI18n();
  const [open, setOpen] = useState(false);
  const def = glossary[name];
  if (!def) return <>{children ?? name}</>;
  return (
    <span role="button" tabIndex={0} className="term" aria-expanded={open} onClick={() => setOpen(true)} onBlur={() => setOpen(false)}
      onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)} onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen((o) => !o); } }}>
      {children ?? name}
      {open && <span className="tip" role="tooltip" dir={lang === 'ar' ? 'rtl' : 'ltr'}>{lang === 'ar' ? iso(def[1]) : def[0]}</span>}
    </span>
  );
}
/** Isolate Latin, digits and code inside Arabic text so they keep left-to-right order. */
export function iso(s: string): ReactNode[] {
  const out: ReactNode[] = []; let last = 0;
  for (const m of s.matchAll(latinRun)) {
    if (m.index > last) out.push(s.slice(last, m.index));
    out.push(<bdi key={m.index} dir="ltr">{m[0]}</bdi>); last = m.index + m[0].length;
  }
  out.push(s.slice(last));
  return out;
}
/** Rich sentence: glossary terms get a tooltip at first use, code is isolated in Arabic. */
export function Txt({ k, v, terms: withTerms = true }: Msg & { terms?: boolean }) {
  const { lang, t } = useI18n();
  const s = t(k, v);
  const seen = new Set<string>();
  const plain = (x: string) => (lang === 'ar' ? iso(x) : [x]);
  if (!withTerms) return <>{plain(s)}</>;
  const out: ReactNode[] = []; let last = 0;
  for (const m of s.matchAll(termRe)) {
    if (seen.has(m[1])) continue;
    seen.add(m[1]);
    out.push(<span key={'s' + m.index}>{plain(s.slice(last, m.index))}</span>, <Term key={m.index} name={m[1]} />);
    last = m.index + m[0].length;
  }
  out.push(<span key="end">{plain(s.slice(last))}</span>);
  return <>{out}</>;
}
