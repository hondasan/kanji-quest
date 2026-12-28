import type { KanjiLayout, KanjiQuestion, QuestionType } from '../../types/game';

/**
 * 1問タプル定義（targetReading 内包型で読みズレを防止）
 * [id, kanji, grade, reading, targetReading, type, prompt, layout, slots, dummies, radicalName, radicalGroup, radicalMeaning, etymology, confusable?]
 */
export type QuestionTuple = [
  id: string,
  kanji: string,
  grade: 2 | 3 | 4 | 5 | 6,
  reading: string,
  targetReading: string,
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
      targetReading,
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
      targetReading,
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
