import { describe, expect, it } from 'vitest';
import { KANJI_QUESTION_MAP, KANJI_QUESTIONS } from '../data/kanjiQuestions';
import { STAGES } from '../data/stages';
import type { KanjiLayout, QuestionType } from '../types/game';
import { getExpectedSlotCount } from '../utils/gameLogic';

describe('kanjiQuestions v2 (300問) data integrity', () => {
  it('contains exactly 300 questions with unique ids and unique kanji', () => {
    expect(KANJI_QUESTIONS.length).toBe(300);

    const idSeen = new Map<string, string>();
    const dupIds: string[] = [];
    const kanjiSeen = new Map<string, string>();
    const dupKanji: string[] = [];

    for (const q of KANJI_QUESTIONS) {
      if (idSeen.has(q.id)) dupIds.push(`${q.id}(${q.kanji} vs ${idSeen.get(q.id)})`);
      idSeen.set(q.id, q.kanji);

      if (kanjiSeen.has(q.kanji)) dupKanji.push(`${q.kanji}(${q.id} vs ${kanjiSeen.get(q.kanji)})`);
      kanjiSeen.set(q.kanji, q.id);
    }

    expect(dupIds, `Duplicate IDs: ${dupIds.join(', ')}`).toEqual([]);
    expect(dupKanji, `Duplicate Kanji: ${dupKanji.join(', ')}`).toEqual([]);
  });

  it('covers all 10 layout types and all 3 question types', () => {
    const layouts = new Set<KanjiLayout>(KANJI_QUESTIONS.map((q) => q.layout));
    expect(layouts).toEqual(
      new Set([
        'lr',
        'tb',
        'lcr',
        'tare',
        'nyo',
        'kamae',
        'tare_tb',
        'l_tb',
        'lr_b',
        't_lr',
      ]),
    );

    const types = new Set<QuestionType>(KANJI_QUESTIONS.map((q) => q.type));
    expect(types).toEqual(new Set(['context', 'idiom', 'radical']));
  });

  it('has valid slot counts, non-overlapping dummies, prompt blank, and no invented parts', () => {
    const forbidden = new Set(['制左', '杂', '※']);

    for (const q of KANJI_QUESTIONS) {
      const expectedSlots = getExpectedSlotCount(q.layout);
      expect(q.slots.length, `${q.id} (${q.kanji}) slot count`).toBe(expectedSlots);
      expect(q.dummies.length, `${q.id} (${q.kanji}) dummy count`).toBeGreaterThanOrEqual(2);
      expect(q.prompt.includes('［ ］'), `${q.id} (${q.kanji}) prompt missing blank`).toBe(true);
      expect(q.etymology.includes('※'), `${q.id} (${q.kanji}) has draft memo in etymology`).toBe(false);
      if (q.confusable) {
        expect(q.confusable.includes('※'), `${q.id} (${q.kanji}) has draft memo in confusable`).toBe(false);
      }

      const dummySet = new Set(q.dummies);
      expect(dummySet.size, `${q.id} (${q.kanji}) unique dummies`).toBe(q.dummies.length);

      for (const s of q.slots) {
        expect(forbidden.has(s), `${q.id} (${q.kanji}) uses forbidden part "${s}"`).toBe(false);
        expect(dummySet.has(s), `${q.id} (${q.kanji}) dummy overlaps slot "${s}"`).toBe(false);
      }

      expect(q.targetReading.length, `${q.id} (${q.kanji}) targetReading missing`).toBeGreaterThan(0);
      expect(q.radical.name.length).toBeGreaterThan(0);
      expect(q.radical.group.length).toBeGreaterThan(0);
      expect(q.radical.meaning.length).toBeGreaterThan(0);
      expect(q.etymology.length).toBeGreaterThan(0);
    }
  });

  it('decomposes 歴 accurately as tare_tb [厂, 林, 止]', () => {
    const reki = KANJI_QUESTIONS.find((q) => q.kanji === '歴');
    expect(reki).toBeDefined();
    expect(reki?.layout).toBe('tare_tb');
    expect(reki?.slots).toEqual(['厂', '林', '止']);
  });

  it('has all 12 stages referencing valid question pools covering all 300 questions', () => {
    expect(STAGES.length).toBe(12);
    const covered = new Set<string>();

    for (const stage of STAGES) {
      expect(stage.questionPool.length, `${stage.id} questionPool`).toBeGreaterThanOrEqual(4);
      expect(stage.bossPool.length, `${stage.id} bossPool`).toBeGreaterThanOrEqual(3);
      for (const id of stage.questionPool) {
        expect(KANJI_QUESTION_MAP[id], `${stage.id} invalid id ${id}`).toBeDefined();
        covered.add(id);
      }
      for (const id of stage.bossPool) {
        expect(KANJI_QUESTION_MAP[id], `${stage.id} invalid boss id ${id}`).toBeDefined();
        covered.add(id);
      }
    }

    expect(covered.size).toBe(300);
  });
});
