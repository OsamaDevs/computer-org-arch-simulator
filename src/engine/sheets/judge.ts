import { check } from './check';
import type { Answer, Report, Work } from './types';
/** The MIPS simulator is large, so it loads only when a program has to run. */
export const judgeAnswer = async (w: Work, a: Answer): Promise<Report> => (w.t === 'mips' ? (await import('./mipsCheck')).checkMips(w.spec, a.src ?? '') : check(w, a));
