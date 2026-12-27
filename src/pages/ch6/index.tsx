import { useEffect, useState } from 'react';
import { bin, bit } from '../../engine/bits';
import { arith, decode, FUNCT, h32, jumpTarget, logic, OP, REG, role, shift } from '../../engine/mips/isa';
import { Txt, useI18n, type Key, type Msg } from '../../i18n';
import { LESSON6 } from '../../engine/lessons/ch6';
import { SHEET3 } from '../../engine/sheets/sheet3';
import { BitRow, Field, Frame, Row, Seg, Sim, SimHead, Table, useDemo, type DemoRef, type Preset } from '../../ui/kit';
import { Box, Text, Wire } from '../../ui/svg';
import type { Base } from '../ch5/data';
import { FilmPage } from '../lesson/Film';
import { Lesson } from '../mips/Lesson';
import { BaseSeg, Fields } from '../mips/parts';
import { PROGRAMS } from '../mips/programs';

type D = { demo?: DemoRef };
type S = 'sw' | 'isa' | 'hw' | 'cpu' | 'ctl' | 'dp' | 'alu' | 'regs' | 'mem' | 'io' | 'bus';
function Isa({ demo }: D) {
  const { t } = useI18n(); const [v, setV] = useState<1 | 2>(1); const [s, setS] = useState<S>('isa'); const [row, setRow] = useState(-1); useDemo(demo, () => { setV(1); setS('isa'); setRow(-1); });
  const tap = (id: S, body: React.ReactNode) => <g role="button" tabIndex={0} aria-pressed={s === id} aria-label={t(`c6.isa.${id}` as Key)} className="tapg" onClick={() => { setS(id); setRow(-1); }} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setS(id); setRow(-1); } }}>{body}</g>;
  const now: Msg = row >= 0 ? { k: 'c6.isa.row', v: { f: t(`c6.r${row + 1}` as Key), c: t(`c6.r${row + 1}c` as Key), r: t(`c6.r${row + 1}r` as Key) } } : { k: `c6.isa.${s}` as Key };
  const B = (id: S, x: number, y: number, w: number, h: number, a: string, b?: string) => tap(id, <Box x={x} y={y} w={w} h={h} title={a} sub={b} on={s === id && row < 0} />);
  return <Sim id="c6.isa" phase="about" now={now} table={<div className="tablewrap"><table className="pick prose-t"><caption>{t('c6.isa.cap')}</caption><thead><tr><th>{t('c6.isa.feat')}</th><th>CISC</th><th>RISC</th></tr></thead><tbody>{Array.from({ length: 12 }, (_, i) => <tr key={i} tabIndex={0} aria-current={row === i || undefined} className={row === i ? 'cur' : ''} onClick={() => setRow(i)} onKeyDown={(e) => e.key === 'Enter' && setRow(i)}><td><Txt k={`c6.r${i + 1}` as Key} terms={false} /></td><td><Txt k={`c6.r${i + 1}c` as Key} terms={false} /></td><td><Txt k={`c6.r${i + 1}r` as Key} terms={false} /></td></tr>)}</tbody></table></div>}>
    <Seg label={t('c6.isa.view')} value={v} onChange={(x) => { setV(x); setS(x === 1 ? 'isa' : 'cpu'); setRow(-1); }} ltr={false} options={[{ v: 1, l: t('c6.isa.v1') }, { v: 2, l: t('c6.isa.v2') }]} />
    {v === 1 ? <Frame w={336} h={270} label={t('c6.isa.v1')} max={460}>{B('sw', 48, 14, 240, 62, 'Software', 'programs')}<Wire v p={[[168, 76], [168, 100]]} arrow />{B('isa', 18, 102, 300, 66, 'ISA', 'instructions, registers, formats')}<Wire v p={[[168, 168], [168, 192]]} arrow />{B('hw', 48, 194, 240, 62, 'Hardware', 'processor')}</Frame>
      : <Frame w={344} h={352} label={t('c6.isa.v2')} max={500}>
        {B('mem', 80, 10, 184, 46, 'Memory', 'instructions and data')}{tap('bus', <Box x={158} y={84} w={28} h={258} on={s === 'bus' && row < 0}><text transform="translate(177 213) rotate(-90)" textAnchor="middle" className="ttl">BUS</text></Box>)}<Wire p={[[172, 56], [172, 84]]} v={s === 'mem' || s === 'bus'} arrow="both" />
        {tap('cpu', <Box x={6} y={84} w={122} h={258} on={s === 'cpu' && row < 0}><text x={67} y={102} textAnchor="middle" className="ttl">Processor (CPU)</text></Box>)}{B('ctl', 14, 112, 106, 40, 'Control unit')}<Wire k="control" p={[[67, 152], [67, 174]]} v={s === 'cpu' || s === 'ctl'} arrow />
        {tap('dp', <Box x={14} y={174} w={106} h={160} on={s === 'dp' && row < 0}><text x={67} y={192} textAnchor="middle" className="ttl">Datapath</text></Box>)}{B('regs', 22, 202, 90, 52, 'Registers', '$0 … $31')}<Wire p={[[67, 254], [67, 280]]} v={s === 'dp' || s === 'regs' || s === 'alu'} arrow="both" />{B('alu', 22, 280, 90, 44, 'ALU')}<Wire p={[[128, 214], [158, 214]]} v={s === 'cpu' || s === 'bus'} arrow="both" />
        {B('io', 216, 104, 122, 60, 'Input', 'devices')}{B('io', 216, 250, 122, 60, 'Output', 'devices')}<Wire p={[[186, 134], [216, 134]]} v={s === 'io' || s === 'bus'} arrow="both" /><Wire p={[[186, 280], [216, 280]]} v={s === 'io' || s === 'bus'} arrow="both" /></Frame>}
  </Sim>;
}
function Regs({ demo }: D) {
  const { t } = useI18n(); const [i, setI] = useState(8); useDemo(demo, () => setI(0));
  return <Sim id="c6.regs" phase="about" now={{ k: 'c6.regs.now', v: { n: REG[i], i, b: bin(i, 5), u: t(`c6.u.${role(i)}` as Key) } }} presets={['$zero', '$t0', '$s0', '$sp', '$ra'].map((n) => ({ label: n, run: () => setI(REG.indexOf(n as never)) }))}>
    <div className="reggrid" dir="ltr" role="group" aria-label={t('c6.regs.all')}>{REG.map((n, k) => <button key={n} aria-pressed={k === i} className={'r-' + role(k)} onClick={() => setI(k)}><b>{n}</b><small>${k}</small></button>)}</div>
    <p className="hint"><Txt k={`role.${role(i)}`} /></p>
  </Sim>;
}
const ENC = ['add $t0,$s1,$s2', 'sub $t1,$s1,$s2', 'srl $t0,$s1,8', 'addi $t0,$s7,4', 'lw $t0,52($s3)', 'sw $t0,52($s3)', 'andi $t5,$t7,19', 'j 0x0040003c'];
function Encoder({ demo }: D) {
  const { t } = useI18n(); const [asm, setAsm] = useState(ENC[0]); const [word, setWord] = useState(0x02324020); const [bad, setBad] = useState<Key | null>(null); const [n, setN] = useState(1); const [base, setBase] = useState<Base>('bin');
  const enc = async (s: string) => { setAsm(s); if (!s.trim()) { setBad('c6.enc.bad'); return; } const { Session } = await import('../../engine/mips/session'); let x = new Session(s); if (x.errors.some((e) => e.kind === 'symbol' || /not found/.test(e.msg))) { const l = /([A-Za-z_]\w*)\s*$/.exec(s)?.[1]; if (l) x = new Session(`${s}\nnop\nnop\n${l}: nop`); } if (x.errors.length || !x.stmts.length) setBad('c6.enc.bad'); else { setBad(null); setWord(x.stmts[0].word); setN(x.stmts[0].parts); } };
  useDemo(demo, () => void enc('addi $t0,$s7,4'));
  const dec = (s: string) => { const c = s.replace(/[\s_]/g, ''); const w = /^[01]{32}$/.test(c) ? parseInt(c, 2) : /^(0x)?[0-9a-f]{8}$/i.test(c) ? parseInt(c.replace(/^0x/i, ''), 16) : -1; if (w < 0) return; setWord(w); setN(1); setBad(null); const d = decode(w, 0x400000); if (d.name) setAsm(d.text); };
  const d = decode(word, 0x400000); const now: Msg = bad ? { k: bad } : !d.name ? { k: 'c6.enc.none' } : d.type === 'R' ? { k: 'c6.enc.r', v: { op: d.f[0].v, fn: d.f[5].v, n: d.name } } : d.type === 'I' ? { k: 'c6.enc.i', v: { op: d.f[0].v, n: d.name, i: d.imm } } : { k: 'c6.enc.j', v: { op: d.f[0].v, n: d.name, a: h32(jumpTarget(0x400000, d.addr26)) } };
  const list: [string, string, string][] = [...['add', 'addu', 'sub', 'subu', 'and', 'or', 'xor', 'nor', 'slt'].map((k): [string, string, string] => [k, '0', `${k} $t0,$s1,$s2`]), ...['sll', 'srl', 'sra'].map((k): [string, string, string] => [k, '0', `${k} $t0,$s1,8`]), ['jr', '0', 'jr $ra'], ...['addi', 'addiu', 'slti', 'andi', 'ori', 'xori'].map((k): [string, string, string] => [k, '', `${k} $t0,$s1,4`]), ['lui', '', 'lui $t0,0x1234'], ['lw', '', 'lw $t0,52($s3)'], ['sw', '', 'sw $t0,52($s3)'], ['beq', '', 'beq $s3,$s4,L'], ['bne', '', 'bne $s3,$s4,L'], ['j', '', 'j 0x0040003c'], ['jal', '', 'jal 0x0040003c']];
  const num = (o: Record<number, string>, k: string) => Object.keys(o).find((x) => o[+x] === k) ?? '';
  const pre: Preset[] = [...ENC.map((e): Preset => ({ label: e, from: e.startsWith('andi') ? [3, 'Q4 f'] : 'slides', run: () => void enc(e) })), ...[['Q6 b', '000000 00000 01011 01010 00010 000000'], ['Q6 d', '001100 01010 01001 0000000000001111']].map(([q, w]): Preset => ({ label: w, from: [3, q], run: () => dec(w) }))];
  return <Sim id="c6.enc" now={[now, ...(n > 1 && !bad ? [{ k: 'c6.enc.many', v: { n } } as Msg] : []), { k: 'c6.enc.order' }]} presets={pre} notes={['n.sa']}
    table={<Table caption={t('c6.enc.tab')} head={['', 'opcode', 'funct']} rows={list.map(([k, r]) => [k, r || num(OP, k), r ? num(FUNCT, k) : '—'])} cur={list.findIndex(([k]) => k === d.name)} onPick={(i) => void enc(list[i][2])} />}>
    <Row><Field label={t('c6.enc.asm')} value={asm} onCommit={(s) => void enc(s)} width={260} /><Field label={t('c6.enc.word')} value={h32(word)} onCommit={dec} check={(s) => /^((0x)?[0-9a-f]{8}|([01]\s*){32})$/i.test(s.trim())} width={280} /></Row>
    <Fields d={d} word={word} base={base} /><BaseSeg base={base} set={setBase} /><p className="mono ltr bin32">{d.f.map((f) => bin(f.v, f.w)).join(' ')}</p>
  </Sim>;
}
const num = (s: string) => { const x = s.trim(); return /^0x[0-9a-f]{1,8}$/i.test(x) ? parseInt(x, 16) | 0 : /^-?\d{1,10}$/.test(x) && +x >= -(2 ** 31) && +x < 2 ** 31 ? +x : NaN; };
const isNum = (s: string) => !Number.isNaN(num(s));
function Arith({ demo }: D) {
  const { t } = useI18n(); const ops = ['add', 'addu', 'sub', 'subu', 'addi', 'addiu'] as const; const [op, setOp] = useState<(typeof ops)[number]>('add'); const [a, setA] = useState('0x7fffffff'); const [b, setB] = useState('1'); const old = 7; useDemo(demo, () => { setA('17'); setB('25'); setOp('sub'); });
  const x = num(a), y = num(b), r = arith(op, x, y); const o = op.startsWith('sub') ? '−' : '+'; const v = { a: x, b: y, o, e: r.exact, n: op, d: '$t0', old, r: r.value ?? '' }; const imm = op.startsWith('addi'); const out = r.value ?? old;
  return <Sim id="c6.arith" now={{ k: !r.overflow ? 'c6.arith.ok' : r.value === null ? 'c6.arith.exc' : 'c6.arith.wrap', v }} presets={[{ label: '0x7fffffff + 1', run: () => { setA('0x7fffffff'); setB('1'); setOp('add'); } }, { label: 'addu: 0x7fffffff + 1', run: () => { setA('0x7fffffff'); setB('1'); setOp('addu'); } }, { label: '17 − 25', run: () => { setA('17'); setB('25'); setOp('sub'); } }]} legend={['data', 'control']}
    table={<Table caption={t('c6.arith.tab')} head={['', t('c6.arith.exct')]} rows={ops.map((k) => [k, k.endsWith('u') ? '—' : '✓'])} cur={ops.indexOf(op)} onPick={(i) => { setOp(ops[i]); if (ops[i].startsWith('addi') && Math.abs(num(b)) > 32767) setB('1'); }} />}>
    <Seg label={t('c6.op')} value={op} onChange={(k) => { setOp(k); if (k.startsWith('addi') && Math.abs(y) > 32767) setB('1'); }} options={ops.map((k) => ({ v: k, l: k }))} />
    <Frame w={336} h={210} label={t('c6.arith.title')} max={560}><Box x={8} y={26} w={116} h={48} title={h32(x)} sub={String(x)} /><Text x={66} y={18}>$t1</Text><Box x={8} y={128} w={116} h={48} title={h32(y)} sub={String(y)} /><Text x={66} y={120}>{imm ? 'immediate' : '$t2'}</Text><Wire v p={[[124, 50], [160, 50], [160, 78]]} arrow /><Wire v p={[[124, 152], [160, 152], [160, 124]]} arrow /><g className="box k-control on"><circle cx={160} cy={101} r={22} fill="var(--panel)" stroke="var(--control)" strokeWidth={3} /></g><Text x={160} y={107} c="big">{o}</Text>
      <Wire v={r.value !== null} p={[[182, 101], [212, 101]]} arrow /><Box x={212} y={77} w={116} h={48} title={h32(out)} sub={String(out)} on={r.value !== null} /><Text x={270} y={69}>$t0</Text>{r.overflow && <text className="bad" x={330} y={146} textAnchor="end">{r.value === null ? 'overflow exception' : 'overflow ignored'}</text>}{r.value === null && <path d="M190 91l14 20m0 -20l-14 20" stroke="var(--bad)" strokeWidth={3} />}<Text x={168} y={202} c="sm">{`${op} $t0, $t1, ${imm ? y : '$t2'}`}</Text></Frame>
    <Row><Field label={t('c6.first')} value={a} check={isNum} onCommit={setA} width={150} /><Field label={t(imm ? 'c6.imm' : 'c6.second')} value={b} check={(s) => isNum(s) && (!imm || Math.abs(num(s)) < 32768)} onCommit={setB} width={150} /></Row>
  </Sim>;
}
function Logic({ demo }: D) {
  const { t } = useI18n(); const ops = ['and', 'or', 'xor', 'nor', 'andi', 'ori', 'xori', 'lui']; const [op, setOp] = useState('and'); const [a, setA] = useState('0xabcd1234'); const [b, setB] = useState('0xffff0000'); const [k, setK] = useState(16); useDemo(demo, () => { setA('0xabcd1234'); setB('0x00ff'); setOp('andi'); setK(5); });
  const imm = op.endsWith('i'); const x = num(a) >>> 0, y = num(b) >>> 0, yy = imm ? y & 0xffff : y, r = logic(op, x, yy); const base = op.replace(/i$/, ''); const fn = (p: number, q: number) => logic(base, p, q) & 1;
  const pick = (o: string) => { setOp(o); if (o.endsWith('i') && y > 0xffff) setB('0xfff'); };
  return <Sim id="c6.logic" now={op === 'lui' ? { k: 'c6.logic.lui', v: { b: '0x' + yy.toString(16).padStart(4, '0'), r: h32(r) } } : [{ k: 'c6.logic.now', v: { n: op, a: h32(x), b: h32(yy), r: h32(r) } }, { k: 'c6.logic.bit', v: { i: k, a: bit(x, k), b: bit(yy, k), n: base, r: bit(r, k) } }]} notes={op === 'lui' ? ['n.lui'] : undefined}
    presets={[{ label: '0xabcd1234, 0xffff0000', run: () => { setA('0xabcd1234'); setB('0xffff0000'); setOp('and'); } }, { label: 'andi … 0xfff', run: () => { setA('0xb6a43d9a'); setB('0xfff'); setOp('andi'); setK(12); } }, { label: 'lui $t0, 0x1234', run: () => { setB('0x1234'); setOp('lui'); } }]}
    table={op !== 'lui' && <Table caption={t('c6.logic.tab')} head={['a', 'b', base]} split={2} rows={[[0, 0], [0, 1], [1, 0], [1, 1]].map(([p, q]) => [p, q, fn(p, q)])} cur={bit(x, k) * 2 + bit(yy, k)} onPick={(i) => { const j = Array.from({ length: 32 }, (_, n) => n).find((n) => bit(x, n) * 2 + bit(yy, n) === i); if (j !== undefined) setK(j); }} />}>
    <Seg label={t('c6.op')} value={op} onChange={pick} options={ops.map((o) => ({ v: o, l: o }))} />
    <div className="tight">{op !== 'lui' && <BitRow label="$t1" value={x} n={32} mark={(i) => (i === k ? 'm' : undefined)} />}<BitRow label={imm ? 'imm' : '$t2'} value={yy} n={32} kind={imm ? 'address' : 'data'} mark={(i) => (i === k && op !== 'lui' ? 'm' : undefined)} /><hr /><BitRow label="$t0" value={r} n={32} mark={(i) => (i === k && op !== 'lui' ? 'm' : undefined)} /></div>
    <Row>{op !== 'lui' && <Field label="$t1" value={a} check={isNum} onCommit={setA} width={150} />}<Field label={imm ? t('c6.imm') : '$t2'} value={b} check={(s) => isNum(s) && (!imm || (num(s) >>> 0) <= 0xffff)} onCommit={setB} width={150} />{op !== 'lui' && <label className="field"><span>{t('c6.logic.pick')} {k}</span><input type="range" min={0} max={31} value={31 - k} onChange={(e) => setK(31 - +e.target.value)} /></label>}</Row>
  </Sim>;
}
const MUL: Record<number, [string, (r: number[]) => number][]> = {
  36: [['sll $t1, $t0, 2', (r) => shift('sll', r[0], 2) | 0], ['sll $t2, $t0, 5', (r) => shift('sll', r[0], 5) | 0], ['addu $t3, $t1, $t2', (r) => arith('addu', r[1], r[2]).value!]],
  26: [['sll $t1, $t0, 1', (r) => shift('sll', r[0], 1) | 0], ['sll $t2, $t0, 3', (r) => shift('sll', r[0], 3) | 0], ['sll $t3, $t0, 4', (r) => shift('sll', r[0], 4) | 0], ['addu $t4, $t1, $t2', (r) => arith('addu', r[1], r[2]).value!], ['addu $t5, $t4, $t3', (r) => arith('addu', r[4], r[3]).value!]],
  31: [['sll $t1, $t0, 5', (r) => shift('sll', r[0], 5) | 0], ['subu $t2, $t1, $t0', (r) => arith('subu', r[1], r[0]).value!]],
};
function Shifts({ demo }: D) {
  const { t } = useI18n(); const [op, setOp] = useState('sll'); const [a, setA] = useState('0xabcd1234'); const [n, setN] = useState(8); const [k, setK] = useState(36); const [q, setQ] = useState('5'); useDemo(demo, () => { setA('3'); setOp('sll'); setN(4); });
  const x = num(a) >>> 0, r = shift(op, x, n); const left = op === 'sll'; const lost = left ? bin(x, 32).slice(0, n) : n ? bin(x, 32).slice(-n) : ''; const regs = [num(q)]; const steps = MUL[k].map(([s, f]) => { const v = f(regs); regs.push(v); return [s, v]; });
  return <Sim id="c6.shift" now={{ k: 'c6.shift.now', v: { n: op, k: n, a: h32(x), r: h32(r), f: t(op === 'sra' ? 'c6.shift.s' : 'c6.shift.z') } }} notes={['n.ssl']}
    presets={[{ label: 'sll $t1,$t2,8', run: () => { setA('0xabcd1234'); setOp('sll'); setN(8); } }, { label: 'srl $t3,$t2,4', run: () => { setA('0xabcd1234'); setOp('srl'); setN(4); } }, { label: 'srl $t0,$s1,8', run: () => { setA('0x12345674'); setOp('srl'); setN(8); } }, { label: 'sra −16 by 2', run: () => { setA('-16'); setOp('sra'); setN(2); } }]}
    table={<div className="panel"><h3><Txt k="c6.shift.mul" terms={false} /></h3><Row><Seg label="×" value={k} onChange={setK} options={[36, 26, 31].map((v) => ({ v, l: '× ' + v }))} /><Field label="$t0" value={q} check={isNum} onCommit={setQ} width={90} /></Row><Table caption={`$t0 × ${k} = $t0 × ${k === 36 ? '(4 + 32)' : k === 26 ? '(2 + 8 + 16)' : '(32 − 1)'}`} head={[t('c6.shift.instr'), t('sim.value')]} rows={steps} cur={steps.length - 1} /></div>}>
    <Seg label={t('c6.op')} value={op} onChange={setOp} options={['sll', 'srl', 'sra'].map((o) => ({ v: o, l: o }))} />
    <div className="tight"><BitRow label="in" value={x} n={32} mark={(i) => ((left ? i >= 32 - n : i < n) ? 'lost' : undefined)} /><hr /><BitRow label="out" value={r} n={32} mark={(i) => ((left ? i < n : i >= 32 - n) ? 'm' : undefined)} /></div>
    <p className="mono"><Txt k="c6.shift.lost" v={{ b: lost || '—' }} terms={false} /></p>
    <Row><Field label={t('c6.shift.val')} value={a} check={isNum} onCommit={setA} width={150} /><label className="field"><span>{t('c6.shift.amt')}: {n}</span><input type="range" min={0} max={31} value={n} onChange={(e) => setN(+e.target.value)} /></label></Row>
  </Sim>;
}
const B0 = 0x10010000;
function LoadStore({ demo }: D) {
  const { t } = useI18n(); const start = { A: [10, 20, 30, 40, 50, 60, 70, 80], t0: 99, i: 2, did: '' as '' | 'lw' | 'sw' }; const [s, set] = useState(start); const o = s.i * 4, a = B0 + o; const v = { b: h32(B0), o, a: h32(a), i: s.i, v: s.t0 };
  const lw = (i = s.i) => set((p) => ({ ...p, i, t0: p.A[i], did: 'lw' })); useDemo(demo, () => { set(start); lw(5); }); const sw = () => set((p) => ({ ...p, A: p.A.map((x, j) => (j === p.i ? p.t0 : x)), did: 'sw' }));
  return <Sim id="c6.mem" phase={s.did ? 'now' : 'before'} legend={['data', 'address']} now={{ k: s.did === 'lw' ? 'c6.mem.lw' : s.did === 'sw' ? 'c6.mem.sw' : 'c6.mem.pick', v }} presets={[{ label: 'lw $t0, 8($s1)', run: () => { set(start); lw(2); } }, { label: 'sw $t0, 20($s1)', run: () => set({ ...start, i: 5, A: start.A.map((x, j) => (j === 5 ? 99 : x)), did: 'sw' }) }]}
    table={<Table caption={t('c6.mem.cap')} head={['', 'base + i × 4', t('mp.addr'), t('mp.word')]} rows={s.A.map((x, i) => [`A[${i}]`, `base + ${i * 4}`, h32(B0 + i * 4), x])} cur={s.i} onPick={(i) => set({ ...s, i, did: '' })} />}>
    <Frame w={336} h={322} label={t('c6.mem.title')} max={480}><Box x={8} y={26} w={106} h={40} title={h32(B0)} /><Text x={61} y={18}>$s1 (base)</Text><Box x={8} y={104} w={106} h={40} title={String(o)} k="address" on /><Text x={61} y={96}>offset</Text><g className="box"><circle cx={150} cy={86} r={15} fill="var(--panel)" stroke="var(--ink)" /></g><Text x={150} y={91} c="big">+</Text><Wire k="address" v p={[[114, 46], [150, 46], [150, 71]]} arrow /><Wire k="address" v p={[[114, 124], [150, 124], [150, 101]]} arrow />
      <Box x={8} y={230} w={106} h={40} title={String(s.t0)} on={s.did === 'lw'} /><Text x={61} y={222}>$t0</Text><Text x={280} y={14} c="sm">memory</Text>
      {s.A.map((x, i) => <g key={i} className="tapg" role="button" tabIndex={0} aria-pressed={i === s.i} aria-label={`A[${i}] = ${x}`} onClick={() => set({ ...s, i, did: '' })} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); set({ ...s, i, did: '' }); } }}><Box x={236} y={22 + i * 36} w={92} h={36} title={String(x)} on={i === s.i} /><Text x={230} y={45 + i * 36} a="end" c="sm">A[{i}]</Text></g>)}
      <Wire k="address" v p={[[165, 86], [186, 86], [186, 41 + s.i * 36], [197, 41 + s.i * 36]]} arrow /><Wire v={s.did === 'sw'} dim={!s.did} p={s.did === 'lw' ? [[236, 55 + s.i * 36], [174, 55 + s.i * 36], [174, 250], [114, 250]] : [[114, 250], [174, 250], [174, 55 + s.i * 36], [236, 55 + s.i * 36]]} arrow />{s.did === 'lw' && <Wire v p={[[236, 55 + s.i * 36], [174, 55 + s.i * 36], [174, 250], [114, 250]]} arrow />}<Text x={76} y={300} c="ttl">{`lw/sw $t0, ${o}($s1)`}</Text></Frame>
    <Row><button className="btn primary" onClick={() => lw()} data-testid="lw">lw $t0, {o}($s1)</button><button className="btn primary" onClick={sw} data-testid="sw">sw $t0, {o}($s1)</button><Field label="$t0" value={String(s.t0)} check={isNum} onCommit={(x) => set({ ...s, t0: num(x), did: '' })} width={100} /></Row>
  </Sim>;
}
export function Picker({ id, groups, children, demo, show }: { id: string; groups: { l: Key; items: [string, string][] }[]; children?: (p: string) => React.ReactNode; /** The program that shows the prediction of the lesson. */ show?: string } & D) {
  const { t } = useI18n(); const [p, setP] = useState(groups[0].items[0][0]); useDemo(demo, () => setP(show ?? p));
  return <article className="sim" data-sim={id}><SimHead id={id} />
    <div className="pick2">{groups.map((g) => <section key={g.l} className="try"><h3>{t(g.l)}</h3><div className="chips" dir="ltr">{g.items.map(([k, l]) => <button key={k} className="chip mono" data-testid="preset" aria-pressed={k === p} onClick={() => setP(k)}>{l}</button>)}</div></section>)}</div>
    <Lesson key={p} p={PROGRAMS[p]} />{children?.(p)}</article>;
}
const Ex = ({ demo }: D) => <Picker id="c6.ex" demo={demo} show="ex2" groups={[{ l: 'c6.slides', items: [['ex1', 'f = (g+h)-(i+j)'], ['ex2', 'g = h + A[8]'], ['ex3', 'A[12] = h + A[8]'], ['ex4', 'A[0] = h + A[2]'], ['muldiv', 'mult, div']] }, { l: 'c6.sheet', items: [['s3q2a', 'f = g + h + 32*i'], ['s3q2b', 'h = 16*(i-g)'], ['s3q3', 'Q3: $t4 = ?'], ['s3q5a', 'f = g + h - B[10]'], ['s3q5b', 'B[4] = g - A[16]'], ['s3q5c', 'A[10] = g - 18*B[6]']] }]} />;
const MAP: Record<string, (d: DemoRef) => React.ReactNode> = { isa: (d) => <Isa demo={d} />, registers: (d) => <Regs demo={d} />, encoder: (d) => <Encoder demo={d} />, arithmetic: (d) => <Arith demo={d} />, logic: (d) => <Logic demo={d} />, shifts: (d) => <Shifts demo={d} />, 'load-store': (d) => <LoadStore demo={d} />, examples: (d) => <Ex demo={d} /> };
export default function Ch6({ slug }: { slug: string }) { useEffect(() => { const id = setTimeout(() => void import('../../engine/mips/session'), 600); return () => clearTimeout(id); }, []); return MAP[slug] ? <FilmPage ch={6} slug={slug} films={LESSON6} sheet={SHEET3} sim={MAP[slug]} /> : null; }
