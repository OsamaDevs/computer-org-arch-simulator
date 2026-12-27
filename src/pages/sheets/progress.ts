import type { Question } from '../../engine/sheets/types';
import { load, save } from '../../store';
/** `shown`: the solution was opened before the student solved it. It becomes `done` after a similar question is solved. */
export type Status = 'new' | 'try' | 'shown' | 'done';
type Book = Record<string, Status>;
export const book = (): Book => { try { const b = JSON.parse(load('sheets') ?? '{}') as Book; return b && typeof b === 'object' ? b : {}; } catch { return {}; } };
export function mark(id: string, s: Status) { const b = book(); if (b[id] === 'done' || (b[id] === 'shown' && s === 'try')) return; b[id] = s; save('sheets', JSON.stringify(b)); }
export function statusOf(q: Question, b: Book): Status { const l = q.parts.map((p) => b[q.id + p.id] ?? 'new'); return l.every((s) => s === 'done') ? 'done' : l.every((s) => s === 'new') ? 'new' : l.every((s) => s === 'done' || s === 'shown') ? 'shown' : 'try'; }
export const doneOf = (l: Question[], b: Book) => l.filter((q) => statusOf(q, b) === 'done').length;
