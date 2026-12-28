import { describe, expect, it } from 'vitest';
import { KANJI_QUESTION_MAP, KANJI_QUESTIONS } from '../data/kanjiQuestions';
import { STAGES } from '../data/stages';
import type { KanjiLayout, QuestionType } from '../types/game';

describe('kanjiQuestions data integrity', () => {
  it('contains at least 60 questions with unique ids', () => {
    expect(KANJI_QUESTIONS.length).toBeGreaterThanOrEqual(60);
    const ids = new Set(KANJI_QUESTIONS.map((q) => q.id));
    expect(ids.size).toBe(KANJI_QUESTIONS.length);
  });

  it('covers all 6 layout types and all 3 question types', () => {
    const layouts = new Set<KanjiLayout>(KANJI_QUESTIONS.map((q) => q.layout));
    expect(layouts).toEqual(new Set(['lr', 'tb', 'lcr', 'tare', 'nyo', 'kamae']));

    const types = new Set<QuestionType>(KANJI_QUESTIONS.map((q) => q.type));
    expect(types).toEqual(new Set(['context', 'idiom', 'radical']));
  });

  it('has valid slot counts and non-overlapping unique dummies for every question', () => {
    for (const q of KANJI_QUESTIONS) {
      const expectedSlots = q.layout === 'lcr' ? 3 : 2;
      expect(q.slots.length, `${q.id} (${q.kanji}) slot count`).toBe(expectedSlots);
      expect(q.dummies.length, `${q.id} (${q.kanji}) dummy count`).toBeGreaterThanOrEqual(2);

      const dummySet = new Set(q.dummies);
      expect(dummySet.size, `${q.id} (${q.kanji}) unique dummies`).toBe(q.dummies.length);

      for (const s of q.slots) {
        expect(dummySet.has(s), `${q.id} (${q.kanji}) dummy overlaps slot "${s}"`).toBe(false);
      }

      expect(q.radical.name.length).toBeGreaterThan(0);
      expect(q.radical.group.length).toBeGreaterThan(0);
      expect(q.radical.meaning.length).toBeGreaterThan(0);
      expect(q.etymology.length).toBeGreaterThan(0);
    }
  });

  it('has all 6 stages referencing valid question ids', () => {
    expect(STAGES.length).toBe(6);
    for (const stage of STAGES) {
      expect(stage.enemies.length).toBeGreaterThanOrEqual(3);
      for (const enemy of stage.enemies) {
        expect(KANJI_QUESTION_MAP[enemy.questionId]).toBeDefined();
      }
      expect(stage.boss.questionIds.length).toBeGreaterThanOrEqual(2);
      for (const qid of stage.boss.questionIds) {
        expect(KANJI_QUESTION_MAP[qid]).toBeDefined();
      }
    }
  });
});
