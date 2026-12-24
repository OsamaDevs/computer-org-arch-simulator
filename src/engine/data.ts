import type { Bit } from './bits';
import { bin, bit, mask } from './bits';
export type Base = 2 | 8 | 10 | 16;
const DIG = '0123456789ABCDEF';
export const validIn = (s: string, r: Base) => { const [a, f, ...x] = s.trim().toUpperCase().split('.'); return !x.length && !!a && (f === undefined || f.length > 0) && [...a + (f ?? '')].every((c) => DIG.indexOf(c) >= 0 && DIG.indexOf(c) < r) && toValue(s, r) < 2 ** 32 && (f ?? '').length <= 8; };
export interface Weight { d: string; v: number; p: number; part: number }
/** Positional weights: every digit times its power of r. */
export function weights(s: string, r: Base): Weight[] { const [a, f = ''] = s.trim().toUpperCase().split('.'); return [...a + f].map((d, i) => { const p = a.length - 1 - i, v = DIG.indexOf(d); return { d, v, p, part: v * r ** p }; }); }
export const toValue = (s: string, r: Base) => weights(s, r).reduce((x, w) => x + w.part, 0);
export interface Division { n: number; q: number; r: number; d: string }
/** Repeated division of a whole number; the answer is the remainders read upward. */
export function divisions(n: number, r: Base): Division[] { const o: Division[] = []; do { const q = Math.floor(n / r), m = n - q * r; o.push({ n, q, r: m, d: DIG[m] }); n = q; } while (n > 0); return o; }
export const fromValue = (n: number, r: Base) => divisions(n, r).map((d) => d.d).reverse().join('');
const width = (r: Base) => (r === 16 ? 4 : r === 8 ? 3 : 1);
/** Digit by digit expansion to binary groups of 4 (hex) or 3 (octal). */
export function toGroups(s: string, r: 8 | 16) { return [...s.trim().toUpperCase()].map((d) => (d === '.' ? { d, b: '.' } : { d, b: bin(DIG.indexOf(d), width(r)) })); }
/** Binary cut into groups of 4 or 3 starting at the point, with zeros added at the ends. */
export function fromGroups(s: string, r: 8 | 16) { const k = width(r); const [a, f = ''] = s.trim().split('.'); const cut = (x: string) => (x.match(new RegExp(`.{${k}}`, 'g')) ?? []).map((b) => ({ d: DIG[parseInt(b, 2)], b })); const g = [...cut(a.padStart(Math.ceil(a.length / k) * k, '0'))]; if (f) g.push({ d: '.', b: '.' }, ...cut(f.padEnd(Math.ceil(f.length / k) * k, '0'))); return g; }
const trim = (s: string) => { let [a, f = ''] = s.split('.'); a = a.replace(/^0+(?=.)/, ''); f = f.replace(/0+$/, ''); return f ? `${a}.${f}` : a; };
/** null when a fraction would have to be converted out of decimal, which the course does not cover. */
export function convert(s: string, from: Base, to: Base): string | null {
  if (from === to) return trim(s.trim().toUpperCase());
  if (to === 10) return String(toValue(s, from));
  if (from === 10) return s.includes('.') && toValue(s, 10) % 1 ? null : fromValue(toValue(s, 10), to);
  const b = from === 2 ? s.trim() : toGroups(s, from).map((g) => g.b).join('');
  return trim(to === 2 ? b : fromGroups(trim(b), to).map((g) => g.d).join(''));
}
const CTRL = 'NUL SOH STX ETX EOT ENQ ACK BEL BS HT LF VT FF CR SO SI DLE DC1 DC2 DC3 DC4 NAK SYN ETB CAN EM SUB ESC FS GS RS US'.split(' ');
export const ascii = (n: number) => (n < 32 ? CTRL[n] : n === 32 ? 'SP' : n === 127 ? 'DEL' : String.fromCharCode(n));
export const bcd = (n: number) => { const h = n >> 4, l = n & 15; return h > 9 || l > 9 ? null : `${h}${l}`; };
export const ones = (x: number, n: number) => ~x & mask(n);
export const twos = (x: number, n: number) => (~x + 1) & mask(n);
/** Column addition: carry[i] enters column i, carry[n] is the end carry. */
export function columns(x: number, y: number, n: number, cin: Bit = 0) { const carry: Bit[] = [cin], sum: Bit[] = []; for (let i = 0; i < n; i++) { const t = bit(x, i) + bit(y, i) + carry[i]; sum.push((t & 1) as Bit); carry.push((t >> 1) as Bit); } return { carry, sum, value: sum.reduce<number>((a, b, i) => a + b * 2 ** i, 0), end: carry[n] }; }
/** Unsigned X − Y by adding the 2's complement of Y. */
export function subtract(x: number, y: number, n: number) { const c = twos(y, n), r = columns(x, c, n); const neg = r.end === 0; const discard = y === 0; return { comp: c, ...r, neg: neg && !discard, magnitude: neg && !discard ? twos(r.value, n) : r.value }; }
export const enc1 = (v: number, n: number) => (v < 0 ? ones(-v, n) : v);
export const enc2 = (v: number, n: number) => v & mask(n);
export const dec1 = (x: number, n: number) => (bit(x, n - 1) ? -ones(x, n) : x);
export const dec2 = (x: number, n: number) => (bit(x, n - 1) ? x - 2 ** n : x);
