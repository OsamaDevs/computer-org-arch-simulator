import { bin } from '../../engine/bits';
import { BUS, type Cpu, type Line, type Pulse, type Reg } from '../../engine/basic';
import { useI18n } from '../../i18n';
import { Frame, useNarrow } from '../../ui/kit';
import { Bus, Tap, Wire } from '../../ui/svg';
import { hex } from '../../engine/bits';
import { fmt, mnemonic, type Base } from './data';

export type Lit = Pick<Pulse, 'bus' | 'busValue' | 'lines' | 'read' | 'write' | 'alu'>;
/** What the student may switch in the drawing. */
export interface Taps { bus: (n: number) => void; ld: (r: Reg) => void; mem: (s: 'READ' | 'WRITE') => void; alu: (a: 'DR' | 'ADD' | 'AND') => void }
const ROWS: { r: string; n: number; w: number; lines: Line[] }[] = [
  { r: 'AR', n: 1, w: 12, lines: ['LD', 'INR', 'CLR'] }, { r: 'PC', n: 2, w: 12, lines: ['LD', 'INR', 'CLR'] }, { r: 'DR', n: 3, w: 16, lines: ['LD', 'INR', 'CLR'] }, { r: 'ALU', n: 0, w: 0, lines: [] },
  { r: 'AC', n: 4, w: 16, lines: ['LD', 'INR', 'CLR'] }, { r: 'INPR', n: 0, w: 8, lines: [] }, { r: 'IR', n: 5, w: 16, lines: ['LD'] }, { r: 'TR', n: 6, w: 16, lines: ['LD', 'INR', 'CLR'] }, { r: 'OUTR', n: 0, w: 8, lines: ['LD'] },
];
/** Fig. 5-4: registers between the two sides of the common bus. The same drawing works at 340 px, so phones get the full figure. */
export function Datapath({ c, prev, p, base, tap, quiet }: { c: Cpu; prev: Cpu | null; p: Lit | null; base: Base; tap?: Taps; /** Lights only the control signals, not the way of the word. */ quiet?: boolean }) {
  const { t } = useI18n(); const narrow = useNarrow('(max-width: 1100px)');
  const W = narrow ? 336 : 520, P = 52, H = 34 + P * 10 + 34, x0 = 66, x1 = W - 46, L = 12, R = W - 12, y = (i: number) => 34 + i * P;
  const on = !!p?.bus && !quiet; const src = p && !quiet ? BUS[p.bus] : '';
  const chip = (x: number, yy: number, s: string, lit: boolean) => <g key={s} className={lit ? 'cl on' : 'cl'}><rect x={x} y={yy} width={s.length * 7.4 + 8} height={16} rx={3} /><text x={x + 4} y={yy + 12.5}>{s}</text></g>;
  const chips = (list: string[], lit: (s: string) => boolean, yy: number) => { let x = x1 - 6; return [...list].reverse().map((s) => { x -= s.length * 7.4 + 8; const e = chip(x, yy, s, lit(s)); x -= 4; return e; }); };
  const my = y(0);
  /** A signal that can be tapped: a clear button in the drawing with a 44 px hit area. */
  const key = (x: number, yy: number, w: number, s: string, lit: boolean, label: string, run: () => void) => <Tap key={s} on={lit} label={label} run={run}><rect className="hit" x={x + w / 2 - Math.max(w, 44) / 2} y={yy - 9} width={Math.max(w, 44)} height={44} /><g className={'sk' + (lit ? ' on' : '')}><rect x={x} y={yy} width={w} height={26} rx={4} /><text x={x + w / 2} y={yy + 18} textAnchor="middle">{s}</text></g></Tap>;
  const num = (n: number, yy: number, label: string) => (tap ? key(x1 + 8, yy - 9, 22, String(n), p?.bus === n, label, () => tap.bus(n)) : <text x={x1 + 8} y={yy + 14} className="ttl">{n}</text>);
  return (
    <Frame w={W} h={H} label={t('c5.machine.title')} max={W + 120}>
      <Bus p={[[R, 18], [R, H - 22], [L, H - 22], [L, my + 20]]} on={on} />
      <text x={W / 2} y={H - 4} textAnchor="middle" className="sm">{on ? `\u2068${t('m.bus')}\u2069 = ${fmt(p!.busValue ?? 0, 16, base)}` : t('m.bus')}</text>
      <text x={x0} y={18} className="ttl" style={{ fill: 'var(--control)' }}>S2S1S0 = {p ? bin(p.bus, 3) : '000'}</text>
      {/* memory */}
      <Wire p={[[L, my + 20], [x0, my + 20]]} v={p?.write && !quiet} arrow /><Wire p={[[x1, my + 20], [R, my + 20]]} v={src === 'M'} arrow />{!tap && num(7, my, '')}
      <g className={'reg' + (p?.write || p?.read ? ' hot' : '')}><rect x={x0} y={my} width={x1 - x0} height={42} rx={3} /><text x={x0 + 8} y={my + 17} className="ttl">{narrow ? 'Memory' : 'Memory 4096×16'}</text>{!tap && chips(['READ', 'WRITE'], (s) => (s === 'READ' ? !!p?.read : !!p?.write), my + 4)}
        <text x={x0 + 8} y={my + 35} className={base === 'bin' ? 'sm' : ''}>{base === 'bin' ? `M[AR] ${fmt(c.M[c.AR], 16, base)}` : `M[${fmt(c.AR, 12, base)}] = ${fmt(c.M[c.AR], 16, base)}`}</text></g>
      {tap && <>{key(x1 - 108, my + 8, 46, 'READ', !!p?.read, 'READ', () => tap.mem('READ'))}{key(x1 - 56, my + 8, 50, 'WRITE', !!p?.write, 'WRITE', () => tap.mem('WRITE'))}{num(7, my, t('c5.train.tapbus', { r: t('c5.train.memc'), c: '111' }))}</>}
      <Wire p={[[x0 + 24, y(1)], [x0 + 24, my + 42]]} v={p?.read || p?.write} k="address" arrow />
      {ROWS.map((r, i) => {
        const yy = y(i + 1), m = yy + 20;
        if (r.r === 'ALU' && tap) { const a = x0 + 4, b = x1 - 4, ops = ['DR', 'ADD', 'AND'] as const; return <g key="alu">
          <g className={'reg' + (p?.alu ? ' hot' : '')}><rect x={a} y={yy} width={b - a} height={38} rx={3} /><text x={a + 8} y={yy + 16} className="ttl">Adder</text><text x={a + 8} y={yy + 32} className="ttl">& Logic</text></g>
          <Wire p={[[a + 24, yy - 10], [a + 24, yy]]} v={!!p?.alu && !quiet} arrow /><Wire p={[[a + 24, yy + 38], [a + 24, yy + P]]} v={!!p?.alu && !quiet} arrow /><Wire p={[[b - 24, yy + P], [b - 24, yy + 38]]} v={!!p?.alu && p.alu !== 'DR' && !quiet} arrow />
          {ops.map((o, j) => key(b - 46 * (3 - j) - 2, yy + 6, 42, o, p?.alu === o, `${t('c5.train.alu')}: ${o}`, () => tap.alu(o)))}</g>; }
        if (r.r === 'ALU') { const a = x0 + 10, b = a + (narrow ? 128 : 170); return <g key="alu">
          <g className={'reg' + (p?.alu ? ' hot' : '')}><rect x={a} y={yy} width={b - a} height={38} rx={3} /><text x={(a + b) / 2} y={yy + 16} textAnchor="middle" className="ttl">Adder & Logic</text><text x={(a + b) / 2} y={yy + 32} textAnchor="middle" className="ttl" style={{ fill: 'var(--control)' }}>{p?.alu ?? '·'}</text></g>
          <g className={'reg' + (prev && prev.E !== c.E ? ' hot' : '')}><rect x={b + 24} y={yy + 3} width={40} height={32} rx={3} /><text x={b + 44} y={yy + 24} textAnchor="middle" className="ttl">E {c.E}</text></g>
          <Wire p={[[b, yy + 19], [b + 24, yy + 19]]} v={p?.alu === 'ADD' || p?.alu === 'SHR' || p?.alu === 'SHL'} arrow />
          <Wire p={[[a + 24, yy - 10], [a + 24, yy]]} v={!!p?.alu && ['AND', 'ADD', 'DR'].includes(p.alu)} arrow />
          <Wire p={[[a + 24, yy + 38], [a + 24, yy + P]]} v={!!p?.alu} arrow /><Wire p={[[b - 24, yy + P], [b - 24, yy + 38]]} v={!!p?.alu && ['AND', 'ADD', 'COM', 'SHR', 'SHL', 'INPR'].includes(p.alu)} arrow />
          <Wire p={[[x0, yy + 2 * P + 20], [x0 - 16, yy + 2 * P + 20], [x0 - 16, yy + 19], [a, yy + 19]]} v={p?.alu === 'INPR'} arrow />
        </g>; }
        const k = r.r as Reg | 'INPR'; const line = p?.lines[k as Reg]; const v = c[k]; const ch = prev && prev[k] !== v; const inBus = !['AC', 'INPR'].includes(k); const xr = r.w === 8 ? x0 + (x1 - x0) * 0.72 : x1;
        return <g key={k} data-reg={k} data-value={v}>
          {inBus && <Wire p={[[L, m], [x0, m]]} v={line === 'LD' && !quiet} arrow />}{r.n > 0 && <><Wire p={[[x1, m], [R, m]]} v={src === k} arrow />{num(r.n, yy, t('c5.train.tapbus', { r: k, c: bin(r.n, 3) }))}</>}
          <g className={'reg' + (line || ch ? ' hot' : '')}><rect x={x0} y={yy} width={xr - x0} height={42} rx={3} /><text x={x0 + 8} y={yy + 17} className="ttl">{k}</text>
            {(() => { if (tap) return null; let x = xr - 6; return [...r.lines].reverse().map((s) => { x -= s.length * 7.4 + 8; const e = chip(x, yy + 4, s, line === s); x -= 4; return e; }); })()}
            <text key={String(v) + (prev?.SC ?? '')} x={x0 + 8} y={yy + 36} className={'big' + (ch ? ' chg' : '')} style={base === 'bin' && k !== 'IR' ? { fontSize: r.w === 16 && narrow ? 13.5 : 14 } : undefined}>{k === 'IR' ? <>{hex(v, 4)}{v > 0 && <tspan dx={12} className="mne">{mnemonic(v, base)}</tspan>}</> : fmt(v, r.w, base)}</text>
            {k !== 'INPR' && <path className="ck" d={`M${xr - 16} ${yy + 42}l5 -8l5 8`} />}</g>
          {tap && r.lines.includes('LD') && k !== 'OUTR' && key(x1 - 56, yy + 3, 36, 'LD', line === 'LD', `LD ${k}`, () => tap.ld(k as Reg))}
        </g>;
      })}
    </Frame>
  );
}
