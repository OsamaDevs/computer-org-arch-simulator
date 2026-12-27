/** A lesson as data: Problem, Watch, Try, Predict, Check yourself. The pictures and the simulator belong to the page. */
import type { Lbl, PartDef, Tx } from '../sheets/types';
/** A question with one tap. Every choice says why it is right or which idea led to it. */
export interface Guess { q: Tx[]; code?: string; opts: { l: Lbl; say: Tx }[]; want: number }
export interface Lesson {
  /** Short stories, two or three sentences. */ problem: Tx[];
  /** What each stop of the guided example says, and why. */ stops: Tx[][];
  /** Said after the last stop. */ after?: Tx[];
  guess: Guess;
  /** From easy to sheet level. */ parts: PartDef[];
  /** Where this part returns later in the course, with links such as ch4/rtl. */ again?: { t: Tx; to: string[] };
  /** Questions of the sheets that need this lesson, such as s2q7. */ sheets: string[];
}
