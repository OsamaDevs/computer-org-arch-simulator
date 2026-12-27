/** Function calls: does a `jr $ra` go back to the caller? */
import { decode, h32, jumpTarget } from './isa';
import type { Session } from './session';
/** A function that calls another one without saving $ra returns to the wrong place. This finds that wrong return right after it happened. */
export function wrongReturn(s: Pick<Session, 'stmts' | 'last' | 'addr'>, fn: string): { want: number; got: number } | null {
  const l = s.last, from = s.addr(fn); if (!l || l.stmt.text !== 'jr $ra' || from < 0) return null;
  const starts = s.stmts.filter((x) => x.word >>> 26 === 3).map((x) => jumpTarget(x.addr, decode(x.word).addr26)); const end = Math.min(Infinity, ...starts.filter((a) => a > from));
  const call = s.stmts.find((x) => x.text === `jal ${h32(from)}`); if (!call || l.stmt.addr < from || l.stmt.addr >= end) return null;
  const want = call.addr + 4, got = l.after.pc >>> 0; return got === want ? null : { want, got };
}
