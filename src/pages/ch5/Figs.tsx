/** The small drawings of the guided examples. Each stop lights one part and dims the rest. */
import { bin, hex } from '../../engine/bits';
import { newCpu } from '../../engine/basic';
import type { Who } from '../../engine/slow';
import { working } from '../../engine/working';
import { useI18n } from '../../i18n';
import { Frame } from '../../ui/kit';
import { Gate, GW, pinYs, Text, Wire } from '../../ui/svg';
import { Mini } from './Mini';
import { Work } from './Work';

export function WordFig({ i }: { i: number }) {
  const { t } = useI18n(); const w = i === 5 ? 0x7800 : 0x932e; const b = bin(w, 16); const reg = i === 5; const X = (n: number) => 12 + n * 19.5;
  const F: { a: number; n: number; name: string; as: string; k: string; at: number }[] = [{ a: 0, n: 1, name: 'I', as: reg ? '0' : 'I', k: 'control', at: 3 }, { a: 1, n: 3, name: 'opcode', as: reg ? '111' : 'ADD', k: 'control', at: 2 }, { a: 4, n: 12, name: reg ? 'operation' : 'address', as: reg ? 'CLA' : '32E', k: 'address', at: 1 }];
  const on = (f: (typeof F)[number]) => i === 0 || i >= 4 || i === f.at; const seen = (f: (typeof F)[number]) => i >= 4 || (i > 0 && i >= f.at);
  return <Frame w={336} h={156} label={t('ls.word')} max={560}>
    {[0, 1, 2, 3].map((n) => <Text key={n} x={X(n * 4 + 2)} y={24} c="big">{hex(w, 4)[n]}</Text>)}{[0, 1, 2, 3].map((n) => <path key={n} className="brace" d={`M${X(n * 4) + 3} 36V31H${X(n * 4 + 4) - 3}V36`} />)}
    {F.map((f) => <g key={f.name} className={`box k-${f.k}` + (on(f) && i > 0 ? ' on' : '') + (on(f) ? '' : ' dimp')}><rect x={X(f.a)} y={44} width={f.n * 19.5} height={36} />{b.slice(f.a, f.a + f.n).split('').map((c, n) => <text key={n} x={X(f.a + n) + 9.75} y={67} textAnchor="middle" className={on(f) ? 'big' : ''}>{c}</text>)}
      {seen(f) && <><Text x={f.a === 0 ? 12 : X(f.a + f.n / 2)} y={100} a={f.a === 0 ? 'start' : 'middle'} c="sm">{f.name}</Text>{(i >= 4 || i === f.at) && <Text x={f.a === 0 ? 17 : X(f.a + f.n / 2)} y={122} a={f.a === 0 ? 'start' : 'middle'} c="big">{f.as}</Text>}</>}</g>)}
    {i >= 4 && <Text x={168} y={148} c="ttl">{reg ? '7800 = CLA' : '932E = ADD I 32E'}</Text>}
  </Frame>;
}
export function AddrFig({ i }: { i: number }) {
  const { t } = useI18n(); const dir = i === 5; const rows: [string, string, number][] = dir ? [['22', 'ADD 457', 30], ['457', '25', 162]] : [['35', 'ADD I 300', 30], ['300', i >= 2 ? '1350' : '', 96], ['1350', i >= 4 ? '25' : '', 162]];
  const lit = dir ? [0, 1] : [[0], [0, 1], [1], [1, 2], [2], []][i]; const reads = [1, 1, 2, 2, 3, 2][i]; const y = (n: number) => rows[n][2];
  return <Frame w={336} h={262} label={t('c5.addr.title')} max={440}>
    <Text x={165} y={18} c="sm">{t('ls.r.M')}</Text>
    {rows.map(([a, v], n) => { const show = dir || n === 0 || i >= (n === 1 ? 1 : 3); return <g key={a} className={'box k-address' + (lit.includes(n) ? ' on' : show ? '' : ' dimp')}><rect x={70} y={y(n)} width={190} height={36} />{show && <Text x={62} y={y(n) + 23} a="end" c={lit.includes(n) ? 'ttl' : ''}>{a}</Text>}<text x={165} y={y(n) + 24} textAnchor="middle" className={lit.includes(n) ? 'big' : ''}>{v}</text></g>; })}
    {dir ? <Wire k="address" v p={[[260, 48], [296, 48], [296, 180], [260, 180]]} arrow /> : <>{i >= 1 && <Wire k="address" v={i < 3} p={[[260, 48], [290, 48], [290, 108], [260, 108]]} arrow />}{i >= 3 && <Wire k="address" v p={[[260, 122], [310, 122], [310, 180], [260, 180]]} arrow />}</>}
    <g className={'box k-data' + (i >= 4 ? ' on' : ' dimp')}><rect x={132} y={222} width={66} height={34} /><Text x={165} y={244} c="ttl">AC</Text></g>{i >= 4 && <Wire v p={[[165, 198], [165, 222]]} arrow />}
    <text x={8} y={244} className="ttl reads">{t('ls.reads', { n: reads })}</text>
  </Frame>;
}
export function SizeFig({ i }: { i: number }) {
  const { t } = useI18n(); const X = (n: number) => 12 + n * 13; const F: [number, number, string, string, string, number][] = [[0, 1, 'I', 'direct / indirect', 'control', 3], [1, 3, 'opcode', '24 − 16 − 4 − 1', 'control', 4], [4, 4, 'register', '16 = 2^4', 'data', 2], [8, 16, 'address', '64K = 2^16', 'address', 1]];
  return <Frame w={336} h={128} label={t('c5.fields.title')} max={560}>
    <Text x={168} y={20} c="ttl">24 bits</Text><path className="brace" d="M14 34V28H322V34" />
    {F.map(([a, n, name, calc, k, at]) => <g key={name} className={`box k-${k}` + (i === at ? ' on' : i > at ? '' : ' dimp')}><rect x={X(a)} y={42} width={n * 13} height={38} />{i >= at ? <text x={X(a + n / 2)} y={67} textAnchor="middle" className="big">{n}</text> : Array.from({ length: n }, (_, q) => <text key={q} x={X(a + q) + 6.5} y={65} textAnchor="middle" className="sm">·</text>)}</g>)}
    {F.map(([a, n, name, calc, , at]) => i === at && <g key={name}><Text x={at === 1 ? X(a + n / 2) : 168} y={101} c="ttl">{name}: {n}</Text><Text x={at === 1 ? X(a + n / 2) : 168} y={120}>{calc}</Text></g>)}
  </Frame>;
}
const BC = newCpu({ PC: 0x010, AR: 0x000, IR: 0x0000, DR: 0x0005, AC: 0x0003 }, { 0x010: 0x1016, 0x016: 0x0005 }); const AFTER = { ...BC, AR: 0x010 };
export function BusFig({ i }: { i: number }) {
  const S: Omit<Parameters<typeof Mini>[0], 'words'>[] = [
    { c: BC, code: 2, on: ['PC'] }, { c: BC, code: 2, talk: 'PC', value: '010', on: ['PC'] }, { c: BC, code: 2, talk: 'PC', value: '010', on: ['PC', 'AR'], sig: { AR: 'LD' } }, { c: AFTER, code: 2, talk: 'PC', listen: 'AR', value: '010', on: ['PC', 'AR'], sig: { AR: 'LD' }, changed: ['AR'] },
    { c: AFTER, code: 7, talk: 'M', value: '1016', on: ['M', 'AR'], sig: { M: 'Read' } }, { c: { ...AFTER, AC: 8 }, code: 0, talk: 'ALU', listen: 'AC', on: ['ALU', 'DR', 'AC'] as Who[], sig: { AC: 'LD' }, changed: ['AC'] }];
  return <Mini words={[0x010, 0x016]} {...S[i]} />;
}
export function WorkFig({ i }: { i: number }) { return i === 5 ? <Work w={working('AND', 0x6a0f, 0xb3c5)} /> : <Work w={working('ADD', 0x6a0f, 0xb3c5)} cols={i === 0 ? 0 : i === 1 ? 1 : 16} e={i >= 3} hx={i >= 4} />; }
export function IoFig({ i }: { i: number }) {
  const { t } = useI18n(); const S = [{ ien: '1', r: '0', pc: '256', m: '—', on: ['kb', 'inpr', 'fgi'] }, { ien: '1', r: '0', pc: '256', m: '—', on: ['ien'] }, { ien: '1', r: '1', pc: '256', m: '—', on: ['fgi', 'ien', 'r'] }, { ien: '1', r: '1', pc: '256', m: '256', on: ['pc', 'm0'] }, { ien: '0', r: '0', pc: '1', m: '256', on: ['pc', 'm1', 'ien'] }, { ien: '0', r: '0', pc: '256', m: '256', on: ['pc', 'm0'] }][i];
  const B = (k: string, x: number, y: number, w: number, title: string, v: string, sub?: string) => <g className={'box k-data' + (S.on.includes(k) ? ' on' : ' dimp')}><rect x={x} y={y} width={w} height={46} rx={4} /><text x={x + 9} y={y + 19} className="ttl">{title}</text>{sub && <text x={x + 9} y={y + 37} className="sm">{sub}</text>}<text x={x + w - 9} y={y + (sub ? 20 : 30)} textAnchor="end" className="big">{v}</text></g>;
  return <Frame w={336} h={252} label={t('ls.iofig')} max={460}>
    {B('kb', 12, 12, 140, t('ls.kbd'), 'A')}{B('inpr', 190, 12, 134, 'INPR', 'A')}<Wire p={[[152, 35], [190, 35]]} v={i === 0} arrow />
    {B('fgi', 12, 84, 92, 'FGI', i === 5 ? '0' : '1', t('ls.bell'))}{B('ien', 116, 84, 92, 'IEN', S.ien, t('ls.switch'))}{B('r', 232, 84, 92, 'R', S.r, t('ls.ask'))}
    <Wire p={[[58, 130], [58, 144], [278, 144], [278, 130]]} v={i === 2} k="control" arrow /><Wire p={[[162, 130], [162, 144]]} v={i === 2} k="control" />
    {B('pc', 12, 176, 100, 'PC', S.pc)}
    <g className={'box k-address' + (S.on.includes('m0') ? ' on' : ' dimp')}><rect x={170} y={168} width={154} height={32} /><text x={180} y={189} className="ttl">0:</text><text x={314} y={189} textAnchor="end" className="big">{S.m}</text></g>
    <g className={'box k-address' + (S.on.includes('m1') ? ' on' : ' dimp')}><rect x={170} y={204} width={154} height={32} /><text x={180} y={225} className="ttl">1:</text><text x={314} y={225} textAnchor="end">BUN 1120</text></g>
    {i === 3 && <Wire p={[[112, 192], [170, 184]]} v arrow />}{i === 5 && <Wire p={[[170, 184], [112, 192]]} v arrow />}{i === 4 && <Wire p={[[112, 206], [170, 220]]} v k="address" arrow />}
  </Frame>;
}
const SOME: [string, string][] = [['D0T4', 'DR ← M[AR]'], ['D0T5', 'AC ← AC ∧ DR'], ['D1T4', 'DR ← M[AR]'], ['D1T5', 'AC ← AC + DR'], ['D2T4', 'DR ← M[AR]'], ['D2T5', 'AC ← DR'], ['D6T4', 'DR ← M[AR]']];
/** LD(DR) = (D0 + D1 + D2 + D6)T4, drawn small enough for a phone. Here D1 = 1 and T4 = 1, as in ADD. */
function LdDr() {
  const ins: [string, 0 | 1][] = [['D0', 0], ['D1', 1], ['D2', 0], ['D6', 0]]; const or = 150, oh = 116, oy = 72, and = 222, ah = 56, [p, q] = pinYs(oy + ah / 4, ah, 2), ay = oy + ah / 4; const ys = pinYs(oy, oh, 4); const pin = (n: string, v: 0 | 1, y: number) => <text x={10} y={y + 5} className={v ? 'ttl codet' : ''}>{n} = {v}</text>;
  return <Frame w={336} h={186} label="LD(DR) = (D0 + D1 + D2 + D6)T4" max={440}>
    {ins.map(([n, v], j) => <g key={n}>{pin(n, v, ys[j])}<Wire k="control" v={!!v} p={[[64, ys[j]], [or + 5, ys[j]]]} /></g>)}<Gate t="OR" x={or} y={oy} h={oh} />
    <Wire k="control" v p={[[or + GW, oy], [and, p]]} />{pin('T4', 1, 160)}<Wire k="control" v p={[[64, 160], [204, 160], [204, q], [and, q]]} /><Gate t="AND" x={and} y={ay} h={ah} />
    <Wire k="control" v p={[[and + GW, ay], [and + GW + 14, ay]]} /><text x={and + GW + 18} y={ay + 5} className="ttl codet">LD(DR)</text>
  </Frame>;
}
export function CtlFig({ i }: { i: number }) {
  const { t } = useI18n(); if (i === 4) return <LdDr />;
  return <div className="ctlfig"><div className="gridwrap"><table className="qgrid" dir="ltr" aria-label={t('ls.rowsome')}><tbody>{SOME.map(([c, m]) => { const hit = m.startsWith('DR ←'); return <tr key={c} className={hit ? 'hit' : 'dimr'}><td className={i === 1 && hit ? 'mark' : ''}><b>{c}:</b></td><td className={i === 0 && hit ? 'mark' : ''}>{m}</td></tr>; })}</tbody></table></div>
    {i >= 2 && <div className="pulse">LD(DR) = {i === 2 ? 'D0T4 + D1T4 + D2T4 + D6T4' : '(D0 + D1 + D2 + D6)T4'}</div>}</div>;
}
