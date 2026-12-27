import { isTx } from '../../engine/sheets/make';
import type { Lbl, Say, Tx } from '../../engine/sheets/types';
import { iso, Rich, Txt, useI18n, type Key, type Lang } from '../../i18n';
export const pick = (lang: Lang, l: Lbl) => (isTx(l) ? l[lang === 'ar' ? 1 : 0] : l);
/** A sheet sentence in the chosen language. */
export function T({ x, terms = true }: { x: Tx; terms?: boolean }) { return <Rich s={pick(useI18n().lang, x)} terms={terms} />; }
/** A label: words follow the language, code stays left to right. It sets its own direction, because it often stands inside a drawing that reads left to right. */
export function L({ l }: { l: Lbl }) { const { lang } = useI18n(); return isTx(l) ? (lang === 'ar' ? <bdi dir="rtl">{iso(l[1])}</bdi> : <>{l[0]}</>) : <bdi dir="ltr">{l}</bdi>; }
export function Says({ s }: { s: Say }) { return isTx(s) ? <T x={s} /> : <Txt k={(s as { k: Key }).k} v={(s as { v?: Record<string, string | number> }).v} />; }
