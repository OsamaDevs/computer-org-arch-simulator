import { useState } from 'react';
import type { Bit } from '../../engine/bits';
import { bin } from '../../engine/bits';
import { BUS } from '../../engine/basic';
import { DESIGNS, exclusive, TABLE } from '../../engine/control';
import { evalNet } from '../../engine/net';
import { useI18n, type Key, type Msg } from '../../i18n';
import { Seg, Sim, Table } from '../../ui/kit';
import { Net } from '../../ui/Net';

const FIRST: Record<string, string[]> = { ar: ['T0'], read: ['T1'], write: ['D3', 'T4'], ien: ['p', 'B7'], enc: ['x2'], x1: ['D4', 'T4'], ac: ['D1', 'T5'] };
const on = (l: string[]) => Object.fromEntries(l.map((n) => [n, 1])) as Record<string, Bit>;
export function Control() {
  const { t } = useI18n(); const [i, setI] = useState(0); const [v, setV] = useState<Record<string, Bit>>(on(FIRST.ar)); const [ien, setIen] = useState<Bit>(0);
  const d = DESIGNS[i]; const e = evalNet(d.net, v); const outs = d.net.outs.filter((o) => e[o.from]);
  const flip = (n: string) => setV((p) => { const q = { ...p }; const was = q[n]; for (const k of d.net.inputs) if (exclusive(k) === exclusive(n)) q[k] = 0; q[n] = was ? 0 : 1; return q; });
  const hits = TABLE.filter((s) => (d.id === 'enc' ? DESIGNS[5] : d).find.test(s.micro)); const what: Record<string, string> = { ar: 'AR ← ?', read: '? ← M[AR]', write: 'M[AR] ← ?', ien: 'IEN ← ?', enc: '? ← AR', x1: '? ← AR', ac: 'AC ← ?' };
  let now: Msg = outs.length ? { k: 'c5.ctl.on', v: { o: outs.map((o) => o.name).join(', '), i: d.net.inputs.filter((x) => v[x]).join(', ') } } : { k: 'c5.ctl.off' };
  if (d.id === 'ien') { const j = e.j, k = e.k; const q = j && k ? (ien ? 0 : 1) : j ? 1 : k ? 0 : ien; now = { k: 'c5.ctl.j', v: { q, j, k } }; }
  if (d.id === 'enc') { const s = e.s2 * 4 + e.s1 * 2 + e.s0; now = { k: 'c5.ctl.enc.now', v: { s: bin(s, 3), r: s ? (BUS[s] === 'M' ? 'M[AR]' : BUS[s]) : '—' } }; }
  const setRow = (ctl: string) => { const n: Record<string, Bit> = {}; const neg = /([A-Z]\d?)'/g; const s = ctl.replace(neg, ''); for (const x of d.net.inputs) if (new RegExp(`${x}(?!\\d)`).test(s)) n[x] = 1; setV(d.id === 'enc' ? { x1: 1 } : n); };
  return <Sim id="c5.ctl" layout="wide" now={now} legend={['control']} notes={d.id === 'read' ? ['n.read'] : d.id === 'ac' ? ['n.acshl'] : undefined}
    table={<Table caption={t('c5.ctl.table', { t: what[d.id] })} head={['Control', 'Microoperations']} rows={hits.map((h) => [h.ctl, <>{h.micro}</>])} cur={hits.findIndex((h) => { const n = h.ctl.replace(/([A-Z]\d?)'/g, ''); const need = d.net.inputs.filter((x) => new RegExp(`${x}(?!\\d)`).test(n)); const no = [...h.ctl.matchAll(/([A-Z]\d?)'/g)].map((m) => m[1]); return need.length > 0 && need.every((x) => v[x]) && no.every((x) => !v[x]) && d.id !== 'enc'; })} onPick={(r) => setRow(hits[r].ctl)} />}>
    <Seg label={t('c5.ctl.pick')} value={i} options={DESIGNS.map((x, j) => ({ v: j, l: t(`c5.ctl.${x.id}` as Key) }))} onChange={(j) => { setI(j); setV(on(FIRST[DESIGNS[j].id])); }} ltr={false} />
    <Net net={d.net} vals={v} onFlip={flip} label={t(`c5.ctl.${d.id}` as Key)} kind={() => 'control'} gk="control" />
    <div className="pulse">{d.eq.map((q) => <div key={q}>{q}</div>)}</div>
    {d.id === 'ien' && <Seg label="IEN" value={ien} options={[{ v: 0, l: '0' }, { v: 1, l: '1' }]} onChange={setIen} />}
  </Sim>;
}
