import { useState, type ReactNode } from 'react';
import type { Own } from '../../engine/own';
import { check } from '../../engine/sheets/check';
import type { Answer, Report } from '../../engine/sheets/types';
import { useI18n } from '../../i18n';
import { load, save } from '../../store';
import { Seg } from '../../ui/kit';
import { Says, T } from '../sheets/text';
import { GridView } from '../sheets/work';

/** The steps as empty boxes. `seen` is true once the simulator may show its own steps: after a right answer, after "Show me", or always when the student prefers that. */
export function useOwn(o: Own | null): { seen: boolean; view: ReactNode } {
  const { t } = useI18n(); const id = o ? JSON.stringify(o.grid) : ''; const [show, setShow] = useState(() => load('own') === 'show'); const [at, setAt] = useState(id); const [a, setA] = useState<Answer>({}); const [r, setR] = useState<Report | null>(null); const [open, setOpen] = useState(false);
  if (at !== id) { setAt(id); setA({}); setR(null); setOpen(false); }
  const seen = !o || show || open || !!r?.ok; const w = { a, r, id: 'own', set: (k: string, v: string) => { setA({ ...a, [k]: v }); setR(r?.cells && k in r.cells ? { ...r, cells: Object.fromEntries(Object.entries(r.cells).filter(([z]) => z !== k)) } : r); } };
  const view = o && <form className="own" data-testid="own" onSubmit={(e) => { e.preventDefault(); setR(check({ t: 'grid', grid: o.grid }, a)); }}>
    <Seg label={t('own.l')} value={show ? 1 : 0} ltr={false} onChange={(v) => { save('own', v ? 'show' : 'me'); setShow(!!v); }} options={[{ v: 0, l: t('own.me') }, { v: 1, l: t('own.show') }]} />
    {!show && <><p><T x={o.ask} /></p><GridView g={o.grid} w={w} label={t('own.l')} />
      {!seen && <div className="qbtns"><button className="btn primary" data-testid="own-check">{t('sh.check')}</button><button type="button" className="btn" data-testid="own-open" onClick={() => setOpen(true)}>{t('own.open')}</button></div>}</>}
    <div role="status" aria-live="polite">{r && !show && <div className={'qfb ' + (r.ok ? 'yes' : 'no')} data-testid="own-say"><b>{t(r.ok ? 'sh.ok' : r.empty || Object.values(r.cells ?? {}).every(Boolean) ? 'sh.sofar' : 'sh.no')}</b>{r.say.map((s, i) => <p key={i}><Says s={s} /></p>)}</div>}{!seen && !r && <p className="hint">{t('own.wait')}</p>}</div>
  </form>;
  return { seen, view };
}
