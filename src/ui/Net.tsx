import type { Bit } from '../engine/bits';
import { evalNet, type Netlist } from '../engine/net';
import { Frame, useNarrow, type SigKind } from './kit';
import { DFF, Gate, GW, gateRight, Pin, pinYs, Text, Wire } from './svg';

interface Node { key: string; g?: Netlist['gates'][number]; out?: string; net: string; h: number; y: number; ins: string[] }
interface Props {
  net: Netlist; vals: Record<string, Bit>; onFlip?: (name: string) => void; label: string; kind?: (input: string) => SigKind; fixed?: string[];
  /** Outputs that feed a D flip-flop whose Q returns to an input rail. */
  ff?: { out: string; q: string }[]; focus?: string[]; outLabel?: (name: string) => string;
  /** Signal colour of gate outputs. */
  gk?: SigKind;
  /** A picture that nobody taps: on a phone the inputs move together, so the outputs stay in view. */
  tight?: boolean;
}
/**
 * Draws any Netlist: inputs are vertical rails (with an inverter for the complement rail when used), gates sit in
 * columns by depth, and every net gets its own vertical track in the gap between columns, so wires never overlap.
 */
export function Net({ net, vals, onFlip, label, kind = () => 'data', fixed = [], ff = [], focus, outLabel, gk = 'data', tight }: Props) {
  const nr = useNarrow(); const tg = nr && !!tight; const tr = tg ? 5 : 9; const v = evalNet(net, vals);
  const gid = new Map(net.gates.map((g) => [g.id, g]));
  const used = new Set(net.gates.flatMap((g) => g.in).concat(net.outs.map((o) => o.from)));
  const top = ff.length ? 78 + ff.length * 10 : 62;
  const many = net.inputs.length > 8; // long input lists sit closer together, so the whole circuit fits a laptop
  let x = tg ? 16 : nr ? 20 : 26;
  const rail: Record<string, number> = {};
  for (const i of net.inputs) { rail[i] = x; if (used.has(i + "'")) { rail[i + "'"] = x + (tg ? 29 : nr ? 31 : 32); x += tg ? 38 : nr ? 48 : 56; } else x += tg ? 27 : nr ? 40 : many ? 36 : 46; }
  const railEnd = tg ? Math.max(...Object.values(rail)) + 9 : x - (nr ? 14 : 12);
  // levels
  const lv = new Map<string, number>();
  const level = (id: string): number => { const g = gid.get(id); if (!g) return 0; let l = lv.get(id); if (l === undefined) { l = 1 + Math.max(0, ...g.in.map(level)); lv.set(id, l); } return l; };
  net.gates.forEach((g) => level(g.id));
  const max = Math.max(1, ...lv.values());
  const cols: Node[][] = Array.from({ length: max + 2 }, () => []);
  const seen = new Set<string>();
  const pass = (src: string, upto: number) => { for (let l = level(src) + 1; l < upto; l++) { const key = src + '@' + l; if (!seen.has(key)) { seen.add(key); cols[l].push({ key, net: src, h: 12, y: 0, ins: [src] }); } } };
  const visit = (id: string) => {
    const g = gid.get(id); if (!g || seen.has(id)) return; seen.add(id);
    for (const i of g.in) { visit(i); pass(i, level(id)); }
    cols[level(id)].push({ key: id, g, net: id, h: Math.max(28, g.in.length * 13), y: 0, ins: g.in });
  };
  net.outs.forEach((o) => { visit(o.from); pass(o.from, max + 1); cols[max + 1].push({ key: 'out:' + o.name, out: o.name, net: o.from, h: ff.some((f) => f.out === o.name) ? 60 : nr ? 34 : 26, y: 0, ins: [o.from] }); });
  // vertical placement
  const yOf = new Map<string, number>(); // net@level -> y
  const gap = (n: Node) => n.h + (n.g ? 14 : n.out ? 10 : 6);
  cols.forEach((c, l) => {
    if (!l) return;
    let cur = top + 14;
    c.forEach((n) => {
      const want = n.ins.map((i) => yOf.get(i + '@' + (l - 1))).filter((q): q is number => q !== undefined);
      const w = want.length ? want.reduce((a, b) => a + b, 0) / want.length : cur + n.h / 2;
      n.y = Math.max(cur + n.h / 2, w); cur = n.y - n.h / 2 + gap(n);
    });
    // keep other nets' horizontals off this column's pins
    const src = [...yOf].filter(([k]) => k.endsWith('@' + (l - 1)));
    for (let pas = 0; pas < 6; pas++) c.forEach((n) => { const ys = pinYs(n.y, n.h, n.ins.length); if (ys.some((q, i) => src.some(([k, sy]) => k !== n.ins[i] + '@' + (l - 1) && Math.abs(sy - q) < 3.5))) { const d = 4; c.slice(c.indexOf(n)).forEach((m) => (m.y += d)); } });
    c.forEach((n) => yOf.set(n.net + '@' + l, n.y));
  });
  // horizontal placement
  const colX: number[] = [0]; const wires: React.ReactNode[] = []; let left = railEnd;
  const rightOf = (n: Node, cx: number) => (n.g ? gateRight(n.g.t, cx, n.g.alt) : cx + GW);
  const act = (r: string) => !focus || focus.includes(r);
  const kOf = (r: string): SigKind => (net.inputs.includes(r.replace("'", '')) ? kind(r.replace("'", '')) : gk);
  for (let l = 1; l <= max + 1; l++) {
    const nets = [...new Set(cols[l].flatMap((n) => n.ins))].filter((i) => yOf.has(i + '@' + (l - 1)));
    const bent = nets.filter((i) => cols[l].some((n) => pinYs(n.y, n.h, n.ins.length).some((q, j) => n.ins[j] === i && Math.abs(q - yOf.get(i + '@' + (l - 1))!) > 0.5)));
    bent.sort((a, b) => yOf.get(a + '@' + (l - 1))! - yOf.get(b + '@' + (l - 1))!);
    const cx = l === 1 ? left + (tg ? 8 : nr ? 12 : 22) : left + (tg ? 8 : 20) + bent.length * tr; colX[l] = cx;
    for (const n of cols[l]) pinYs(n.y, n.h, n.ins.length).forEach((q, j) => {
      const r = n.ins[j], sy = yOf.get(r + '@' + (l - 1)); const end = n.g ? cx + (n.g.alt ? 1 : ['OR', 'NOR', 'XOR', 'XNOR'].includes(n.g.t) ? 5 : 0) : cx;
      const key = n.key + j;
      if (sy === undefined) wires.push(<Wire key={key} k={kOf(r)} v={v[r]} dim={!act(r)} p={[[rail[r], q], [end, q]]} dots={[[rail[r], q]]} />);
      else {
        const sn = cols[l - 1].find((m) => m.net === r)!; const sx = rightOf(sn, colX[l - 1]); const bi = bent.indexOf(r); const tx = left + (tg ? 5 : 12) + bi * tr;
        const multi = cols[l].flatMap((m) => m.ins).filter((i) => i === r).length > 1;
        wires.push(<Wire key={key} k={kOf(r)} v={v[r]} dim={!act(r)} p={bi < 0 || Math.abs(sy - q) < 0.5 ? [[sx, sy], [end, q]] : [[sx, sy], [tx, sy], [tx, q], [end, q]]} dots={multi && bi >= 0 ? [[tx, sy]] : undefined} />);
      }
    });
    cols[l].filter((n) => !n.g && !n.out).forEach((n) => wires.push(<Wire key={n.key + 'p'} k={kOf(n.net)} v={v[n.net]} dim={!act(n.net)} p={[[cx, n.y], [cx + GW, n.y]]} />));
    left = Math.max(cx + GW + (l <= max && cols[l].some((n) => n.g) ? (tg ? 4 : 8) : 0), left);
  }
  const ox = colX[max + 1];
  const dy = ff.length ? 26 : 0; // room for the feedback wires above the input labels
  const names = net.outs.map((o) => outLabel?.(o.name) ?? o.name);
  const bottom = Math.max(...cols.flat().map((n) => n.y + n.h / 2)) + 16;
  const W = ox + (ff.length ? 52 + 66 : nr ? Math.max(20, 6 + Math.max(...names.map((n) => n.length)) * 4.2) : 44 + Math.max(...names.map((n) => n.length)) * 8.4) + 10;
  const railY = (r: string) => Math.max(top + 10, ...cols[1].flatMap((n) => pinYs(n.y, n.h, n.ins.length).filter((_, j) => n.ins[j] === r)), ...cols.slice(2).flat().flatMap((n) => pinYs(n.y, n.h, n.ins.length).filter((_, j) => n.ins[j] === r && !yOf.has(r + '@' + 1))));
  return (
    <Frame w={Math.ceil(W)} h={Math.ceil(bottom + dy)} label={label} fit={tg ? 0.93 : 1}><g transform={`translate(0 ${dy})`}>
      {net.inputs.map((i) => {
        const comp = rail[i + "'"], k = kind(i), fb = ff.findIndex((f) => f.q === i);
        const y0 = fb >= 0 ? -18 + fb * 10 : 46;
        return <g key={i}>
          {(used.has(i) || comp !== undefined) && <Wire k={k} v={v[i]} dim={!act(i) && !act(i + "'")} p={[[rail[i], fb >= 0 ? y0 : 48], [rail[i], used.has(i) ? railY(i) : top]]} dots={comp !== undefined && used.has(i) ? [[rail[i], top]] : undefined} />}
          {comp !== undefined && <><Wire k={k} v={v[i]} p={[[rail[i], top], [rail[i] + 9, top]]} /><g className={`gate v${v[i + "'"]}`}><path d={`M${rail[i] + 9} ${top - 8}l12 8l-12 8z`} /><circle cx={rail[i] + 24} cy={top} r={3} /></g>
            <Wire k={k} v={v[i + "'"]} dim={!act(i + "'")} p={[[rail[i] + 27, top], [comp, top], [comp, railY(i + "'")]]} /></>}
          {fb >= 0 ? <Text x={rail[i] + 6} y={top - 24} a="start">{i}</Text> : <Pin x={rail[i]} y={34} v={v[i]} name={i} k={k} onFlip={onFlip && !fixed.includes(i) && i !== '0' && i !== '1' ? () => onFlip(i) : undefined} />}
        </g>;
      })}
      {wires}
      {cols.flat().map((n) => {
        const cx = colX[lvl(n, cols)];
        if (n.g) return <g key={n.key}><Gate t={n.g.t} alt={n.g.alt} n={n.ins.length} x={cx} y={n.y} h={n.h} v={v[n.net]} />{n.g.label && <text className="lbl sm" x={cx + 18} y={n.y - n.h / 2 - 3} textAnchor="middle">{n.g.label}</text>}</g>;
        if (!n.out) return null;
        const f = ff.findIndex((q) => q.out === n.out), nm = outLabel?.(n.out) ?? n.out;
        if (f >= 0) { const q = vals[ff[f].q] ?? 0, fx = W - 14 - f * 9, fy = -18 + ff.findIndex((z) => z.q === ff[f].q) * 10;
          return <g key={n.key}><Text x={ox - 4} y={n.y - 8} a="end" c="sm">{nm}</Text><DFF x={ox} y={n.y - 18} q={q} /><Wire v={q} p={[[ox + 52, n.y - 4], [fx, n.y - 4], [fx, fy], [rail[ff[f].q], fy]]} /></g>; }
        return <g key={n.key}><Pin x={ox + 14} y={n.y} v={v[n.net]} k={gk} name={n.out} at={nr ? 'top' : 'right'} label={nr ? nm : <tspan dx={10}>{nm}</tspan>} /></g>;
      })}
    </g></Frame>
  );
}
const lvl = (n: Node, cols: Node[][]) => cols.findIndex((c) => c.includes(n));
