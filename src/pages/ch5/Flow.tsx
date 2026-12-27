import type { Box, Pulse } from '../../engine/basic';
import { flowPath, LINES, type Edge } from '../../engine/flow';
import { useI18n } from '../../i18n';
import { Frame } from '../../ui/kit';
/** Fig. 5-15, drawn 340 wide so it is the same on a phone. The lit lines are the path this instruction has taken. */
export function Flow({ p, i }: { p: Pulse | null; i: 0 | 1 }) {
  const { t } = useI18n(); const box = p?.box ?? null; const lit = flowPath(p, i);
  const B = (id: Box, x: number, y: number, w: number, tag: string, lines: string[]) => <g key={id} className={'fb' + (box === id ? ' on' : '')} data-box={id} aria-current={box === id || undefined}><rect x={x} y={y} width={w} height={14 + lines.length * 15} rx={3} />{lines.map((l, i) => <text key={i} x={x + w / 2} y={y + 18 + i * 15} textAnchor="middle" className="sm">{l}</text>)}<text x={id === 'mem' ? 292 : x + w} y={y - 4} textAnchor="end" className="sm tag">{tag}</text></g>;
  const D = (x: number, y: number, s: string) => <g className="fb"><path d={`M${x} ${y - 16}l22 16l-22 16l-22-16z`} /><text x={x} y={y + 5} textAnchor="middle" className="ttl">{s}</text></g>;
  const all = Object.keys(LINES) as Edge[]; const order = [...all.filter((e) => !lit.includes(e)), ...lit];
  const T = (x: number, y: number, s: string) => <text x={x} y={y} className="sm">{s}</text>;
  return <Frame w={340} h={494} label={t('m.flow')} max={400}>
    {order.map((e) => <path key={e} data-edge={e} className={'fe' + (lit.includes(e) ? ' on' : '')} d={LINES[e]} />)}
    {D(170, 30, 'R')}{T(118, 24, '=0')}{T(200, 24, '=1')}
    {B('fetch0', 24, 54, 120, "R'T0", ['AR ← PC'])}{B('fetch1', 10, 102, 148, "R'T1", ['IR ← M[AR]', 'PC ← PC + 1'])}
    {B('decode', 10, 168, 148, "R'T2", ['AR ← IR(0-11)', 'I ← IR(15)', 'Decode IR(12-14)'])}
    {B('int0', 184, 54, 148, 'RT0', ['AR ← 0', 'TR ← PC'])}{B('int1', 184, 118, 148, 'RT1', ['M[AR] ← TR', 'PC ← 0'])}{B('int2', 184, 182, 148, 'RT2', ['PC←PC+1, IEN←0', 'R ← 0, SC ← 0'])}
    {D(170, 268, 'D7')}{T(118, 262, '=1')}{T(200, 262, '=0')}{D(86, 310, 'I')}{D(256, 310, 'I')}
    {T(44, 304, '=1')}{T(112, 304, '=0')}{T(214, 304, '=1')}{T(282, 304, '=0')}
    {B('io', 8, 344, 72, "D7IT3", ['I/O', 'instr.', 'SC ← 0'])}{B('reg', 90, 344, 76, "D7I'T3", ['register', 'instr.', 'SC ← 0'])}
    {B('ind', 172, 344, 80, "D7'IT3", ['AR←M[AR]'])}{B('dir', 262, 344, 72, "D7'I'T3", ['Nothing'])}{B('mem', 176, 410, 158, 'T4, T5, T6', ['Memory-reference', 'instr., SC ← 0'])}
  </Frame>;
}
