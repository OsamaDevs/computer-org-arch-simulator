import { useState } from 'react';
import { LCOLS, LHEAD, passes, same, whyLoop, type LCol, type LoopSpec } from '../../engine/mips/loop';
import { REG } from '../../engine/mips/isa';
import { Txt, useI18n } from '../../i18n';
import { useNarrow } from '../../ui/kit';
import { T } from '../sheets/text';
import type { Program } from './programs';
import type { Mips } from './useMips';

/** The trace table of Sheet 4 Q2. The student writes the next pass first, then the machine runs that pass and compares. */
export function LoopTable({ m, p, spec }: { m: Mips; p: Program; spec: LoopSpec }) {
  const { t, lang } = useI18n(); const turn = useNarrow(); const [mine, setMine] = useState<Record<number, Partial<Record<LCol, string>>>>({}); const [d, setD] = useState<Partial<Record<LCol, string>>>({}); const { view: v } = m;
  const rows = passes(spec); const src = p.src.split('\n'); const test = src.findIndex((l) => /^\s*slt /.test(l)) + 1; const nx = v.next?.line; const setup = !!nx && p.setup.includes(nx); const a = v.snap?.r[REG.indexOf('$t1')] ?? spec.a;
  // At the start of a pass, $t1 says how many passes are finished.
  const done = !v.snap || setup ? 0 : v.ended ? rows.length : Math.min(rows.length - 1, a - spec.a - (nx !== test && nx !== undefined && nx > test + 2 ? 1 : 0)); const ready = !v.ended && !v.busy && !!v.snap && (setup || nx === test); const last = done > 0 ? done - 1 : -1; const yours = mine[last]; const bad = yours ? LCOLS.filter((c) => yours[c]?.trim() && !same(c, yours[c]!, rows[last])) : []; const said = yours && LCOLS.some((c) => yours[c]?.trim());
  const run = async () => { setMine((q) => ({ ...Object.fromEntries(Object.entries(q).filter(([k]) => +k < done)), [done]: d })); setD({}); if (setup) await m.until((s) => s.next()?.line === test); await m.until((s) => s.next()?.line === test); };
  const word = (c: LCol, x: string) => (c === 'lt' || c === 'br' ? t(x === 'yes' ? 'mp.yes' : 'mp.no') : x);
  const cell = (i: number, c: LCol) => { if (i < done) { const y = mine[i]?.[c]?.trim(); const r = word(c, rows[i][c]); return !y ? r : same(c, y, rows[i]) ? <>{r} <span className="mk yes" role="img" aria-label={t('sh.ok')}>✓</span></> : <><s>{word(c, y)}</s> <b>{r}</b></>; }
    if (i === done && ready) return c === 'lt' || c === 'br' ? <select className="cell" data-k={'lt' + c} aria-label={LHEAD[c][lang === 'ar' ? 1 : 0]} value={d[c] ?? ''} onChange={(e) => setD({ ...d, [c]: e.target.value })}><option value="">–</option><option value="yes">{t('mp.yes')}</option><option value="no">{t('mp.no')}</option></select> : <input className="cell" dir="ltr" inputMode="numeric" data-k={'lt' + c} aria-label={LHEAD[c][lang === 'ar' ? 1 : 0]} value={d[c] ?? ''} style={{ width: 52 }} maxLength={4} autoComplete="off" onChange={(e) => setD({ ...d, [c]: e.target.value })} />; return ''; };
  const show = rows.slice(0, Math.min(rows.length, done + 1)); const cls = (i: number, c: LCol) => (i === done && ready ? 'in' : c === 'lt' || c === 'br' ? 'tx' : '');
  return <form className="trace panel" data-testid="looptable" onSubmit={(e) => { e.preventDefault(); if (ready) void run(); }}><h3>{t('mp.lt.t')}</h3><p className="hint"><Txt k="mp.lt.hint" terms={false} /></p>
    <div className="gridwrap"><table className="qgrid" dir="ltr" aria-label={t('mp.lt.t')}>{turn
      ? <><thead><tr><th scope="col">{t('mp.lt.pass')}</th>{rows.map((_, i) => <th key={i} scope="col">{i + 1}</th>)}</tr></thead><tbody>{LCOLS.map((c) => <tr key={c}><th scope="row"><T x={LHEAD[c]} terms={false} /></th>{rows.map((_, i) => <td key={i} className={i < show.length ? cls(i, c) : ''}>{cell(i, c)}</td>)}</tr>)}</tbody></>
      : <><thead><tr><th scope="col">{t('mp.lt.pass')}</th>{LCOLS.map((c) => <th key={c} scope="col"><T x={LHEAD[c]} terms={false} /></th>)}</tr></thead><tbody>{rows.map((_, i) => <tr key={i} className={i === last ? 'cur' : ''}><td>{i + 1}</td>{LCOLS.map((c) => <td key={c} className={i < show.length ? cls(i, c) : ''}>{cell(i, c)}</td>)}</tr>)}</tbody></>}</table></div>
    {ready ? <div className="qbtns"><button className="btn primary" data-testid="loop-run">{t('mp.lt.run', { n: done + 1 })}</button></div> : <p className="hint">{t(v.ended ? 'mp.lt.end' : 'mp.lt.mid')}</p>}
    <div role="status" aria-live="polite">{said && <div className={'qfb ' + (bad.length ? 'no' : 'yes')} data-testid="loop-say"><b>{t(bad.length ? 'sh.no' : 'sh.ok')}</b>{bad.map((c) => <p key={c}><b><T x={LHEAD[c]} terms={false} /></b>: <T x={whyLoop(c, yours![c]!, rows[last], spec)} /></p>)}</div>}</div></form>;
}
