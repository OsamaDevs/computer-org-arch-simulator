import type { ReactNode } from 'react';
import type { Bit } from '../engine/bits';
import type { GateType } from '../engine/net';
import { useI18n } from '../i18n';
import type { SigKind } from './kit';

type P = [number, number];
/** Wire. 1 is thick and saturated, 0 is thin and muted; `dim` fades a path that is not selected. */
export function Wire({ p, v, k = 'data', dim, arrow, dots }: { p: P[]; v?: Bit | boolean; k?: SigKind; dim?: boolean; arrow?: boolean | 'both'; dots?: P[] }) {
  const d = 'M' + p.map((q) => q.join(' ')).join('L');
  const cls = `wire k-${k} ${v ? 'on' : 'off'}${dim ? ' dim' : ''}`;
  let head: ReactNode = null;
  if (arrow) {
    const tip = (a: P, b: P) => <path key={b.join()} className="head" d="M0 0L-8 -4.500V4.500z" transform={`translate(${b[0]} ${b[1]}) rotate(${(Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI})`} />;
    head = <>{tip(p[p.length - 2], p[p.length - 1])}{arrow === 'both' && tip(p[1], p[0])}</>;
  }
  return <g className={cls}><path d={d} />{head}{dots?.map((q, i) => <circle key={i} cx={q[0]} cy={q[1]} r={v ? 3.6 : 2.8} />)}</g>;
}
/** Bus: a wide wire. */
export const Bus = ({ p, on, k = 'data', arrow }: { p: P[]; on?: boolean; k?: SigKind; arrow?: boolean }) => <g className="busw"><Wire p={p} v={on} k={k} arrow={arrow} /></g>;

/** Tappable bit on a diagram: 28 px drawn, 44 px hit area. */
export function Pin({ x, y, v, name, onFlip, k = 'data', label, at = 'top' }: { x: number; y: number; v: Bit; name: string; onFlip?: () => void; k?: SigKind; label?: ReactNode; at?: 'top' | 'left' | 'right' | 'bottom' | 'none' }) {
  const { t } = useI18n();
  const lp = { top: [x, y - 20, 'middle'], bottom: [x, y + 30, 'middle'], left: [x - 20, y + 5, 'end'], right: [x + 20, y + 5, 'start'], none: [0, 0, 'middle'] }[at] as [number, number, 'middle'];
  const body = <><rect className="hit" x={x - 22} y={y - 22} width={44} height={44} /><rect className="face" x={x - 13} y={y - 13} width={26} height={26} rx={onFlip ? 5 : 13} /><text x={x} y={y + 5} textAnchor="middle" className="val">{v}</text></>;
  return <g className={`pin k-${k} v${v}${onFlip ? ' tap' : ''}`}>
    {at !== 'none' && <text className="lbl" x={lp[0]} y={lp[1]} textAnchor={lp[2]}>{label ?? name}</text>}
    {onFlip ? <g role="button" tabIndex={0} aria-pressed={v === 1} aria-label={t('sim.flip', { n: name, v })} onClick={onFlip} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onFlip(); } }}>{body}</g> : body}
  </g>;
}
export const Text = ({ x, y, children, a = 'middle', c = '' }: { x: number; y: number; children: ReactNode; a?: 'start' | 'middle' | 'end'; c?: string }) => <text x={x} y={y} textAnchor={a} className={'lbl ' + c}>{children}</text>;
export function Box({ x, y, w, h, title, sub, on, k = 'data', children, big }: { x: number; y: number; w: number; h: number; title?: ReactNode; sub?: ReactNode; on?: boolean; k?: SigKind; children?: ReactNode; big?: boolean }) {
  return <g className={`box k-${k}${on ? ' on' : ''}`}><rect x={x} y={y} width={w} height={h} rx={3} />
    {title !== undefined && <text x={x + w / 2} y={y + h / 2 + (sub !== undefined ? -3 : 5)} textAnchor="middle" className={big ? 'big' : 'ttl'}>{title}</text>}
    {sub !== undefined && <text x={x + w / 2} y={y + h / 2 + 14} textAnchor="middle" className="sub">{sub}</text>}{children}</g>;
}
export const GW = 40;
/** Gate symbol with its input edge at x and its vertical centre at y. Body is GW wide; a bubble adds 8. */
export function Gate({ t, x, y, h = 30, v, alt, n = 2 }: { t: GateType; x: number; y: number; h?: number; v?: Bit; alt?: boolean; n?: number }) {
  const inv = t === 'NAND' || t === 'NOR' || t === 'XNOR' || t === 'NOT';
  const base = t === 'NAND' ? (alt ? 'OR' : 'AND') : t === 'NOR' ? (alt ? 'AND' : 'OR') : t === 'XNOR' ? 'XOR' : t;
  const x0 = alt ? x + 8 : x, w = alt ? GW - 8 : GW, T = y - h / 2, B = y + h / 2;
  const orish = (o: number) => `M${x0 + o} ${T}Q${x0 + o + 9} ${y} ${x0 + o} ${B}`;
  let d = '';
  if (base === 'AND') d = `M${x0} ${T}H${x0 + w * 0.5}A${w * 0.5} ${h / 2} 0 0 1 ${x0 + w * 0.5} ${B}H${x0}Z`;
  else if (base === 'OR') d = `${orish(0)}Q${x0 + w * 0.6} ${B} ${x0 + w} ${y}Q${x0 + w * 0.6} ${T} ${x0} ${T}Z`;
  else if (base === 'XOR') d = `M${x0 + 6} ${T}Q${x0 + 15} ${y} ${x0 + 6} ${B}Q${x0 + w * 0.65} ${B} ${x0 + w} ${y}Q${x0 + w * 0.65} ${T} ${x0 + 6} ${T}Z`;
  else d = `M${x0 + 4} ${y - 12}L${x0 + w - 6} ${y}L${x0 + 4} ${y + 12}Z`;
  const tip = base === 'NOT' || base === 'BUF' ? x0 + w - 6 : x0 + w;
  return <g className={`gate ${v === undefined ? '' : 'v' + v}`}>
    {base === 'XOR' && <path className="arc" d={orish(0)} />}<path d={d} />{base === 'NOT' || base === 'BUF' ? <path className="arc" d={`M${x0} ${y}H${x0 + 4}M${tip} ${y}H${x + GW}`} /> : null}
    {inv && !alt && <circle cx={tip + 4} cy={y} r={4} />}
    {alt && pinYs(y, h, n).map((q) => <circle key={q} cx={x + 4 + (base === 'OR' ? 3 : 0)} cy={q} r={4} />)}
  </g>;
}
export const gateRight = (t: GateType, x: number, alt?: boolean) => x + GW + (!alt && (t === 'NAND' || t === 'NOR' || t === 'XNOR') ? 8 : t === 'NOT' ? 2 : 0);
export const pinYs = (y: number, h: number, n: number) => n === 1 ? [y] : Array.from({ length: n }, (_, i) => y - h / 2 + (h * (i + 0.5)) / n);
/** D flip-flop box. */
export function DFF({ x, y, q, label = 'D', w = 52, h = 56 }: { x: number; y: number; q: Bit | '?'; label?: string; w?: number; h?: number }) {
  return <g className={`box k-data${q === 1 ? ' on' : ''}`}><rect x={x} y={y} width={w} height={h} rx={3} /><text className="lbl" x={x + 6} y={y + 18}>{label}</text><text className="lbl" x={x + w - 6} y={y + 18} textAnchor="end">Q</text><path className="arc" d={`M${x} ${y + h - 20}l9 6l-9 6`} /><text className="big" x={x + w - 8} y={y + h - 8} textAnchor="end">{q}</text></g>;
}

/** Any drawing that can be tapped or picked with the keyboard. */
export function Tap({ on, label, run, children }: { on?: boolean; label: string; run: () => void; children: ReactNode }) {
  return <g role="button" tabIndex={0} aria-pressed={on} aria-label={label} className="tapg" onClick={run} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); run(); } }}>{children}</g>;
}
