import type { Working } from '../../engine/working';
import { bit, hex } from '../../engine/bits';
import { useI18n } from '../../i18n';
import { Frame } from '../../ui/kit';
/** The binary addition or AND of AC and DR, written column by column as on paper. `cols`: how many columns are finished, from the right. */
export function Work({ w, cols = 16, e = true, hx = true }: { w: Working; cols?: number; e?: boolean; hx?: boolean }) {
  const { t } = useI18n(); const add = w.op === 'ADD'; const X = (i: number) => 64 + (15 - i) * 13 + Math.floor((15 - i) / 4) * 6; const D = Array.from({ length: 16 }, (_, i) => i);
  const row = (v: number, y: number, name: string, c = '', upto = 16) => <><text x={6} y={y} className="ttl">{name}</text>{D.filter((i) => i < upto).map((i) => <text key={i} x={X(i)} y={y} textAnchor="middle" className={c}>{bit(v, i)}</text>)}{(c === '' || (hx && upto === 16)) && <text x={330} y={y} textAnchor="end" className="ttl">{hex(v, 4)}</text>}</>;
  return <Frame w={336} h={118} label={t('ls.work')} max={560}>
    {add && <><text x={6} y={18} className="sm">{t('ls.carry')}</text>{D.filter((i) => i > 0 && i <= cols && w.carry[i]).map((i) => <text key={i} x={X(i)} y={18} textAnchor="middle" className="sm car">1</text>)}</>}
    {row(w.a, 42, 'AC')}{row(w.b, 64, (add ? '+ ' : '∧ ') + 'DR')}<path className="arc" d="M6 74H330" style={{ stroke: 'var(--ink)', strokeWidth: 1.5 }} />
    {row(w.sum, 96, 'AC', 'big', cols)}{cols > 0 && cols < 16 && <rect x={X(cols - 1) - 8} y={5} width={16} height={98} rx={3} className="colhi" />}
    {add && cols === 16 && e && <g className="ecar"><rect x={26} y={79} width={26} height={36} rx={4} className="ebox" /><text x={39} y={94} textAnchor="middle" className="big car">{w.e}</text><text x={39} y={111} textAnchor="middle" className="ttl">E</text></g>}
  </Frame>;
}
