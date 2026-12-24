import type { Box } from '../../engine/basic';
import { useI18n } from '../../i18n';
import { Frame } from '../../ui/kit';
/** Fig. 5-15, drawn 340 wide so it is the same on a phone. */
export function Flow({ box }: { box: Box | null }) {
  const { t } = useI18n();
  const B = (id: Box, x: number, y: number, w: number, tag: string, lines: string[]) => <g key={id} className={'fb' + (box === id ? ' on' : '')} data-box={id} aria-current={box === id || undefined}><rect x={x} y={y} width={w} height={14 + lines.length * 15} rx={3} />{lines.map((l, i) => <text key={i} x={x + w / 2} y={y + 18 + i * 15} textAnchor="middle" className="sm">{l}</text>)}<text x={x + w} y={y - 4} textAnchor="end" className="sm tag">{tag}</text></g>;
  const D = (x: number, y: number, s: string) => <g className="fb"><path d={`M${x} ${y - 16}l22 16l-22 16l-22-16z`} /><text x={x} y={y + 5} textAnchor="middle" className="ttl">{s}</text></g>;
  const E = (d: string, on: Box[]) => <path className={'fe' + (box && on.includes(box) ? ' on' : '')} d={d} />;
  const ins: Box[] = ['fetch0', 'fetch1', 'decode', 'io', 'reg', 'ind', 'dir', 'mem']; const it: Box[] = ['int0', 'int1', 'int2'];
  return <Frame w={340} h={470} label={t('m.flow')} max={400}>
    {E('M148 22H84V46', ins)}{E('M192 22H258V46', it)}{E('M84 75V94', ins.slice(1))}{E('M84 138V160', ins.slice(2))}{E('M258 90V110', it.slice(1))}{E('M258 154V174', ['int2'])}
    {E('M84 219V244H148', ins.slice(3))}{E('M148 244H86V270', ['io', 'reg'])}{E('M192 244H256V270', ['ind', 'dir', 'mem'])}
    {E('M64 286H42V320', ['io'])}{E('M108 286H128V320', ['reg'])}{E('M234 286H212V320', ['ind'])}{E('M278 286H298V320', ['dir'])}{E('M212 349V386', ['mem'])}{E('M298 349V386', ['mem'])}
    {E('M42 379V462H4V22H148', ['io'])}{E('M128 379V462H4V22H148', ['reg'])}{E('M256 430V462H4V22H148', ['mem'])}{E('M332 196H336V4H170V6', ['int2'])}
    {D(170, 22, 'R')}<text x={118} y={16} className="sm">=0</text><text x={200} y={16} className="sm">=1</text>
    {B('fetch0', 24, 46, 120, "R'T0", ['AR ← PC'])}{B('fetch1', 10, 94, 148, "R'T1", ['IR ← M[AR]', 'PC ← PC + 1'])}
    {B('decode', 10, 160, 148, "R'T2", ['AR ← IR(0-11)', 'I ← IR(15)', 'Decode IR(12-14)'])}
    {B('int0', 184, 46, 148, 'RT0', ['AR ← 0', 'TR ← PC'])}{B('int1', 184, 110, 148, 'RT1', ['M[AR] ← TR', 'PC ← 0'])}{B('int2', 184, 174, 148, 'RT2', ['PC←PC+1, IEN←0', 'R ← 0, SC ← 0'])}
    {D(170, 244, 'D7')}<text x={118} y={238} className="sm">=1</text><text x={200} y={238} className="sm">=0</text>{D(86, 286, 'I')}{D(256, 286, 'I')}
    <text x={44} y={280} className="sm">=1</text><text x={112} y={280} className="sm">=0</text><text x={214} y={280} className="sm">=1</text><text x={282} y={280} className="sm">=0</text>
    {B('io', 8, 320, 72, "D7IT3", ['I/O', 'instr.', 'SC ← 0'])}{B('reg', 90, 320, 76, "D7I'T3", ['register', 'instr.', 'SC ← 0'])}
    {B('ind', 172, 320, 80, "D7'IT3", ['AR←M[AR]'])}{B('dir', 262, 320, 72, "D7'I'T3", ['Nothing'])}{B('mem', 176, 386, 158, 'T4, T5, T6', ['Memory-reference', 'instr., SC ← 0'])}
  </Frame>;
}
