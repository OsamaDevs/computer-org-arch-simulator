import { useCallback, useEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n';
import { Icon } from './icons';

export interface Timeline<S> {
  s: S; set: (s: S | ((p: S) => S)) => void; step: () => void; back: () => void; reset: () => void; load: (s: S) => void;
  commit: (s: S) => void; canBack: boolean; canStep: boolean; playing: boolean; toggle: () => void; speed: number; setSpeed: (n: number) => void; tick: number;
}
/** State with a clock. Step pushes the whole previous state, so Back restores it exactly. */
export function useTimeline<S>(initial: S, next: (s: S) => S, done?: (s: S) => boolean): Timeline<S> {
  const [st, setSt] = useState<{ s: S; past: S[]; origin: S; tick: number }>({ s: initial, past: [], origin: initial, tick: 0 });
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const fn = useRef(next); fn.current = next;
  const isDone = useRef(done); isDone.current = done;
  const step = useCallback(() => setSt((p) => (isDone.current?.(p.s) ? p : { ...p, s: fn.current(p.s), past: [...p.past.slice(-4000), p.s], tick: p.tick + 1 })), []);
  const over = done?.(st.s) ?? false;
  useEffect(() => {
    if (!playing) return;
    if (over) { setPlaying(false); return; }
    const id = setInterval(step, 1000 / speed);
    return () => clearInterval(id);
  }, [playing, speed, step, over]);
  return {
    s: st.s, tick: st.tick, step, canBack: st.past.length > 0, canStep: !over, playing, speed, setSpeed,
    set: (v) => setSt((p) => ({ ...p, s: typeof v === 'function' ? (v as (p: S) => S)(p.s) : v })),
    commit: (s) => setSt((p) => ({ ...p, s, past: [...p.past, p.s], tick: p.tick + 1 })),
    back: () => { setPlaying(false); setSt((p) => (p.past.length ? { ...p, s: p.past[p.past.length - 1], past: p.past.slice(0, -1), tick: p.tick + 1 } : p)); },
    reset: () => { setPlaying(false); setSt((p) => ({ ...p, s: p.origin, past: [], tick: p.tick + 1 })); },
    load: (s) => { setPlaying(false); setSt((p) => ({ s, past: [], origin: s, tick: p.tick + 1 })); },
    toggle: () => setPlaying((p) => !p),
  };
}
export function TimeBar<S>({ tl, children, stepLabel }: { tl: Timeline<S>; children?: React.ReactNode; stepLabel?: string }) {
  const { t } = useI18n();
  return (
    <div className="timebar" role="group" aria-label={t('time.group')}>
      <button className="btn primary" onClick={tl.step} disabled={!tl.canStep} data-testid="step"><Icon n="step" />{stepLabel ?? t('time.step')}</button>
      {children}
      <button className="btn" onClick={tl.back} disabled={!tl.canBack} data-testid="back"><Icon n="back" />{t('time.back')}</button>
      <button className="btn" onClick={tl.toggle} disabled={!tl.canStep} aria-pressed={tl.playing} data-testid="play"><Icon n={tl.playing ? 'pause' : 'play'} />{t(tl.playing ? 'time.pause' : 'time.play')}</button>
      <button className="btn" onClick={tl.reset} data-testid="reset"><Icon n="reset" />{t('time.reset')}</button>
      <Speed value={tl.speed} onChange={tl.setSpeed} />
    </div>
  );
}
export function Speed({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const { t } = useI18n();
  return (
    <label className="speed">{t('time.speed')}
      <select value={value} onChange={(e) => onChange(+e.target.value)} dir="ltr">
        {[0.5, 1, 2, 4, 10].map((n) => <option key={n} value={n}>{n}×</option>)}
      </select>
    </label>
  );
}
