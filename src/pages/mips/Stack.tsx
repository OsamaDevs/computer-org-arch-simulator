import { depth, inside, TOP, type Frame as Fr } from '../../engine/mips/frames';
import { h32 } from '../../engine/mips/isa';
import type { Session } from '../../engine/mips/session';
import { Txt, useI18n } from '../../i18n';
import { CallPic } from './CallPic';
import type { Mips } from './useMips';

/** The stack before and after the last instruction that touched it. High addresses are on top. */
export function StackView({ m, src }: { m: Mips; src: string }) {
  const { t } = useI18n(); const s = m.ses.current, { snap, rec } = m.view; if (!snap || !s) return null; const n = depth(src) + 2; const pic = rec.pic; const sp = snap.r[29] >>> 0; const rows = Array.from({ length: n }, (_, i) => TOP - 4 * i);
  const word = (k: 0 | 1, i: number) => (pic ? pic.words[k][i] : s.word(rows[i])); const name = (k: 0 | 1, a: number) => (pic ? pic.names[k][a] : undefined); const spAt = (k: 0 | 1) => (pic ? pic.sp[k] : sp);
  const cell = (k: 0 | 1, a: number, i: number) => { const nm = name(k, a), at = spAt(k), live = a >= at && a < TOP; const v = word(k, i); return <td key={k} className={(live ? 'live' : 'free') + (pic && a === pic.hit && k === 1 ? ' hit' : '') + (k === 1 && pic?.frames[1].some((f) => a >= f.lo && a <= f.hi) ? ' fr' : '')}><span className="spp">{a === at ? '$sp →' : ''}</span><b>{nm === '$ra' ? h32(v) : v}</b><i>{live ? nm ?? '' : ''}</i></td>; };
  const f: Fr | undefined = pic?.frames[1][pic.frames[1].length - 1];
  return <section data-testid="stack"><h3 style={{ marginBottom: 6 }}>{t('mp.stackT')}</h3><p className="hint">↑ {t('mp.high')}</p>
    <div className="tablewrap stk" dir="ltr" tabIndex={0} role="region" aria-label={t('mp.stackT')}><table><thead><tr><th scope="col">{t('mp.addr')}</th><th scope="col">{t('mp.st.before')}</th><th scope="col">{t('mp.st.after')}</th></tr></thead><tbody>{rows.map((a, i) => <tr key={a}><th scope="row" title={h32(a)}>…{h32(a).slice(-4)}</th>{pic ? cell(0, a, i) : <td className="free" />}{cell(1, a, i)}</tr>)}</tbody></table></div><p className="hint">↓ {t('mp.low')}</p>
    <p className="stnote">{pic ? <><Txt k="mp.st.line" v={{ i: pic.text }} terms={false} /> {f ? <Txt k="mp.st.frame" v={{ f: f.of, n: (f.hi - f.lo) / 4 + 1 }} terms={false} /> : <Txt k="mp.st.none" terms={false} />}</> : <Txt k="mp.st.start" terms={false} />}</p></section>;
}
/** One line of a function, as short as possible. */
const text = (s: Session, a: number) => s.stmts.find((x) => x.addr === a)?.source.replace(/#.*/, '').replace(/^\s*\w+:\s*/, '').replace(/\s+/g, ' ').trim() ?? '';
/** Caller and called function side by side. The arrow of jr $ra goes where $ra points now. */
export function CallView({ m }: { m: Mips }) {
  const { t } = useI18n(); const s = m.ses.current, { snap, rec, stmts } = m.view; if (!snap || !s || !stmts.length) return null;
  const site = rec.show?.site ?? stmts.find((x) => x.word >>> 26 === 3)?.addr; if (site === undefined) return null; const from = inside(s, site), src = text(s, site), to = src.split(' ')[1], at = s.addr(to); const body = stmts.filter((x) => x.addr >= at && inside(s, x.addr) === to); const first = body.find((x) => x.part === 1), jr = body.filter((x) => x.text === 'jr $ra').pop(); if (!first || !jr) return null;
  const idle = rec.phase === 'idle', ra = snap.r[31] >>> 0, ret = site + 4; const seen = rec.phase === 'ret' ? (rec.wrong ?? ret) : idle ? ret : ra; const safe = rec.phase !== 'ret' && Object.entries(rec.names).some(([a, r]) => r === '$ra' && s.word(+a) >>> 0 === ret); const wrong = !idle && seen !== ret && !safe; const own = wrong && inside(s, seen) === to;
  const er = [from, '…', src, text(s, ret) || t('mp.call.end'), '…'], ed = [to + ':', text(s, first.addr), own ? text(s, seen) : '…', 'jr $ra']; const live = m.view.last?.stmt.addr;
  const now: [0 | 1, number] | undefined = live === site ? [0, 2] : live === ret ? [0, 3] : live === first.addr ? [1, 1] : live === jr.addr ? [1, 3] : undefined;
  const chain = ['main', ...rec.calls.map((c) => c.to)];
  return <section data-testid="calls"><h3 style={{ marginBottom: 6 }}>{t('mp.call.t')}</h3><p className="chain" dir="ltr">{chain.map((c, i) => <span key={i} className={i === chain.length - 1 ? 'on' : ''}>{i > 0 && '→ '}{c}</span>)}</p>
    <CallPic label={t('mp.call.t')} heads={[t('mp.call.er'), t('mp.call.ed')]} er={er} ed={ed} jal={2} jr={3} now={now} go={rec.phase === 'call' ? 'call' : rec.phase === 'ret' ? 'ret' : undefined} lost={wrong} own={own ? 2 : undefined} />
    <p className="stnote" data-testid="ranote">{idle ? <Txt k="mp.call.idle" v={{ f: to }} terms={false} /> : wrong ? <Txt k="mp.call.wrong" v={{ a: h32(seen), f: inside(s, seen), c: from }} terms={false} /> : seen !== ret ? <Txt k="mp.call.safe" v={{ a: h32(seen), f: inside(s, seen), c: from }} terms={false} /> : rec.phase === 'ret' ? <Txt k="mp.call.ret" v={{ f: to, c: from }} terms={false} /> : <Txt k="mp.call.in" v={{ a: h32(ra), c: from, f: to }} terms={false} />}</p></section>;
}
