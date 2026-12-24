import type { Bit } from './bits';
import { not } from './bits';
export type GateType = 'AND' | 'OR' | 'NOT' | 'BUF' | 'NAND' | 'NOR' | 'XOR' | 'XNOR';
/**
 * A combinational circuit. Gate inputs refer to a circuit input ("x"), its complement ("x'") or another gate id.
 * `alt` draws the equivalent symbol with bubbles on the inputs (invert-AND for NOR, invert-OR for NAND).
 */
export interface NetGate { id: string; t: GateType; in: string[]; alt?: boolean; label?: string }
export interface Netlist { inputs: string[]; gates: NetGate[]; outs: { name: string; from: string }[] }

export function gate(t: GateType, i: readonly Bit[]): Bit {
  const ones = i.filter(Boolean).length;
  switch (t) {
    case 'AND': return ones === i.length ? 1 : 0;
    case 'NAND': return ones === i.length ? 0 : 1;
    case 'OR': return ones ? 1 : 0;
    case 'NOR': return ones ? 0 : 1;
    case 'XOR': return (ones % 2) as Bit;
    case 'XNOR': return ones % 2 ? 0 : 1;
    case 'NOT': return not(i[0]);
    case 'BUF': return i[0];
  }
}
/** Value of every input, complement and gate. Gates may be listed in any order. */
export function evalNet(net: Netlist, input: Record<string, Bit>): Record<string, Bit> {
  const v: Record<string, Bit> = {};
  for (const i of net.inputs) { v[i] = i === '1' ? 1 : i === '0' ? 0 : input[i] ?? 0; v[i + "'"] = not(v[i]); }
  const byId = new Map(net.gates.map((g) => [g.id, g]));
  const get = (r: string): Bit => {
    if (r in v) return v[r];
    const g = byId.get(r);
    if (!g) throw new Error(`Unknown net reference ${r}`);
    return (v[r] = gate(g.t, g.in.map(get)));
  };
  net.gates.forEach((g) => get(g.id));
  return v;
}
export const outputs = (net: Netlist, input: Record<string, Bit>) => {
  const v = evalNet(net, input);
  return Object.fromEntries(net.outs.map((o) => [o.name, v[o.from]])) as Record<string, Bit>;
};
