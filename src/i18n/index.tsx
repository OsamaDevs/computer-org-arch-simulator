import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { dict, glossary } from './dict';
import { words } from './words';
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
// U+200F marks the place where one run ends and the next begins, so it never belongs to a run.
const latinRun = /[^\u0600-\u06FF\u200F\s«»،؛؟.,:)](?:[^\u0600-\u06FF\u200F«»،؛؟\n]*[^\u0600-\u06FF\u200F\s«»،؛؟.,:(])?/g;
/** Where the left-to-right part of a run really starts and ends: no dangling "=" and no bracket whose partner is in the Arabic text. */
export function trimRun(r: string): [number, number] {
  let a = 0, b = r.length;
  for (;;) {
    const x = r.slice(a, b); let depth = 0, open = -1, extra = false; for (let i = 0; i < x.length; i++) { if (x[i] === '(') { if (!depth++) open = i; } else if (x[i] === ')') { if (depth) depth--; else extra = true; } }
    if (extra && x.endsWith(')')) b--; else if (depth && open === 0) a++; else if (/^[=+] /.test(x)) a++; else if (/ =$/.test(x)) b--; else if (/^\s/.test(x)) a++; else if (/\s$/.test(x)) b--; else return [a, b];
  }
}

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
/** "F (Name" whose bracket closes later, in the Arabic text, is two runs: the bracket then belongs to the Arabic sentence. */
const atBracket = (r: string): string[] => { let open = -1, depth = 0; for (let i = 0; i < r.length; i++) { if (r[i] === '(') { if (!depth++) open = i; } else if (r[i] === ')' && depth) depth--; } return depth && open > 0 && r[open - 1] === ' ' ? [r.slice(0, open - 1), r.slice(open)] : [r]; };
/** Split Arabic text into plain parts and left-to-right runs (Latin words, digits, code). */
export function runs(s: string): [string, boolean][] {
  const out: [string, boolean][] = []; let last = 0;
  for (const m of s.matchAll(latinRun)) {
    let at = m.index;
    for (const piece of m[0].split(/(?<=[^.\s]{2}\.) (?=[A-Z])/).flatMap(atBracket)) {
      const [a, b] = trimRun(piece);
      if (a < b) { if (at + a > last) out.push([s.slice(last, at + a), false]); out.push([piece.slice(a, b), true]); last = at + b; }
      at += piece.length + 1;
    }
  }
  if (last < s.length) out.push([s.slice(last), false]);
  return out;
}
const Run = ({ s, children }: { s: string; children: ReactNode }) => <bdi dir="ltr" className={s.length < 25 ? 'run' : undefined}>{children}</bdi>;
/** Isolate Latin, digits and code inside Arabic text so they keep left-to-right order. */
export function iso(s: string): ReactNode[] { return runs(s).map(([x, l], i) => (l ? <Run key={i} s={x}>{x}</Run> : x)); }
/** A short label that may mix Arabic with symbols such as $t1. */
export function Lab({ s }: { s: ReactNode }) { const { lang } = useI18n(); return <>{lang === 'ar' && typeof s === 'string' ? iso(s) : s}</>; }
/** A function name or table word: the English term, with a short Arabic gloss after it in Arabic mode. */
export function Gloss({ s }: { s: ReactNode }) { const { lang } = useI18n(); const g = lang === 'ar' && typeof s === 'string' ? words[s] : undefined; return g ? <><bdi dir="ltr">{s}</bdi> <small className="gloss" dir="rtl">{g}</small></> : <>{s}</>; }
/** The same for a value inside a sentence. */
export const glossed = (lang: Lang, s: string) => (lang === 'ar' && words[s] ? `${s}، ${words[s]}` : s);
/** Rich sentence: glossary terms get a tooltip at first use, code is isolated in Arabic. */
export function Rich({ s, terms: withTerms = true }: { s: string; terms?: boolean }) {
  const { lang } = useI18n();
  if (!withTerms) return <>{lang === 'ar' ? iso(s) : s}</>;
  const seen = new Set<string>();
  const mark = (x: string) => { const out: ReactNode[] = []; let last = 0;
    for (const m of x.matchAll(termRe)) { if (seen.has(m[1])) continue; seen.add(m[1]); out.push(x.slice(last, m.index), <Term key={m.index} name={m[1]} />); last = m.index + m[0].length; }
    out.push(x.slice(last)); return out; };
  const out = lang === 'ar' ? runs(s).map(([x, l], i) => (l ? <Run key={i} s={x}>{mark(x)}</Run> : x)) : mark(s);
  return <>{out}</>;
}
export function Txt({ k, v, terms = true }: Msg & { terms?: boolean }) { return <Rich s={useI18n().t(k, v)} terms={terms} />; }
