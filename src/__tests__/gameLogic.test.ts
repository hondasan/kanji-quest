import { describe, expect, it } from 'vitest';
import { KANJI_QUESTIONS } from '../data/kanjiQuestions';
import { STAGES } from '../data/stages';
import { evaluateNewBadges } from '../data/badges';
import {
  buildEndlessStep,
  buildStageQueue,
  buildTrayParts,
  calculateGuardedDamage,
  calculateP2PDamage,
  calculateSoloDamage,
  calculateStageStars,
  createSeededRng,
  generateP2PQuestionIds,
  getComboMultiplier,
  getExpectedSlotCount,
  getKanjiRarity,
  isSpeedCritical,
  resolveSimultaneousSolve,
} from '../utils/gameLogic';
import { createDefaultSaveData } from '../utils/storage';

describe('gameLogic', () => {
  it('calculates combo multiplier capped at 2.5', () => {
    expect(getComboMultiplier(0)).toBe(1.0);
    expect(getComboMultiplier(5)).toBe(1.5);
    expect(getComboMultiplier(15)).toBe(2.5);
    expect(getComboMultiplier(30)).toBe(2.5);
  });

  it('evaluates speed critical correctly', () => {
    expect(isSpeedCritical(0.3, false)).toBe(true);
    expect(isSpeedCritical(0.49, false)).toBe(true);
    expect(isSpeedCritical(0.5, false)).toBe(false);
    expect(isSpeedCritical(0.2, true)).toBe(false);
  });

  it('calculates solo and P2P damages including guard reduction', () => {
    expect(calculateSoloDamage(60, 0, false)).toBe(60);
    expect(calculateSoloDamage(60, 0, true)).toBe(90);
    expect(calculateSoloDamage(60, 5, true)).toBe(135);
    expect(calculateP2PDamage(0)).toBe(15);
    expect(calculateP2PDamage(10)).toBe(30);
    expect(calculateGuardedDamage(15)).toBe(8);
    expect(calculateGuardedDamage(30)).toBe(15);
  });

  it('resolves simultaneous P2P solve deterministically', () => {
    expect(resolveSimultaneousSolve(1200, 1500)).toEqual({
      attacker: 'host',
      defender: 'guest',
    });
    expect(resolveSimultaneousSolve(1800, 1400)).toEqual({
      attacker: 'guest',
      defender: 'host',
    });
    expect(resolveSimultaneousSolve(1500, 1500)).toEqual({
      attacker: 'host',
      defender: 'guest',
    });
  });

  it('produces deterministic sequences from same seed', () => {
    const a = generateP2PQuestionIds(12345, 10);
    const b = generateP2PQuestionIds(12345, 10);
    const c = generateP2PQuestionIds(99999, 10);
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
  });

  it('builds tray parts containing all slots plus requested unique dummies', () => {
    const q = KANJI_QUESTIONS[0];
    const tray = buildTrayParts(q, 3, createSeededRng(42));
    expect(tray.length).toBe(q.slots.length + 3);
    const correctTexts = tray.filter((p) => !p.isDummy).map((p) => p.text).sort();
    expect(correctTexts).toEqual([...q.slots].sort());
    const ids = new Set(tray.map((p) => p.id));
    expect(ids.size).toBe(tray.length);
  });

  it('builds tray parts for single layout with 4 choices (1 correct + >=3 dummies)', () => {
    const q = KANJI_QUESTIONS.find((item) => item.layout === 'single')!;
    const tray = buildTrayParts(q, 2, createSeededRng(7));
    expect(tray.length).toBe(4);
    expect(tray.filter((p) => !p.isDummy).map((p) => p.text)).toEqual([q.kanji]);
    expect(tray.filter((p) => p.isDummy).length).toBe(3);
    const texts = new Set(tray.map((p) => p.text));
    expect(texts.size).toBe(4);
  });

  it('injects revenge weak kanji when roll succeeds', () => {
    const save = createDefaultSaveData();
    save.kanjiProgress['g5_192'] = {
      solvedCount: 0,
      noMissCount: 0,
      weakScore: 5,
      lastSeenAt: Date.now(),
    };
    const queue = buildStageQueue(STAGES[0], save, () => 0);
    expect(queue.some((step) => step.isRevenge && step.questionIds.includes('g5_192'))).toBe(
      true,
    );
  });

  it('returns exact expected slot counts for all 11 layouts', () => {
    expect(getExpectedSlotCount('single')).toBe(1);
    expect(getExpectedSlotCount('lr')).toBe(2);
    expect(getExpectedSlotCount('tb')).toBe(2);
    expect(getExpectedSlotCount('tare')).toBe(2);
    expect(getExpectedSlotCount('nyo')).toBe(2);
    expect(getExpectedSlotCount('kamae')).toBe(2);
    expect(getExpectedSlotCount('lcr')).toBe(3);
    expect(getExpectedSlotCount('tare_tb')).toBe(3);
    expect(getExpectedSlotCount('l_tb')).toBe(3);
    expect(getExpectedSlotCount('lr_b')).toBe(3);
    expect(getExpectedSlotCount('t_lr')).toBe(3);
  });

  it('generates endless steps with boss every 5th question', () => {
    const save = createDefaultSaveData();
    const used = new Set<string>();
    const s1 = buildEndlessStep(1, used, save, createSeededRng(10));
    const s5 = buildEndlessStep(5, used, save, createSeededRng(20));
    expect(s1.isBoss).toBe(false);
    expect(s5.isBoss).toBe(true);
    expect(s5.attackIntervalMs).toBeLessThan(s1.attackIntervalMs);
  });

  it('computes kanji rarity progression accurately', () => {
    expect(getKanjiRarity(undefined)).toBe('none');
    expect(getKanjiRarity({ solvedCount: 1, noMissCount: 0, weakScore: 0, lastSeenAt: 0 })).toBe('bronze');
    expect(getKanjiRarity({ solvedCount: 3, noMissCount: 0, weakScore: 0, lastSeenAt: 0 })).toBe('silver');
    expect(getKanjiRarity({ solvedCount: 5, noMissCount: 0, weakScore: 0, lastSeenAt: 0 })).toBe('gold');
    expect(getKanjiRarity({ solvedCount: 10, noMissCount: 0, weakScore: 0, lastSeenAt: 0 })).toBe('gold');
    expect(getKanjiRarity({ solvedCount: 10, noMissCount: 1, weakScore: 0, lastSeenAt: 0 })).toBe('rainbow');
  });

  it('calculates stage stars and evaluates badges', () => {
    expect(calculateStageStars(90, 100, 0)).toBe(3);
    expect(calculateStageStars(50, 100, 2)).toBe(2);
    expect(calculateStageStars(20, 100, 5)).toBe(1);

    const save = createDefaultSaveData();
    save.stages['stage-1'] = { cleared: true, stars: 3, bestScore: 1000 };
    save.maxComboEver = 6;
    save.p2pStats.wins = 1;
    const badges = evaluateNewBadges(save);
    expect(badges).toContain('first-clear');
    expect(badges).toContain('combo-5');
    expect(badges).toContain('p2p-first-win');
  });
});
