import { useCallback, useEffect, useRef, useState } from 'react';
import type { AsmError, Ran, RunError, Session, Stmt } from '../../engine/mips/session';
import type { Snap } from '../../engine/mips/explain';
import type { Msg } from '../../i18n';
import { REC0, record, words, type Rec } from '../../engine/mips/frames';

export interface View {
  loaded: boolean; busy: boolean; src: string | null; errors: AsmError[]; stmts: Stmt[]; snap: Snap | null; last: Ran | null; next: Stmt | null; error: RunError | null;
  ended: boolean; canBack: boolean; usesSyscall: boolean; console: string; status: Msg | null; asking: string | null; v: number;
  /** The registers belong to the last program that did assemble. */ stale: boolean;
  /** The lesson has reached the point it wants to show, so Step and Run wait. */ stopped: boolean;
  /** What happened to the stack and to the calls, when the lesson asks for it. */ rec: Rec;
}
const EMPTY: View = { loaded: false, busy: false, src: null, errors: [], stmts: [], snap: null, last: null, next: null, error: null, ended: false, canBack: false, usesSyscall: false, console: '', status: null, asking: null, v: 0, stale: false, stopped: false, rec: REC0 };
/** The MARS engine is large, so it is fetched only by pages that run MIPS code. */
const engine = () => import('../../engine/mips/session');
export function useMips(initial?: string, guard?: (s: Session) => boolean, /** Words of the stack to record at every step, for a program with calls or pushes. */ watchStack?: number) {
  const watch = useRef(guard); watch.current = guard; const hist = useRef<Rec[]>([]); const deep = useRef(watchStack); deep.current = watchStack;
  const one = useCallback(async (s: Session) => { const n = deep.current; if (n === undefined) return s.step(); const b = words(s, n); await s.step(); hist.current.push(record(hist.current[hist.current.length - 1] ?? REC0, s, b)); }, []);
  const ses = useRef<Session | null>(null); const [view, setView] = useState<View>(EMPTY); const lock = useRef<Promise<unknown>>(Promise.resolve());
  const cancel = useRef(false); const answer = useRef<((s: string) => void) | null>(null);
  const show = useCallback((status: Msg | null, over: Partial<View> = {}) => {
    const s = ses.current; if (!s) return;
    setView((p) => ({ loaded: true, busy: false, src: p.src, errors: s.errors, stmts: s.stmts, snap: s.errors.length ? p.snap : s.snap(), stale: s.errors.length > 0, stopped: !s.errors.length && !!watch.current?.(s), last: s.last, rec: hist.current[hist.current.length - 1] ?? REC0, next: s.errors.length ? null : s.next(), error: s.error, ended: !s.errors.length && s.ended, canBack: !s.errors.length && s.canBack, usesSyscall: s.usesSyscall, console: s.console, status, asking: null, v: p.v + 1, ...over }));
  }, []);
  const queue = useCallback((f: () => Promise<void>) => { const r = lock.current.then(f, f); lock.current = r.catch(() => {}); return r; }, []);
  const assemble = useCallback((src: string) => { cancel.current = true; ses.current?.halt(); answer.current?.('0'); return queue(async () => {
    const { Session } = await engine(); cancel.current = false; const s = new Session(src); ses.current = s; hist.current = [];
    s.ask = (kind) => { show(null, { asking: kind, busy: true }); return new Promise((res) => { answer.current = (x) => { answer.current = null; setView((p) => ({ ...p, asking: null })); res(x); }; }); };
    show(s.errors.length ? { k: 'mp.errs', v: { n: s.errors.length } } : s.stmts.length ? { k: 'mp.ready', v: { n: s.stmts.length } } : { k: 'mp.empty' }, { src });
  }); }, [queue, show]);
  const step = useCallback(() => queue(async () => { const s = ses.current; if (s) await one(s); show(s?.ended && !s.error ? { k: 'mp.ended' } : null); }), [queue, show, one]);
  const back = useCallback(() => queue(async () => { await ses.current?.back(); hist.current.pop(); show(null); }), [queue, show]);
  /** Steps at least once, then until `stop` says so, the program ends or something goes wrong. */
  const until = useCallback((stop: (s: Session) => boolean) => queue(async () => { const s = ses.current; if (!s) return; for (let i = 0; i < 500; i++) { await one(s); if (s.ended || s.error || stop(s)) break; } show(s.ended && !s.error ? { k: 'mp.ended' } : null); }), [queue, show, one]);
  /** speed: instructions per second, or 0 for as fast as possible. */
  const run = useCallback((speed: number, bps: ReadonlySet<number>) => queue(async () => {
    const s = ses.current; if (!s) return; cancel.current = false; const from = s.steps; const n = () => (s.steps - from).toLocaleString('en');
    show({ k: 'mp.running', v: { n: 0 } }, { busy: true }); let why: string = 'stopped';
    if (speed === 0 && !watch.current && deep.current === undefined) why = await s.run(bps, () => { if (!cancel.current) show({ k: 'mp.running', v: { n: n() } }, { busy: true }); });
    else while (!cancel.current) {
      await one(s); if (s.error) { why = 'error'; break; } if (s.ended) { why = 'end'; break; } if (watch.current?.(s)) { why = 'guard'; break; }
      const nx = s.next(); if (nx && nx.part === 1 && bps.has(nx.line)) { why = 'break'; break; }
      show({ k: 'mp.running', v: { n: n() } }, { busy: true }); await new Promise((r) => setTimeout(r, speed ? 1000 / speed : 0));
    }
    if (ses.current !== s) return;
    show(why === 'end' ? { k: 'mp.ended' } : why === 'break' ? { k: 'mp.break', v: { n: s.next()?.line ?? 0 } } : why === 'limit' ? { k: 'mp.limit', v: { n: n() } } : why === 'error' || why === 'guard' ? null : { k: 'mp.stopped', v: { n: n() } });
  }), [queue, show, one]);
  const stop = useCallback(() => { cancel.current = true; ses.current?.halt(); answer.current?.('0'); }, []);
  useEffect(() => { if (initial !== undefined) void assemble(initial); }, [initial, assemble]);
  useEffect(() => () => { cancel.current = true; ses.current?.halt(); answer.current?.('0'); }, []);
  return { view, ses, assemble, step, back, run, until, stop, send: (s: string) => answer.current?.(s) };
}
export type Mips = ReturnType<typeof useMips>;
