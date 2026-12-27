import { useRef, type ReactNode } from 'react';
import { LESSON5, SLOW } from '../../engine/lessons/ch5';
import { SHEET2 } from '../../engine/sheets/sheet2';
import { why } from '../../engine/slow';
import { SIMS } from '../../registry';
import { LessonPage } from '../lesson/Lesson';
import { Control } from './Control';
import { AddrFig, BusFig, CtlFig, IoFig, SizeFig, WordFig, WorkFig } from './Figs';
import { Machine } from './Machine';
import { Slow, SlowFig, SlowSay } from './Slow';
import { Trainer } from './Trainer';
import { Addressing, Fields, Format } from './Warmups';

type Demo = { current: (() => void) | null };
interface View { sim: (d: Demo) => ReactNode; fig: (i: number) => ReactNode; say?: (i: number) => ReactNode; /** The predicted case can be shown in the simulator. */ demo: boolean }
const MAP: Record<string, View> = {
  format: { sim: (d) => <Format demo={d} />, fig: (i) => <WordFig i={i} />, demo: true }, addressing: { sim: (d) => <Addressing demo={d} />, fig: (i) => <AddrFig i={i} />, demo: true }, 'field-sizes': { sim: (d) => <Fields demo={d} />, fig: (i) => <SizeFig i={i} />, demo: true },
  'bus-trainer': { sim: (d) => <Trainer demo={d} />, fig: (i) => <BusFig i={i} />, demo: true }, 'slow-motion': { sim: () => <Slow />, fig: (i) => <SlowFig i={i} />, say: (i) => <SlowSay i={i} />, demo: false },
  machine: { sim: (d) => <Machine demo={d} />, fig: (i) => <WorkFig i={i} />, demo: true }, io: { sim: (d) => <Machine io demo={d} />, fig: (i) => <IoFig i={i} />, demo: true }, 'control-logic': { sim: (d) => <Control demo={d} />, fig: (i) => <CtlFig i={i} />, demo: true },
};
export default function Ch5({ slug }: { slug: string }) {
  const demo = useRef<(() => void) | null>(null); const l = LESSON5[slug], v = MAP[slug]; if (!l || !v) return null; const id = SIMS[5].find(([s]) => s === slug)![1];
  return <LessonPage id={id} qid={`l5${slug}`} lesson={l} sheets={l.sheets.map((q) => SHEET2.find((z) => z.id === q)!)} fig={v.fig} say={v.say} stops={slug === 'slow-motion' ? SLOW.map(({ a, b, p }) => why(a, b, p)) : undefined} demo={v.demo ? () => demo.current?.() : undefined}>{v.sim(demo)}</LessonPage>;
}
