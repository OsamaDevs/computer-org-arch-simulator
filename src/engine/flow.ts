/** Fig. 5-15 as a graph: which lines of the flowchart the current pulse has really travelled. */
import type { Pulse } from './basic';
export type Edge = 'R=0' | 'R=1' | 'T0-T1' | 'T1-T2' | 'RT0-RT1' | 'RT1-RT2' | 'T2-D7' | 'D7=1' | 'D7=0' | 'I=1 io' | 'I=0 reg' | 'I=1 ind' | 'I=0 dir' | 'ind-mem' | 'dir-mem' | 'io-R' | 'reg-R' | 'mem-R' | 'int-R';
const FETCH: Edge[] = ['R=0', 'T0-T1', 'T1-T2']; const INT: Edge[] = ['R=1', 'RT0-RT1', 'RT1-RT2'];
/** `i` is the mode bit I of the instruction in IR. Only one branch leaves each diamond. */
export function flowPath(p: Pick<Pulse, 'box' | 'end'> | null, i: 0 | 1): Edge[] {
  if (!p) return [];
  const toD7: Edge[] = [...FETCH, 'T2-D7'];
  switch (p.box) {
    case 'fetch0': case 'fetch1': case 'decode': return FETCH.slice(0, { fetch0: 1, fetch1: 2, decode: 3 }[p.box]);
    case 'int0': case 'int1': case 'int2': return [...INT.slice(0, +p.box[3] + 1), ...(p.end ? ['int-R' as const] : [])];
    case 'io': return [...toD7, 'D7=1', 'I=1 io', ...(p.end ? ['io-R' as const] : [])];
    case 'reg': return [...toD7, 'D7=1', 'I=0 reg', ...(p.end ? ['reg-R' as const] : [])];
    case 'ind': return [...toD7, 'D7=0', 'I=1 ind'];
    case 'dir': return [...toD7, 'D7=0', 'I=0 dir'];
    case 'mem': return [...toD7, 'D7=0', ...(i ? (['I=1 ind', 'ind-mem'] as const) : (['I=0 dir', 'dir-mem'] as const)), ...(p.end ? ['mem-R' as const] : [])];
  }
}
/** Every line of the drawing, 340 units wide. No branch shares a line with the input of its own diamond. */
export const LINES: Record<Edge, string> = {
  'R=0': 'M148 30H84V54', 'R=1': 'M192 30H258V54', 'T0-T1': 'M84 83V102', 'T1-T2': 'M84 146V168', 'RT0-RT1': 'M258 98V118', 'RT1-RT2': 'M258 162V182',
  'T2-D7': 'M84 227V240H170V252', 'D7=1': 'M148 268H86V294', 'D7=0': 'M192 268H256V294',
  'I=1 io': 'M64 310H42V344', 'I=0 reg': 'M108 310H128V344', 'I=1 ind': 'M234 310H212V344', 'I=0 dir': 'M278 310H298V344', 'ind-mem': 'M212 373V410', 'dir-mem': 'M298 373V410',
  'io-R': 'M42 403V486H4V6H170V14', 'reg-R': 'M128 403V486H4V6H170V14', 'mem-R': 'M256 454V486H4V6H170V14', 'int-R': 'M332 204H336V6H170V14',
};
