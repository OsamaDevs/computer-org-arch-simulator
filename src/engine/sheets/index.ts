import { SHEET1 } from './sheet1';
import { SHEET2 } from './sheet2';
import { SHEET3 } from './sheet3';
import { SHEET4 } from './sheet4';
import type { Question } from './types';
export { judgeAnswer } from './judge';
export type SheetNo = 1 | 2 | 3 | 4;
export const SHEETS: Record<SheetNo, Question[]> = { 1: SHEET1, 2: SHEET2, 3: SHEET3, 4: SHEET4 };
export const QUESTIONS: Question[] = [...SHEET1, ...SHEET2, ...SHEET3, ...SHEET4];
