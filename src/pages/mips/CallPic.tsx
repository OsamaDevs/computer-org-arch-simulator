/** Caller and called function side by side, with the two arrows of a call. The return arrow ends at the line after jal. */
import { Frame } from '../../ui/kit';

const RH = 25, W = 324, BW = 145, RX = W - BW - 2; const y = (i: number) => 26 + i * RH, mid = (i: number) => y(i) + RH / 2;
interface Props { label: string; heads: [string, string]; /** First line: the name of the function. */ er: string[]; ed: string[]; jal: number; jr: number; now?: [0 | 1, number]; go?: 'call' | 'ret'; /** The return does not reach the caller. */ lost?: boolean; /** Line of the called function where a wrong return lands. */ own?: number }
export function CallPic({ label, heads, er, ed, jal, jr, now, go, lost, own }: Props) {
  const ret = jal + 1; const box = (side: 0 | 1, rows: string[]) => { const x = side ? RX : 2; return <g><text x={x} y={14} className="sm mut">{heads[side]}</text><rect className="cbox" x={x} y={22} width={BW} height={rows.length * RH + 6} rx={4} />{rows.map((l, i) => <g key={i}>{now?.[0] === side && now[1] === i && <rect className="cnow" x={x + 1} y={y(i)} width={BW - 2} height={RH} />}{!side && i === ret && <rect className={'cret' + (lost ? '' : ' on')} x={x + 3} y={y(i) + 1} width={BW - 6} height={RH - 2} rx={3} />}{!!side && i === own && <rect className="cbad" x={x + 3} y={y(i) + 1} width={BW - 6} height={RH - 2} rx={3} />}
    <text x={x + 8} y={y(i) + 17} className={(i ? (l === '…' ? 'mut' : '') : 'ttl') + (l.length > 16 ? ' sm' : '')}>{l}</text></g>)}</g>; };
  return <Frame w={W} h={Math.max(er.length, ed.length) * RH + 32} label={label} max={440}>{box(0, er)}{box(1, ed)}
    <g className={'carr' + (go === 'call' ? ' on' : '')}><path d={`M${BW + 2} ${mid(jal)}H${BW + 12}V${mid(0)}H${RX - 5}`} /><path className="tip" d={`M${RX - 1} ${mid(0)}l-8 -4.500v9z`} /></g>
    {own !== undefined ? <g className="carr bad on"><path d={`M${RX} ${mid(jr)}H${RX - 12}V${mid(own)}H${RX - 4}`} /><path className="tip" d={`M${RX + 1} ${mid(own)}l-8 -4.500v9z`} /></g> : !lost && <g className={'carr back' + (go === 'ret' ? ' on' : '')}><path d={`M${RX} ${mid(jr)}${jr === ret ? '' : `H${RX - 11}V${mid(ret)}`}H${BW + 7}`} /><path className="tip" d={`M${BW + 3} ${mid(ret)}l8 -4.500v9z`} /></g>}
  </Frame>;
}
