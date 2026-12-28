import type { KanjiLayout, KanjiQuestion, QuestionType } from '../../types/game';
import { TARGET_READINGS } from './targetReadings';

export type QuestionTuple = [
  id: string,
  kanji: string,
  grade: 2 | 3 | 4 | 5 | 6,
  reading: string,
  type: QuestionType,
  prompt: string,
  layout: KanjiLayout,
  slots: string[],
  dummies: string[],
  radicalName: string,
  radicalGroup: string,
  radicalMeaning: string,
  etymology: string,
  confusable?: string,
];

export function toQuestions(rows: QuestionTuple[]): KanjiQuestion[] {
  return rows.map(
    ([
      id,
      kanji,
      grade,
      reading,
      type,
      prompt,
      layout,
      slots,
      dummies,
      name,
      group,
      meaning,
      etymology,
      confusable,
    ]) => ({
      id,
      kanji,
      grade,
      kanken: 5,
      reading,
      targetReading: TARGET_READINGS[id] ?? reading,
      type,
      prompt,
      layout,
      slots,
      dummies,
      radical: { name, group, meaning },
      etymology,
      ...(confusable ? { confusable } : {}),
    }),
  );
}
