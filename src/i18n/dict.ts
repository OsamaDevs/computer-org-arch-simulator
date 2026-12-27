import { common } from './common';
import { ch1 } from './ch1';
import { ch2 } from './ch2';
import { ch3 } from './ch3';
import { ch4 } from './ch4';
import { ch5 } from './ch5';
import { ch6 } from './ch6';
import { mips } from './mips';
import { ch7 } from './ch7';
import { sheets } from './sheets';
import { lesson } from './lesson';
export { glossary } from './common';
export const dict = { ...common, ...ch1, ...ch2, ...ch3, ...ch4, ...ch5, ...ch6, ...ch7, ...mips, ...sheets, ...lesson };
/** Plain per-language dictionaries, used by the completeness test. */
export const en = Object.fromEntries(Object.entries(dict).map(([k, v]) => [k, v[0]]));
export const ar = Object.fromEntries(Object.entries(dict).map(([k, v]) => [k, v[1]]));
