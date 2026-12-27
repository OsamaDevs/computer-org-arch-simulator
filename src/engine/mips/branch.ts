/** Conditions of C and the MIPS branch that skips the body: it tests the opposite condition. */
export type Op = '==' | '!=' | '<' | '>=' | '>' | '<=';
/** Neighbours are opposites, in both lists. */
export const OPS: Op[] = ['==', '!=', '<', '>=', '>', '<='];
export const BRANCHES = ['beq', 'bne', 'blt', 'bge', 'bgt', 'ble'];
export const opp = (o: Op): Op => OPS[OPS.indexOf(o) ^ 1];
/** The branch that jumps over the body of if (a o b). */
export const opposite = (o: Op) => BRANCHES[OPS.indexOf(opp(o))];
export const holds = (o: Op, a: number, b: number) => ({ '==': a === b, '!=': a !== b, '<': a < b, '>=': a >= b, '>': a > b, '<=': a <= b })[o];
