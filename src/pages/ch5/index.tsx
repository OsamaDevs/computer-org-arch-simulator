import { Control } from './Control';
import { Machine } from './Machine';
import { Trainer } from './Trainer';
import { Addressing, Fields, Format } from './Warmups';
const MAP: Record<string, () => React.ReactNode> = { machine: () => <Machine />, io: () => <Machine io />, format: () => <Format />, addressing: () => <Addressing />, 'field-sizes': () => <Fields />, 'bus-trainer': () => <Trainer />, 'control-logic': () => <Control /> };
export default function Ch5({ slug }: { slug: string }) { return MAP[slug]?.() ?? null; }
