import type { Bit } from './bits';
import { bit, not } from './bits';
import type { Netlist, NetGate } from './net';
export type Ast = { t: 'var'; n: string } | { t: 'const'; v: Bit } | { t: 'not'; a: Ast } | { t: 'and' | 'or' | 'xor'; a: Ast[] };
export type ParseError = 'empty' | 'char' | 'paren' | 'missing' | 'vars';
export class LogicError extends Error { constructor(readonly kind: ParseError, readonly at: number) { super(kind); } }
/** Grammar: + is OR, ⊕ or ^ is XOR, neighbours or · are AND, a trailing ' is NOT. */
export function parse(src: string): Ast {
  const s = src.replace(/^\s*[A-Z]\s*(\([^)]*\))?\s*=/, (m) => ' '.repeat(m.length)).replace(/[’′]/g, "'"); let i = 0;
  const ws = () => { while (/\s/.test(s[i] ?? '')) i++; return s[i]; };
  const flat = (t: 'and' | 'or' | 'xor', l: Ast[]): Ast => (l.length === 1 ? l[0] : { t, a: l });
  const or = (): Ast => { const l = [xor()]; while (ws() === '+') { i++; l.push(xor()); } return flat('or', l); };
  const xor = (): Ast => { const l = [and()]; while (ws() === '⊕' || s[i] === '^') { i++; l.push(and()); } return flat('xor', l); };
  const and = (): Ast => { const l = [atom()]; for (;;) { const c = ws(); if (c && /[·.*]/.test(c)) { i++; l.push(atom()); } else if (c && /[A-Za-z01(]/.test(c)) l.push(atom()); else break; } return flat('and', l); };
  const atom = (): Ast => {
    const c = ws(); let a: Ast;
    if (c === undefined || c === '+' || c === ')' || c === '⊕' || c === '^') throw new LogicError('missing', i);
    if (c === '(') { i++; a = or(); if (ws() !== ')') throw new LogicError('paren', i); i++; }
    else if (/[A-Za-z]/.test(c)) { a = { t: 'var', n: c }; i++; } else if (c === '0' || c === '1') { a = { t: 'const', v: +c as Bit }; i++; } else throw new LogicError('char', i);
    while (ws() === "'") { a = { t: 'not', a }; i++; } return a;
  };
  if (!s.trim()) throw new LogicError('empty', 0);
  const r = or(); if (ws() !== undefined) throw new LogicError(s[i] === ')' ? 'paren' : 'char', i); return r;
}
export function varsOf(a: Ast): string[] { const o = new Set<string>(); const w = (x: Ast) => { if (x.t === 'var') o.add(x.n); else if (x.t === 'not') w(x.a); else if (x.t !== 'const') x.a.forEach(w); }; w(a); return [...o].sort(); }
export function evalAst(a: Ast, v: Record<string, Bit>): Bit {
  switch (a.t) { case 'var': return v[a.n] ?? 0; case 'const': return a.v; case 'not': return not(evalAst(a.a, v)); case 'and': return a.a.every((x) => evalAst(x, v)) ? 1 : 0; case 'or': return a.a.some((x) => evalAst(x, v)) ? 1 : 0; case 'xor': return (a.a.filter((x) => evalAst(x, v)).length % 2) as Bit; }
}
/** Assignment for row m of a truth table; the first variable is the most significant. */
export const rowVals = (vars: string[], m: number): Record<string, Bit> => Object.fromEntries(vars.map((n, i) => [n, bit(m, vars.length - 1 - i)]));
export const rowOf = (vars: string[], v: Record<string, Bit>) => vars.reduce((a, n) => a * 2 + (v[n] ?? 0), 0);
export const table = (a: Ast, vars = varsOf(a)): Bit[] => Array.from({ length: 2 ** vars.length }, (_, m) => evalAst(a, rowVals(vars, m)));
/** Logic diagram for an expression: one gate per operator, complemented variables through inverters. */
export function toNet(a: Ast, out = 'F', vars = varsOf(a)): Netlist {
  const gates: NetGate[] = []; const inputs = [...vars]; let n = 0;
  const add = (t: NetGate['t'], ins: string[]) => { const id = 'g' + ++n; gates.push({ id, t, in: ins }); return id; };
  const w = (x: Ast): string => { if (x.t === 'var') return x.n; if (x.t === 'const') { const c = String(x.v); if (!inputs.includes(c)) inputs.push(c); return c; } if (x.t === 'not') return x.a.t === 'var' ? x.a.n + "'" : add('NOT', [w(x.a)]); return add(x.t.toUpperCase() as NetGate['t'], x.a.map(w)); };
  const f = w(a); return { inputs, gates, outs: [{ name: out, from: gates.some((g) => g.id === f) ? f : add('BUF', [f]) }] };
}
export function gateCount(net: Netlist) { const inv = new Set(net.gates.flatMap((g) => g.in).filter((i) => i.endsWith("'"))).size + net.gates.filter((g) => g.t === 'NOT').length; const c = (t: string) => net.gates.filter((g) => g.t === t).length; return { inv, and: c('AND'), or: c('OR'), total: inv + net.gates.filter((g) => g.t !== 'NOT' && g.t !== 'BUF').length }; }
/** Table 1-1, with entry 14 corrected (the slide prints "x + yx"). */
export const IDENTITIES: [string, string][] = [['x + 0', 'x'], ['x · 0', '0'], ['x + 1', '1'], ['x · 1', 'x'], ['x + x', 'x'], ['x · x', 'x'], ["x + x'", '1'], ["x · x'", '0'], ['x + y', 'y + x'], ['x y', 'y x'], ['x + (y + z)', '(x + y) + z'], ['x (y z)', '(x y) z'], ['x (y + z)', 'x y + x z'], ['x + y z', '(x + y)(x + z)'], ["(x + y)'", "x' y'"], ["(x y)'", "x' + y'"], ["(x')'", 'x']];
export const SIMPLIFY: [string, string][] = [["AB' + C'D + AB' + C'D", "AB' + C'D"], ["ABC + ABC' + A'C", "AB + A'C"]];
