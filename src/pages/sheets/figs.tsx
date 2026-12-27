import { DESIGNS } from '../../engine/control';
import type { Fig, Tx } from '../../engine/sheets/types';
import { useI18n } from '../../i18n';
import { Frame } from '../../ui/kit';
import { Net } from '../../ui/Net';
import { Box, Gate, Text, Wire } from '../../ui/svg';
import { pick } from './text';

/** The drawings a student compares with the one on paper. */
export function Figure({ f }: { f: Fig }) {
  const { t, lang } = useI18n(); const label = t('sh.model');
  if (f.f === 'gates') { const d = DESIGNS.find((q) => q.id === f.id)!; return <Net net={d.net} vals={Object.fromEntries(d.net.inputs.map((n) => [n, 0]))} label={label} kind={() => 'control'} gk="control" />; }
  if (f.f === 'swap') return <Frame w={330} h={232} label={label} max={520}>
    <Text x={14} y={84} a="start">{f.ctl[0]}</Text><Wire k="control" p={[[34, 80], [60, 80]]} /><Text x={14} y={112} a="start">{f.ctl[1]}</Text><Wire k="control" p={[[34, 108], [60, 108]]} /><Gate t="AND" x={60} y={94} h={40} />
    <Wire k="control" p={[[100, 94], [130, 94], [130, 46], [160, 46]]} arrow /><Wire k="control" p={[[130, 94], [130, 176], [160, 176]]} arrow dots={[[130, 94]]} />
    <Box x={160} y={24} w={110} h={52} title={f.a} /><Box x={160} y={154} w={110} h={52} title={f.b} /><Text x={166} y={42} a="start" c="sm">LD</Text><Text x={166} y={172} a="start" c="sm">LD</Text>
    <Wire v={1} p={[[196, 76], [196, 154]]} arrow /><Wire v={1} p={[[238, 154], [238, 76]]} arrow />
    <Text x={302} y={20}>{t('sig.clock')}</Text><Wire k="clock" p={[[302, 28], [302, 50], [270, 50]]} arrow /><Wire k="clock" p={[[302, 50], [302, 180], [270, 180]]} arrow dots={[[302, 50]]} />
  </Frame>;
  if (f.f === 'cond') return <Frame w={346} h={262} label={label} max={540}>
    <Text x={10} y={36} a="start">{f.v[0]}</Text><Wire k="control" p={[[24, 32], [116, 32]]} /><Text x={10} y={66} a="start">{f.v[1]}</Text><Wire k="control" p={[[24, 62], [44, 62]]} /><Text x={10} y={90} a="start">{f.v[2]}</Text><Wire k="control" p={[[24, 86], [44, 86]]} /><Gate t="AND" x={44} y={74} h={36} />
    <Wire k="control" p={[[84, 74], [100, 74], [100, 52], [116, 52]]} /><Gate t="OR" x={110} y={42} h={32} /><Wire k="control" p={[[150, 42], [190, 42]]} arrow />
    <Box x={190} y={20} w={100} h={52} title={f.a} /><Text x={196} y={38} a="start" c="sm">LD</Text><Text x={322} y={20}>{t('sig.clock')}</Text><Wire k="clock" p={[[322, 28], [322, 38], [290, 38]]} arrow />
    <Box x={66} y={142} w={84} h={48} title={f.b} /><Box x={190} y={142} w={100} h={48} title="+" big /><Wire v={1} p={[[240, 72], [240, 142]]} arrow /><Wire v={1} p={[[150, 166], [190, 166]]} arrow />
    <Wire v={1} p={[[240, 190], [240, 226], [328, 226], [328, 60], [290, 60]]} arrow />
  </Frame>;
  if (f.f === 'mux') return <Frame w={352} h={300} label={label} max={560}>
    <Text x={8} y={70} a="start">S</Text><Wire k="control" p={[[24, 66], [250, 66]]} /><Text x={8} y={100} a="start">Cin</Text><Wire k="control" p={[[36, 96], [250, 96]]} />
    {[1, 0].map((i, n) => { const x = 116 + n * 128; return <g key={i}><Box x={x - 44} y={36} w={88} h={92} k="control">{f.y.map((y, r) => <g key={r}><text x={x - 36} y={56 + r * 20}>{r}</text><text x={x + 36} y={56 + r * 20} textAnchor="end" className="ttl">{y === '0' || y === '1' ? y : y.replace('B', 'B' + i)}</text></g>)}</Box>
      <Text x={x} y={26} c="sm">MUX 4×1</Text><Wire v={1} p={[[x - 20, 128], [x - 20, 182]]} arrow /><Text x={x + 22} y={150}>A{i}</Text><Wire v={1} p={[[x + 22, 156], [x + 22, 182]]} arrow /><Box x={x - 42} y={182} w={84} h={46} title="FA" /><Wire v={1} p={[[x, 228], [x, 262]]} arrow /><Text x={x} y={280}>D{i}</Text></g>; })}
    <Wire p={[[202, 205], [158, 205]]} arrow /><Text x={180} y={198} c="sm">C1</Text><Wire p={[[74, 205], [34, 205]]} arrow /><Text x={50} y={198} c="sm">C2</Text><Text x={326} y={198}>Cin</Text><Wire k="control" p={[[340, 205], [286, 205]]} arrow />
  </Frame>;
  const W = 330, rows = f.cols[0].rows.length, h = (x: Tx) => pick(lang, x);
  return <Frame w={W} h={rows * 34 + 92} label={label} max={520}><Text x={4} y={16} a="start" c="sm mut">{t('sh.high')}</Text><Text x={4} y={rows * 34 + 82} a="start" c="sm mut">{t('sh.low')}</Text>
    {f.cols.map((c, i) => { const x = 40 + i * 110; return <g key={i}><Text x={x + 34} y={38} c="ttl">{h(c.h)}</Text>{c.rows.map((r, j) => <Box key={j} x={x} y={48 + j * 34} w={68} h={34} title={r} on={j === c.sp} />)}<Text x={x - 21} y={62 + c.sp * 34} c="sm">$sp</Text><Wire v={1} k="address" p={[[x - 34, 70 + c.sp * 34], [x - 2, 70 + c.sp * 34]]} arrow /></g>; })}
  </Frame>;
}
