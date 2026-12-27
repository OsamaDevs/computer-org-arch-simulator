/** The addition or AND in AC, column by column, as it is written on paper. */
import { bit, type Bit } from './bits';
export interface Working { op: 'ADD' | 'AND'; a: number; b: number; sum: number; /** carry[i] enters column i; carry[16] leaves for E. */ carry: Bit[]; e: Bit | null }
export function working(op: 'ADD' | 'AND', a: number, b: number): Working {
  const carry: Bit[] = [0]; if (op === 'AND') return { op, a, b, sum: a & b, carry: Array<Bit>(17).fill(0), e: null };
  for (let i = 0; i < 16; i++) carry.push((bit(a, i) + bit(b, i) + carry[i] > 1 ? 1 : 0) as Bit);
  return { op, a, b, sum: (a + b) & 0xffff, carry, e: carry[16] };
}
