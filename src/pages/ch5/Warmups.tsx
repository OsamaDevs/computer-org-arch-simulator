import { useEffect, useState } from 'react';
import { disasm, fieldSizes, IOI, MRI, RRI } from '../../engine/basic';
import { bin, bit, flipBit, hex } from '../../engine/bits';
import { Txt, useI18n } from '../../i18n';
import { BitRow, Field, Frame, Row, Seg, Sim, Table } from '../../ui/kit';
import { Text, Wire } from '../../ui/svg';

/** Lets the prediction below show its case here. */
type Demo = { demo?: { current: (() => void) | null } };
const useDemo = (demo: Demo['demo'], run: () => void) => useEffect(() => { if (demo) demo.current = run; });
export function Format({ demo }: Demo) {
  const { t } = useI18n(); const [w, setW] = useState(0x932e); useDemo(demo, () => setW(0x1024));
  const op = (w >> 12) & 7, i = bit(w, 15), name = disasm(w).split(' ')[0];
  const all: [string, string, number][] = [...MRI.map((m, k): [string, string, number] => [m, `${hex(k, 1)}xxx / ${hex(k + 8, 1)}xxx`, (w & 0x8fff) | (k << 12)]), ...Object.entries({ ...RRI, ...IOI }).map(([m, v]): [string, string, number] => [m, hex(v, 4), v])];
  const cur = all.findIndex(([m]) => m === name);
  return <Sim id="c5.format" legend={undefined}
    now={{ k: op < 7 ? 'c5.format.mem' : i ? 'c5.format.io' : 'c5.format.reg', v: { i, op: bin(op, 3), name, a: hex(w & 0xfff, 3), mode: t(i ? 'c5.indirect' : 'c5.direct') } }}
    presets={[{ label: '932E = ADD I 32E', run: () => setW(0x932e) }, { label: '0001 0000 0010 0100', run: () => setW(0x1024) }, { label: '1011 0001 0010 0100', run: () => setW(0xb124) }, { label: '0111 0000 0010 0000', run: () => setW(0x7020) }]}
    table={<Table caption={t('c5.table')} head={['', 'Hex']} rows={all.map(([m, h]) => [m, h])} cur={cur} onPick={(k) => setW(all[k][2])} />} notes={['n.bi']}>
    <Frame w={336} h={120} label={t('c5.format.title')} max={620}>
      {[[10, 34, 'I', '15', i, 'control'], [44, 84, 'Opcode', '14–12', bin(op, 3), 'control'], [128, 198, op < 7 ? 'Address' : i ? 'I/O operation' : 'Register operation', '11–0', bin(w & 0xfff, 12), 'address']].map(([x, W, l, r, v, k]) => <g key={r as string} className={`box k-${k} on`}><rect x={x as number} y={44} width={W as number} height={40} /><Text x={(x as number) + (W as number) / 2} y={36} c="sm">{r}</Text><text className="big" x={(x as number) + (W as number) / 2} y={70} textAnchor="middle">{v}</text><Text x={(x as number) + (W as number) / 2} y={104}>{l}</Text></g>)}
    </Frame>
    <BitRow label="IR" name="IR" value={w} n={16} onChange={setW} /><p className="ltr mono"><b>{hex(w, 4)}</b> = {disasm(w)}</p><p className="hint"><Txt k="c5.format.order" terms={false} /></p>
    <Seg label={t('c5.addr.mode')} value={i} options={[{ v: 0, l: '0' }, { v: 1, l: '1' }]} onChange={(v) => v !== i && setW(flipBit(w, 15))} />
  </Sim>;
}
export function Addressing({ demo }: Demo) {
  const { t } = useI18n(); const [I, setI] = useState<0 | 1>(0); const [a, setA] = useState(457); const [ptr, setPtr] = useState(1350); const [v, setV] = useState(25);
  useDemo(demo, () => { setI(1); setA(200); setPtr(500); setV(7); }); const at = I ? 35 : 22, eff = I ? ptr : a; const okA = (s: string) => /^\d{1,4}$/.test(s) && +s < 4096;
  const row = (y: number, l: string, body: React.ReactNode, on = false) => <g className={'box k-address' + (on ? ' on' : '')}><rect x={64} y={y} width={206} height={34} />{body}<Text x={58} y={y + 22} a="end">{l}</Text></g>;
  return <Sim id="c5.addr" legend={['address', 'data']}
    now={[{ k: I ? 'c5.addr.i' : 'c5.addr.d', v: { a: eff, p: a, v } }, { k: I ? 'c5.addr.refs3' : 'c5.addr.refs2' }]}
    presets={[{ label: '22: ADD 457', run: () => { setI(0); setA(457); } }, { label: '35: ADD I 300, M[300] = 1350', run: () => { setI(1); setA(300); setPtr(1350); } }]}
    table={<Table caption={t('c5.addr.eff', { a: eff })} head={['I', 'Effective address']} rows={[['0', 'address field'], ['1', 'M[address field]']]} cur={I} onPick={(i) => { setI(i as 0 | 1); if (i && a === 457) setA(300); if (!i && a === 300) setA(457); }} />}>
    <Frame w={336} h={I ? 372 : 330} label={t('c5.addr.title')} max={460}>
      <Text x={167} y={18}>Memory</Text>
      {row(28, String(at), <><path className="arc" style={{ stroke: 'var(--ink)' }} d="M94 28V62M146 28V62" /><Text x={79} y={50}>{I}</Text><Text x={120} y={50}>ADD</Text><Text x={208} y={50}>{a}</Text></>)}
      <rect x={64} y={62} width={206} height={I ? 40 : 60} className="gapm" />
      {I === 1 && row(102, String(a), <Text x={167} y={124}>{ptr}</Text>, true)}{I === 1 && <rect x={64} y={136} width={206} height={28} className="gapm" />}
      {row(I ? 164 : 122, String(eff), <Text x={167} y={I ? 186 : 144} c="big">{v}</Text>, true)}
      {I ? <><Wire k="address" v p={[[270, 45], [290, 45], [290, 119], [270, 119]]} arrow /><Wire k="address" v p={[[270, 125], [308, 125], [308, 181], [270, 181]]} arrow /></> : <Wire k="address" v p={[[270, 45], [292, 45], [292, 139], [270, 139]]} arrow />}
      {(() => { const y = I ? 198 : 156; return <><Wire v p={[[167, y], [167, y + 40]]} arrow /><g className="box"><circle cx={167} cy={y + 54} r={14} fill="var(--panel)" stroke="var(--ink)" /></g><Text x={167} y={y + 59} c="big">+</Text><Wire v p={[[167, y + 68], [167, y + 100]]} arrow /><g className="box k-data on"><rect x={96} y={y + 100} width={142} height={34} /></g><Text x={167} y={y + 122}>AC</Text><Wire v p={[[96, y + 117], [44, y + 117], [44, y + 54], [153, y + 54]]} arrow /></>; })()}
    </Frame>
    <Row><Seg label={t('c5.addr.mode')} value={I} options={[{ v: 0, l: '0' }, { v: 1, l: '1' }]} onChange={setI} /><Field label={t('c5.addr.field')} value={String(a)} check={okA} onCommit={(s) => setA(+s)} width={90} />
      {I === 1 && <Field label={t('c5.addr.ptr')} value={String(ptr)} check={okA} onCommit={(s) => setPtr(+s)} width={90} />}<Field label={t('c5.addr.op')} value={String(v)} check={(s) => /^\d{1,5}$/.test(s)} onCommit={(s) => setV(+s)} width={90} /></Row>
  </Sim>;
}
const K = (n: number) => (n >= 2 ** 20 ? n / 2 ** 20 + 'M' : n >= 1024 ? n / 1024 + 'K' : String(n));
export function Fields({ demo }: Demo) {
  const { t } = useI18n(); const [o, set] = useState({ wordBits: 24, words: 2 ** 16, regs: 16, indirect: true }); useDemo(demo, () => set({ wordBits: 24, words: 2 ** 13, regs: 16, indirect: true }));
  const f = fieldSizes({ ...o, ops: 1 }); const bad = f.spare < 1;
  const parts: [string, number, string][] = ([['I', f.i, 'control'], ['Opcode', Math.max(f.spare, 0), 'control'], [t('c5.fields.reg'), f.reg, 'data'], [t('c5.fields.addr'), f.addr, 'address']] as [string, number, string][]).filter((p) => p[1] > 0);
  return <Sim id="c5.fields" now={bad ? { k: 'c5.fields.bad', v: { u: f.used + 1, w: o.wordBits } } : [{ k: 'c5.fields.now', v: { m: K(o.words), a: f.addr, n: o.words, op: f.spare, k: 2 ** f.spare } }, { k: 'c5.fields.mem2', v: { w: o.wordBits, a: f.addr } }]}
    presets={[{ label: '64K × 24, 16 registers, I', run: () => set({ wordBits: 24, words: 65536, regs: 16, indirect: true }) }, { label: 'Sheet 2 Q1: 256K × 32, 64 registers, I', run: () => set({ wordBits: 32, words: 2 ** 18, regs: 64, indirect: true }) }, { label: '4K × 16, I', run: () => set({ wordBits: 16, words: 4096, regs: 1, indirect: true }) }, { label: '64K × 24, 16 registers, no I', run: () => set({ wordBits: 24, words: 65536, regs: 16, indirect: false }) }]}>
    <div className="fieldbar" dir="ltr" role="img" aria-label={parts.map((p) => `${p[0]} ${p[1]}`).join(', ')}>{parts.map(([l, n, k]) => <span key={l} className={'k-' + k} style={{ flexGrow: n }}><b>{n}</b><small>{l}</small></span>)}</div>
    <Row><Seg label={t('c5.fields.word')} value={o.wordBits} options={[16, 24, 32].map((v) => ({ v, l: v }))} onChange={(v) => set({ ...o, wordBits: v })} /><Seg label={t('c5.fields.ind')} value={o.indirect ? 1 : 0} options={[{ v: 1, l: t('c5.fields.yes') }, { v: 0, l: t('c5.fields.no') }]} onChange={(v) => set({ ...o, indirect: !!v })} /></Row>
    <Row><label className="field"><span>{t('c5.fields.mem')}</span><select dir="ltr" value={o.words} onChange={(e) => set({ ...o, words: +e.target.value })}>{[10, 11, 12, 13, 14, 15, 16, 18, 20].map((b) => <option key={b} value={2 ** b}>{K(2 ** b)}</option>)}</select></label>
      <label className="field"><span>{t('c5.fields.regs')}</span><select dir="ltr" value={o.regs} onChange={(e) => set({ ...o, regs: +e.target.value })}>{[1, 8, 16, 32, 64, 128].map((b) => <option key={b} value={b}>{b === 1 ? '—' : b}</option>)}</select></label></Row>
  </Sim>;
}
