import { useRef, type ReactNode } from 'react';
import type { Film } from '../../engine/lessons/scene';
import type { Question } from '../../engine/sheets/types';
import { useI18n } from '../../i18n';
import { SIMS } from '../../registry';
import type { DemoRef } from '../../ui/kit';
import { LessonPage } from './Lesson';
import { SceneFig } from './Scene';

/** A lesson whose guided example is a list of scenes. */
export function FilmPage({ ch, slug, films, sheet, sim }: { ch: 1 | 2 | 3 | 4 | 6 | 7; slug: string; films: Record<string, Film>; sheet: Question[]; sim: (demo: DemoRef) => ReactNode }) {
  const { t } = useI18n(); const demo: DemoRef = useRef<(() => void) | null>(null); const l = films[slug]; const id = (SIMS[ch] as readonly (readonly [string, string])[]).find(([s]) => s === slug)![1];
  return <LessonPage id={id} qid={`l${ch}${slug}`} lesson={l} sheets={l.sheets.map((q) => sheet.find((z) => z.id === q)!)} fig={(i) => <SceneFig s={l.film[i]} label={t('ls.scene', { n: i + 1 })} />} demo={() => demo.current?.()}>{sim(demo)}</LessonPage>;
}
