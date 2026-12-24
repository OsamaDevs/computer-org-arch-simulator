import { bit, type Bit } from '../../engine/bits';
import type { YSrc } from '../../engine/rt';
import { Frame } from '../../ui/kit';
import { Box, Gate, Pin, Text, Wire } from '../../ui/svg';

/** Four adder stages, bit 3 on the left as in Fig. 4-6 to 4-9. Stages from `upto` on are still waiting for their carry. */
export function Ripple({ mode, a, b, y, c, s, m, upto = 4, flipA, flipB, flipM, sel, flipS, mux, out = 'S', selNames = ['S1', 'S0'], cinName, label }: { mode: 'add' | 'sub' | 'inc' | 'mux'; a: number; b: number; y: number; c: Bit[]; s: Bit[]; m: Bit; upto?: number; flipA?: (i: number) => void; flipB: (i: number) => void; flipM?: () => void; sel?: number; flipS?: (i: number) => void; mux?: YSrc[]; out?: string; selNames?: string[]; cinName?: string; label: string }) {
  const top = mode === 'mux' ? 166 : mode === 'sub' ? 138 : 72, mid = top + 20, H = top + 110; const X = (i: number) => 56 + (3 - i) * 72; const Ys = [72, 120];
  return <Frame w={346} h={H} label={label} max={620}>
    {mode === 'sub' && <><Wire k="control" v={m} p={[[328, 47], [328, 74], [X(3) - 5, 74]]} dots={[2, 1, 0].map((i) => [X(i) - 5, 74] as [number, number])} /><Wire k="control" v={m} p={[[328, 74], [328, mid], [X(0) + 26, mid]]} arrow dots={[[328, 74]]} /><Pin x={328} y={34} k="control" v={m} name="M" onFlip={flipM} /></>}
    {mode === 'mux' && <>{[1, 0].map((j, r) => <g key={j}>{(j === 1 || selNames[1] !== cinName) && <><Wire k="control" v={bit(sel!, j)} p={[[315, Ys[r]], [30, Ys[r]]]} /><Pin x={328} y={Ys[r]} k="control" v={bit(sel!, j)} name={selNames[1 - j]} onFlip={() => flipS!(j)} /></>}</g>)}{selNames[1] === cinName && <Wire k="control" v={m} p={[[328, mid - 13], [328, 120], [30, 120]]} />}</>}
    {(mode === 'add' || mode === 'mux') && <><Wire k={mode === 'mux' ? 'control' : 'data'} v={m} p={[[315, mid], [X(0) + 26, mid]]} arrow /><Pin x={328} y={mid} k={mode === 'mux' ? 'control' : 'data'} v={m} name={cinName ?? 'C0'} at="bottom" onFlip={flipM} /></>}
    {mode === 'inc' && <><Wire v={1} p={[[318, mid], [X(0) + 26, mid]]} arrow /><Text x={328} y={mid + 5} c="big">1</Text></>}
    {[3, 2, 1, 0].map((i) => { const x = X(i), bx = mode === 'inc' ? x : x - 18, ax = x + 18, dim = i >= upto; return <g key={i}>
      {mode === 'sub' ? <><Wire v={bit(b, i)} p={[[bx, 47], [bx, 90]]} /><Wire k="control" v={m} p={[[bx + 13, 74], [bx + 13, 90]]} /><g transform={`translate(${bx + 6.5} 84) rotate(90)`}><Gate t="XOR" x={0} y={0} h={26} v={bit(y, i)} /></g><Wire v={bit(y, i)} p={[[bx + 6.5, 124], [bx + 6.5, top]]} arrow /></>
        : mode === 'mux' ? <><Wire v={bit(b, i)} p={[[bx, 47], [bx, 60]]} arrow /><Box x={x - 40} y={60} w={48} h={72} k="control">{mux!.map((q, r) => <g key={r}>{r === sel && <rect className="msel" x={x - 38} y={62 + r * 17} width={44} height={17} rx={2} />}<text className={'sm' + (r === sel ? ' ttl' : ' mut')} x={x - 34} y={75 + r * 17}>{r}</text><text className={'sm' + (r === sel ? ' ttl' : ' mut')} x={x + 2} y={75 + r * 17} textAnchor="end">{q}</text></g>)}</Box><Wire v={bit(y, i)} p={[[bx, 132], [bx, top]]} arrow /><Text x={bx + 5} y={150} a="start" c="sm">Y{i}={bit(y, i)}</Text></>
        : <Wire v={bit(b, i)} p={[[bx, 47], [bx, top]]} arrow />}
      <Pin x={bx} y={34} v={bit(b, i)} name={'B' + i} onFlip={() => flipB(i)} />{mode !== 'inc' && <><Wire v={bit(a, i)} p={[[ax, 47], [ax, top]]} arrow /><Pin x={ax} y={34} v={bit(a, i)} name={'A' + i} onFlip={() => flipA!(i)} /></>}
      <Box x={x - 26} y={top} w={52} h={40} title={mode === 'inc' ? 'HA' : 'FA'} on={i === upto - 1 && upto < 4} /><Wire v={dim ? 0 : s[i]} dim={dim} p={[[x, top + 40], [x, top + 63]]} arrow />{dim ? <Text x={x} y={top + 81} c="mut">?</Text> : <Pin x={x} y={top + 76} v={s[i]} name={out + i} at="bottom" />}
      {i < 3 && <><Wire v={dim ? 0 : c[i + 1]} dim={dim} p={[[x - 26, mid], [x - 46, mid]]} arrow /><Text x={x - 36} y={mid - 8} c="sm">C{i + 1}</Text><Text x={x - 36} y={mid + 17} c="sm">{dim ? '?' : c[i + 1]}</Text></>}</g>; })}
    <Wire v={upto < 4 ? 0 : c[4]} dim={upto < 4} p={[[30, mid], [18, mid], [18, top + 63]]} arrow />{upto < 4 ? <Text x={18} y={top + 81} c="mut">?</Text> : <Pin x={18} y={top + 76} v={c[4]} name="C4" at="bottom" />}
  </Frame>;
}
