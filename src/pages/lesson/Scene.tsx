/** Draws one scene of a guided example. Nothing here is typed in by hand: the scene is data. */
import type { Bits, Scene, Stack } from '../../engine/lessons/scene';
import { isTx } from '../../engine/sheets/make';
import type { Lbl } from '../../engine/sheets/types';
import { useI18n } from '../../i18n';
import { KPic } from '../../ui/KPic';
import { Net } from '../../ui/Net';
import { CallPic } from '../mips/CallPic';
import { L } from '../sheets/text';
import { BoardPic } from '../wire/Board';

const cl = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');
const MARK: Record<string, string> = { k: 'keep', c: 'clear', s: 'set', f: 'flip', n: 'new' };
const Row = ({ b }: { b: Bits }) => <tr><th scope="row"><bdi dir="auto"><L l={b.l} /></bdi></th>{b.b.split('').map((c, i) => <td key={i} className={cl('sbit', c === '1' && 'one', b.m?.[i] && MARK[b.m[i]])}>{c}</td>)}<td className="sd">{b.d && <L l={b.d} />}</td></tr>;
const Pile = ({ s }: { s: Stack }) => <figure><figcaption><L l={s.h} /></figcaption><table><tbody>{s.rows.map((r, i) => <tr key={i} className={cl(r.on && 'on', r.fr && 'fr', i > s.sp && 'free')}><th scope="row">{i === s.sp && <b>$sp →</b>}<span>{r.a}</span></th><td><bdi dir="auto"><L l={r.v} /></bdi>{r.n && <i>{r.n}</i>}</td></tr>)}</tbody></table></figure>;

export function SceneFig({ s, label }: { s: Scene; label: string }) {
  const { t, lang } = useI18n(); /* A scene reads left to right, like code. A sentence in it follows the language. */ const dirOf = (l: Lbl) => (lang === 'ar' && isTx(l) ? 'rtl' : 'ltr');
  return <div className="scene" dir="ltr" role="group" aria-label={label}>
    {s.net && <Net net={s.net.net} vals={s.net.v} label={label} kind={(n) => (s.net!.ctl?.includes(n) ? 'control' : 'data')} focus={s.net.focus} tight />}
    {s.map && <KPic n={s.map.n} f={s.map.f} groups={s.map.groups ?? []} sel={s.map.sel} label={label} />}
    {s.wire && <BoardPic spec={s.wire.spec} b={s.wire.b} lit={s.wire.lit} label={label} />}
    {s.c && <p className="sc-c"><small>C</small><code>{s.c}</code></p>}
    {s.layers && <div className="sc-layers">{s.layers.map((l, i) => <div key={i} className={cl('sl', l.on && 'on', !l.s && 'dim')}><b><L l={l.t} /></b>{l.s && <span><L l={l.s} /></span>}</div>)}</div>}
    {s.code && <ol className="sc-code">{s.code.map((l, i) => <li key={i} className={cl(l.on && 'on', l.off && 'off', l.l.length + (l.cm?.length ?? 0) > 33 && 'two')} style={{ ['--in' as never]: `${/^(\w+:)?\s*/.exec(l.l)![0].length}ch` }}>{l.off ? <span aria-hidden="true">…</span> : <><code>{l.l}</code>{l.cm && <i>{l.cm}</i>}</>}</li>)}</ol>}
    {s.call && <CallPic label={t('mp.call.t')} heads={[t('mp.call.er'), t('mp.call.ed')]} er={s.call.er} ed={s.call.ed} jal={s.call.jal} jr={s.call.jr} go={s.call.go} now={s.call.on} />}
    {!!s.regs?.length && <ul className="sc-regs">{s.regs.map((r, i) => <li key={i} className={cl(r.on && 'on', r.v.length > 7 && 'long')}><span><b><L l={r.n} /></b>{r.c && <small>(<L l={r.c} />)</small>}</span><code>{r.v || ' '}</code></li>)}</ul>}
    {s.fields && <div className="sc-fields">{s.fields.map((f) => <div key={f.n} className={cl(f.on && 'on')} style={{ flexGrow: f.w }}><b>{f.n}</b><code>{f.v || '·'.repeat(f.w)}</code><small>{f.s || ' '}</small></div>)}</div>}
    {s.bits && <table className="sc-bits"><tbody>{s.bits.map((b, i) => <Row key={i} b={b} />)}</tbody></table>}
    {s.mem && <table className="sc-mem">{s.mem.h && <caption><L l={s.mem.h} /></caption>}<tbody>{s.mem.rows.map((r) => <tr key={r.a} className={cl(r.on && 'on')}><th scope="row">{r.a}</th><td>{r.v}</td><td className="sn">{r.n}</td></tr>)}</tbody></table>}
    {s.grid && <table className="sc-grid" dir={lang === 'ar' ? 'rtl' : undefined}>{s.grid.head && <thead><tr>{s.grid.head.map((h, i) => <th key={i} scope="col"><L l={h} /></th>)}</tr></thead>}<tbody>{s.grid.rows.map((r, i) => <tr key={i} className={cl(s.grid!.on?.includes(i) && 'on')}>{r.map((c, j) => <td key={j}><L l={c} /></td>)}</tr>)}</tbody></table>}
    {s.stacks && <div className="sc-stacks">{s.stacks.map((p, i) => <Pile key={i} s={p} />)}</div>}
    {s.note && <p className="sc-note" dir={dirOf(s.note)}><L l={s.note} /></p>}
  </div>;
}
