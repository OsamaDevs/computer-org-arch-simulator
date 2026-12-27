import type { Cpu } from '../../engine/basic';
import { bin, hex } from '../../engine/bits';
import { mnemonic } from './data';
import type { Who } from '../../engine/slow';
import { useI18n, type Key } from '../../i18n';
import { Frame } from '../../ui/kit';
import { Tap, Wire } from '../../ui/svg';

const NUM: Partial<Record<Who, number>> = { AR: 1, PC: 2, DR: 3, AC: 4, IR: 5, M: 7 };
interface Props {
  c: Cpu; /** Addresses of the memory words to draw. */ words: number[]; talk?: Who; listen?: Who; /** The word on the bus. */ value?: string;
  /** Parts that stay bright. All parts when left out. */ on?: Who[]; changed?: Who[]; /** Show the bus numbers and the select code. */ code?: number; /** Small signal names on the parts, such as LD on AR. */ sig?: Partial<Record<Who, string>>;
  pick?: (w: Who) => void;
}
/** The seven parts that carry one instruction, on a single bus. Nothing else is drawn, so a beginner sees one word move. */
export function Mini({ c, words, talk, listen, value, on, changed = [], code, sig = {}, pick }: Props) {
  const { t } = useI18n(); const mh = 30 + words.length * 19; const X = 12, W = 214, R = X + W, B = 316, G = 8;
  const order: [Who, number][] = [['PC', 44], ['AR', 44], ['M', mh], ['IR', 44], ['DR', 44], ['ALU', 40], ['AC', 44]]; const top = code === undefined ? 10 : 34;
  const y = {} as Record<Who, number>, h = {} as Record<Who, number>; let q = top; for (const [k, v] of order) { y[k] = q; h[k] = v; q += v + (k === 'DR' || k === 'ALU' ? 14 : G); } const H = q + 6;
  const mid = (k: Who) => y[k] + h[k] / 2; const dim = (k: Who) => !!on && !on.includes(k); const lit = (k: Who) => k === talk || k === listen;
  const val: Partial<Record<Who, string>> = { PC: hex(c.PC, 3), AR: hex(c.AR, 3), IR: hex(c.IR, 4), DR: hex(c.DR, 4), AC: hex(c.AC, 4) }; const adds = talk === 'ALU'; const viaBus = !!talk && talk !== '-' && !adds;
  const body = (k: Who) => <g className={'mp' + (dim(k) ? ' dimp' : '') + (lit(k) ? ' lit' : '')}><rect className="mb" x={X} y={y[k]} width={W} height={h[k]} rx={5} />
    {k === 'M' ? <><text x={X + 10} y={y.M + 19} className="ttl">{t('ls.r.M')}</text>{words.map((a, i) => <g key={a}>{(a === c.AR) && <rect x={X + 4} y={y.M + 26 + i * 19} width={W - 8} height={18} rx={3} className="mw" />}<text x={X + 10} y={y.M + 39 + i * 19} className={a === c.AR ? 'ttl' : ''}>{hex(a, 3)}: {hex(c.M[a], 4)}{i === 0 ? `  ${mnemonic(c.M[a], 'hex')}` : ''}</text></g>)}</>
      : k === 'ALU' ? <text x={X + W / 2} y={y.ALU + 25} textAnchor="middle" className="ttl">{t('ls.r.ALU')}</text>
      : <><text x={X + 10} y={y[k] + 19} className="ttl">{k}</text><text x={X + 10} y={y[k] + 36} className="sm">{t(`ls.r.${k}` as Key)}</text><text key={val[k]} x={R - 10} y={y[k] + 29} textAnchor="end" className={'big' + (changed.includes(k) ? ' chg' : '')}>{val[k]}</text></>}
    {sig[k] && <g className="sk on"><rect x={k === 'M' ? R - 54 : R - 88} y={y[k] + 5} width={sig[k]!.length * 8 + 10} height={18} rx={3} /><text x={k === 'M' ? R - 49 : R - 83} y={y[k] + 18.5}>{sig[k]}</text></g>}</g>;
  const link = (k: Who) => { const out = k === talk && !adds, into = k === listen && !adds && viaBus; const ym = mid(k); return <g key={k}><Wire p={into ? [[B, ym], [R, ym]] : [[R, ym], [B, ym]]} v={out || into} arrow={out || into} />{code !== undefined && NUM[k] && <text x={R + 8} y={ym - 7} className={'ttl' + (NUM[k] === code ? ' numon' : '')}>{NUM[k]}</text>}
    {(out || into) && <text x={(R + B) / 2 + (code === undefined ? 0 : 10)} y={ym - 8} textAnchor="middle" className="tagt">{t(out ? 'ls.talks' : 'ls.listens')}</text>}{out && value && <text x={(R + B) / 2} y={ym + 19} textAnchor="middle" className="ttl busv">{value}</text>}</g>; };
  return <Frame w={336} h={H} label={t('ls.mini')} max={440}>
    <g className="busw"><Wire p={[[B, top + 10], [B, mid('AC')]]} v={viaBus} /></g>
    {code !== undefined && <text x={X} y={20} className="ttl codet">S2 S1 S0 = {bin(code, 3)}</text>}
    {(['PC', 'AR', 'M', 'IR', 'DR', 'AC'] as Who[]).map(link)}
    <Wire p={[[X + 40, y.AR + 44], [X + 40, y.M]]} v={(talk === 'M' && !!viaBus) || listen === 'M'} k="address" arrow />
    <Wire p={[[X + 40, y.DR + 44], [X + 40, y.ALU]]} v={adds} arrow /><Wire p={[[X + 40, y.ALU + 40], [X + 40, y.AC]]} v={adds} arrow /><Wire p={[[X + 150, y.AC], [X + 150, y.ALU + 40]]} v={adds} arrow />
    {adds && <><text x={R + 8} y={mid('ALU') + 5} className="tagt">{t('ls.talks')}</text><text x={R + (code === undefined ? 8 : 24)} y={mid('AC') - 8} className="tagt">{t('ls.listens')}</text></>}
    {order.map(([k]) => (pick ? <Tap key={k} label={k === 'M' || k === 'ALU' ? t(`ls.r.${k}` as Key) : k} run={() => pick(k)}>{body(k)}</Tap> : <g key={k} data-part={k}>{body(k)}</g>))}
  </Frame>;
}
