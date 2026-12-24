/** Control logic of the basic computer, obtained by scanning Table 5-6. */
import type { Netlist } from './net';
export interface Stmt { ctl: string; micro: string }
export const TABLE: Stmt[] = [
  ["R'T0", 'AR ← PC'], ["R'T1", 'IR ← M[AR], PC ← PC + 1'], ["R'T2", 'D0…D7 ← Decode IR(12-14), AR ← IR(0-11), I ← IR(15)'], ["D7'IT3", 'AR ← M[AR]'],
  ["T0'T1'T2'(IEN)(FGI + FGO)", 'R ← 1'], ['RT0', 'AR ← 0, TR ← PC'], ['RT1', 'M[AR] ← TR, PC ← 0'], ['RT2', 'PC ← PC + 1, IEN ← 0, R ← 0, SC ← 0'],
  ['D0T4', 'DR ← M[AR]'], ['D0T5', 'AC ← AC ∧ DR, SC ← 0'], ['D1T4', 'DR ← M[AR]'], ['D1T5', 'AC ← AC + DR, E ← Cout, SC ← 0'], ['D2T4', 'DR ← M[AR]'], ['D2T5', 'AC ← DR, SC ← 0'],
  ['D3T4', 'M[AR] ← AC, SC ← 0'], ['D4T4', 'PC ← AR, SC ← 0'], ['D5T4', 'M[AR] ← PC, AR ← AR + 1'], ['D5T5', 'PC ← AR, SC ← 0'],
  ['D6T4', 'DR ← M[AR]'], ['D6T5', 'DR ← DR + 1'], ['D6T6', 'M[AR] ← DR, if (DR = 0) then PC ← PC + 1, SC ← 0'],
  ['rB11', 'AC ← 0'], ['rB10', 'E ← 0'], ['rB9', "AC ← AC'"], ['rB8', "E ← E'"], ['rB7', 'AC ← shr AC, AC(15) ← E, E ← AC(0)'], ['rB6', 'AC ← shl AC, AC(0) ← E, E ← AC(15)'], ['rB5', 'AC ← AC + 1'],
  ['pB11', 'AC(0-7) ← INPR, FGI ← 0'], ['pB10', 'OUTR ← AC(0-7), FGO ← 0'], ['pB7', 'IEN ← 1'], ['pB6', 'IEN ← 0'],
].map(([ctl, micro]) => ({ ctl, micro }));
export interface Design { id: string; find: RegExp; eq: string[]; net: Netlist }
const n = (inputs: string, gates: [string, string, string][], outs: [string, string][]): Netlist => ({
  inputs: inputs.split(' '), gates: gates.map(([id, t, i]) => ({ id, t: t as 'AND', in: i.split(' ') })), outs: outs.map(([name, from]) => ({ name, from })),
});
export const DESIGNS: Design[] = [
  { id: 'ar', find: /(^|, )AR ←/, eq: ["LD(AR) = R'T0 + R'T2 + D7'IT3", 'CLR(AR) = RT0', 'INR(AR) = D5T4'],
    net: n('R T0 T2 D7 I T3 D5 T4', [['a', 'AND', "R' T0"], ['b', 'AND', "R' T2"], ['c', 'AND', "D7' I T3"], ['ld', 'OR', 'a b c'], ['cl', 'AND', 'R T0'], ['in', 'AND', 'D5 T4']], [['LD', 'ld'], ['CLR', 'cl'], ['INR', 'in']]) },
  { id: 'read', find: /← M\[AR\]/, eq: ["READ = R'T1 + D7'IT3 + (D0 + D1 + D2 + D6)T4"],
    net: n('R T1 D7 I T3 D0 D1 D2 D6 T4', [['a', 'AND', "R' T1"], ['b', 'AND', "D7' I T3"], ['s', 'OR', 'D0 D1 D2 D6'], ['c', 'AND', 's T4'], ['o', 'OR', 'a b c']], [['READ', 'o']]) },
  { id: 'write', find: /M\[AR\] ←/, eq: ['WRITE = RT1 + (D3 + D5)T4 + D6T6'],
    net: n('R T1 D3 D5 T4 D6 T6', [['a', 'AND', 'R T1'], ['s', 'OR', 'D3 D5'], ['c', 'AND', 's T4'], ['b', 'AND', 'D6 T6'], ['o', 'OR', 'a c b']], [['WRITE', 'o']]) },
  { id: 'ien', find: /IEN ←/, eq: ['J = pB7', 'K = pB6 + RT2'],
    net: n('p B7 B6 R T2', [['j', 'AND', 'p B7'], ['a', 'AND', 'p B6'], ['b', 'AND', 'R T2'], ['k', 'OR', 'a b']], [['J', 'j'], ['K', 'k']]) },
  { id: 'enc', find: /(^|, )(PC|M\[AR\]|DR|AC) ← AR\b(?! \+)/, eq: ['x1 = D4T4 + D5T5', 'S0 = x1 + x3 + x5 + x7', 'S1 = x2 + x3 + x6 + x7', 'S2 = x4 + x5 + x6 + x7'],
    net: n('x1 x2 x3 x4 x5 x6 x7', [['s2', 'OR', 'x4 x5 x6 x7'], ['s1', 'OR', 'x2 x3 x6 x7'], ['s0', 'OR', 'x1 x3 x5 x7']], [['S2', 's2'], ['S1', 's1'], ['S0', 's0']]) },
  { id: 'x1', find: /(^|, )PC ← AR\b/, eq: ['x1 = D4T4 + D5T5'],
    net: n('D4 T4 D5 T5', [['a', 'AND', 'D4 T4'], ['b', 'AND', 'D5 T5'], ['o', 'OR', 'a b']], [['x1', 'o']]) },
  { id: 'ac', find: /(^|, )AC(\(0-7\))? ←/, eq: ['LD(AC) = D0T5 + D1T5 + D2T5 + pB11 + rB9 + rB7 + rB6', 'INR(AC) = rB5', 'CLR(AC) = rB11'],
    net: n('D0 D1 D2 T5 p r B11 B9 B7 B6 B5', [['AND', 'AND', 'D0 T5'], ['ADD', 'AND', 'D1 T5'], ['DR', 'AND', 'D2 T5'], ['INPR', 'AND', 'p B11'], ['COM', 'AND', 'r B9'], ['SHR', 'AND', 'r B7'], ['SHL', 'AND', 'r B6'], ['ld', 'OR', 'AND ADD DR INPR COM SHR SHL'], ['inr', 'AND', 'r B5'], ['clr', 'AND', 'r B11']], [['LD', 'ld'], ['INR', 'inr'], ['CLR', 'clr']]) },
];
/** Signals of which only one can be 1 at a time: the T decoder, the D decoder, p/r, and the encoder inputs. */
export const exclusive = (name: string) => (/^T\d/.test(name) ? 'T' : /^D\d/.test(name) ? 'D' : /^x\d/.test(name) ? 'x' : /^[pr]$/.test(name) ? 'pr' : /^B\d/.test(name) ? 'B' : name);
