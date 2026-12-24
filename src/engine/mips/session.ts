import { isRuntimeError, makeMipsFromFiles, type JsMips, type StopReason } from '@specy/mips';
import { decode } from './isa';
import type { Snap } from './explain';

export interface Stmt { addr: number; word: number; line: number; source: string; text: string; /** Position inside the expansion of one source line. */ part: number; parts: number }
export interface AsmError { line: number; col: number; msg: string; kind: 'op' | 'operands' | 'symbol' | 'range' | 'other' }
export interface Ran { stmt: Stmt; before: Snap; after: Snap }
export interface RunError { line: number; addr: number; msg: string; kind: 'overflow' | 'align' | 'address' | 'other' }
export const TEXT = 0x400000, DATA = 0x10010000, GP = 0x10008000, SP = 0x7fffeffc;
const CHUNK = 20000;
/** Pause a run that is probably an endless loop. */
export const RUN_LIMIT = 5_000_000;
const plain = (m: string): AsmError['kind'] => (/not a recognized operator/.test(m) ? 'op' : /operands|operand is of incorrect type/i.test(m) ? 'operands' : /symbol|label/i.test(m) ? 'symbol' : /range/i.test(m) ? 'range' : 'other');

/** The assembler shares state between instances, so exactly one Session is alive at a time. */
let live: Session | null = null;
export class Session {
  readonly errors: AsmError[]; readonly stmts: Stmt[] = []; readonly labels = new Map<number, string>(); readonly usesSyscall: boolean = false;
  private m: JsMips; private byAddr = new Map<number, Stmt>(); private stop = false; private quiet = false; private names = new Map<string, number>();
  private out: { depth: number; text: string }[] = []; private lastIn: Record<string, unknown> = {}; private count = 0;
  last: Ran | null = null; error: RunError | null = null;
  /** Supplies input for the read syscalls. */
  ask: (kind: string) => Promise<string> = async () => '0';
  constructor(src: string) {
    live = this;
    this.m = makeMipsFromFiles({ 'main.s': src }, 'main.s');
    const r = this.m.assemble();
    this.errors = r.errors.filter((e) => !e.isWarning).map((e) => ({ line: e.sourceLine, col: e.sourceColumn, msg: e.message, kind: plain(e.message) }));
    if (!this.errors.length) this.m.setUndoSize(20000);
    if (this.errors.length) return;
    this.m.initialize(true);
    const raw = this.m.getCompiledStatements(); const lines = new Map<number, number>();
    raw.forEach((s) => lines.set(s.sourceLine, (lines.get(s.sourceLine) ?? 0) + 1)); const seen = new Map<number, number>();
    for (const s of raw) { const p = (seen.get(s.sourceLine) ?? 0) + 1; seen.set(s.sourceLine, p); const st: Stmt = { addr: s.address, word: s.binaryStatement >>> 0, line: s.sourceLine, source: s.source.trim(), text: decode(s.binaryStatement, s.address).text, part: p, parts: lines.get(s.sourceLine)! }; this.stmts.push(st); this.byAddr.set(st.addr, st); }
    for (const n of this.m.getSymbolNames()) this.names.set(n, this.m.getAddressOfLabel(n) >>> 0); for (const [n, a] of this.names) if (!this.labels.has(a)) this.labels.set(a, n);
    this.usesSyscall = this.stmts.some((s) => s.word === 12);
    this.handlers();
  }
  private handlers() {
    const put = (s: string) => { if (!this.quiet) this.out.push({ depth: this.count, text: s }); };
    const read = async (k: string) => { if (this.quiet) return this.lastIn[k] as string; const v = await this.ask(k); this.lastIn[k] = v; put(v + '\n'); return v; };
    const m = this.m;
    // The assembler formats every console number itself and reads every value as text.
    m.registerHandler('printString', (x) => put(x)); for (const k of ['readInt', 'readString', 'readChar', 'readFloat', 'readDouble'] as const) m.registerHandler(k, () => read(k));
  }
  get alive() { return live === this; }
  get console() { return this.out.map((o) => o.text).join(''); }
  get ended() { return this.m.terminated; }
  get canBack() { return this.m.canUndo; }
  get steps() { return this.count; }
  next(): Stmt | null { return this.byAddr.get(this.m.programCounter >>> 0) ?? null; }
  snap(): Snap { return { r: [...this.m.getRegistersValues()], hi: this.m.getHi(), lo: this.m.getLo(), pc: this.m.programCounter >>> 0 }; }
  /** Word at an aligned address (little-endian, as MARS stores it). */
  word(a: number): number { const b = this.m.readMemoryBytes(a, 4); return ((b[0] & 255) | ((b[1] & 255) << 8) | ((b[2] & 255) << 16) | ((b[3] & 255) << 24)) | 0; }
  labelAt = (a: number) => this.labels.get(a >>> 0) ?? null;
  addr = (label: string) => this.names.get(label) ?? -1;
  setReg(name: string, v: number) { this.m.setRegisterValue(name as never, v); }
  private fail(e: unknown) {
    if (!isRuntimeError(e)) throw e;
    const msg = e.message; this.error = { line: e.line ?? this.next()?.line ?? 0, addr: e.address, msg, kind: /overflow/.test(msg) ? 'overflow' : /align/.test(msg) ? 'align' : /address/.test(msg) ? 'address' : 'other' };
  }
  async step(): Promise<void> {
    if (!this.alive || this.ended || this.error) return;
    const stmt = this.next(); const before = this.snap();
    try { await this.m.step(); this.count++; if (stmt) this.last = { stmt, before, after: this.snap() }; } catch (e) { this.count++; this.fail(e); if (stmt) this.last = { stmt, before, after: { ...this.snap(), pc: before.pc } }; }
  }
  /** Re-run the newest instruction silently so `last` always comes from the engine. */
  private async refresh() {
    this.last = null; if (!this.m.canUndo) return;
    this.m.undo(); const stmt = this.next(); const before = this.snap(); this.quiet = true;
    try { await this.m.step(); } catch (e) { this.fail(e); } finally { this.quiet = false; }
    if (stmt) this.last = { stmt, before, after: this.snap() };
  }
  async back(): Promise<void> {
    if (!this.alive || !this.m.canUndo) return;
    this.m.undo(); this.error = null; this.count = Math.max(0, this.count - 1); this.out = this.out.filter((o) => o.depth < this.count); await this.refresh();
  }
  halt() { this.stop = true; }
  /** Run in chunks, yielding to the page between them. Resolves with why it stopped. */
  async run(breakLines: ReadonlySet<number>, onChunk: () => void): Promise<'end' | 'break' | 'stopped' | 'limit' | 'error'> {
    this.stop = false; const bps = this.stmts.filter((s) => s.part === 1 && breakLines.has(s.line)).map((s) => s.addr); const start = this.count;
    await this.step(); // leave a breakpoint we are standing on
    try {
      while (!this.ended && !this.error) {
        if (bps.includes(this.m.programCounter >>> 0)) return 'break';
        if (this.usesSyscall) { // step singly so console text stays tied to the instruction that printed it
          for (let i = 0; i < 500 && !this.ended && !this.error; i++) { await this.step(); if (bps.includes(this.m.programCounter >>> 0)) return 'break'; }
          onChunk(); await new Promise((r) => setTimeout(r)); if (this.stop || !this.alive) return 'stopped'; if (this.count - start >= RUN_LIMIT) return 'limit'; continue;
        }
        const r: StopReason = await this.m.simulateWithBreakpointsAndLimit(bps, CHUNK);
        if (r === 0) return 'break';
        if (this.ended) return 'end';
        this.count += CHUNK;
        if (this.count - start >= RUN_LIMIT) return 'limit';
        onChunk(); await new Promise((r) => setTimeout(r));
        if (this.stop || !this.alive) return 'stopped';
      }
      return this.error ? 'error' : 'end';
    } catch (e) { this.fail(e); return 'error'; } finally { if (!this.error && this.alive) await this.refresh(); }
  }
}
