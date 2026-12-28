import { beforeEach, describe, expect, it } from 'vitest';
import {
  applyBattleResults,
  createDefaultSaveData,
  getWeakKanjiCount,
  loadSaveData,
  STORAGE_KEY,
} from '../utils/storage';

function installMemoryLocalStorage() {
  const store = new Map<string, string>();
  const mockStorage: Storage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
  (globalThis as unknown as { window: { localStorage: Storage } }).window = {
    localStorage: mockStorage,
  };
  return mockStorage;
}

describe('storage', () => {
  beforeEach(() => {
    installMemoryLocalStorage().clear();
  });

  it('falls back safely on corrupted JSON', () => {
    window.localStorage.setItem(STORAGE_KEY, '{broken json');
    const loaded = loadSaveData();
    expect(loaded).toEqual(createDefaultSaveData());
  });

  it('updates endless best records and migrates missing fields safely', () => {
    // 旧バージョン形式（endlessBestCleared 等がないJSON）
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 1, playerName: 'たろう', kanjiProgress: {} }),
    );
    const migrated = loadSaveData();
    expect(migrated.endlessBestCleared).toBe(0);
    expect(migrated.endlessBestScore).toBe(0);

    const updated = applyBattleResults(migrated, [], 10, {
      endlessCleared: 12,
      endlessScore: 2400,
    });
    expect(updated.isNewBest).toBe(true);
    expect(updated.next.endlessBestCleared).toBe(12);
    expect(updated.next.endlessBestScore).toBe(2400);
    expect(updated.newlyUnlockedBadges).toContain('endless-10');
    expect(updated.newlyUnlockedBadges).toContain('combo-10');
  });

  it('increments weakScore on mistakes/hint/slow and decreases on revenge clear', () => {
    const initial = createDefaultSaveData();
    const first = applyBattleResults(
      initial,
      [
        {
          questionId: 'q01',
          kanji: '制',
          solved: true,
          elapsedMs: 7500,
          mistakes: 1,
          usedPenaltyHint: true,
        },
      ],
      1,
      { stageId: 'stage-1', stageCleared: true, stars: 2, score: 500 },
    );

    // mistakes(2) + hint(1) + slow(1) = 4
    expect(first.next.kanjiProgress['q01'].weakScore).toBe(4);
    expect(first.next.kanjiProgress['q01'].solvedCount).toBe(1);
    expect(first.next.stages['stage-1'].cleared).toBe(true);
    expect(first.newlyUnlockedBadges).toContain('first-clear');
    expect(getWeakKanjiCount(first.next)).toBe(1);

    // 永続化読み込みチェック
    const reloaded = loadSaveData();
    expect(reloaded.kanjiProgress['q01'].weakScore).toBe(4);

    // リベンジをノーミス高速撃破 → -2
    const second = applyBattleResults(
      reloaded,
      [
        {
          questionId: 'q01',
          kanji: '制',
          solved: true,
          elapsedMs: 2200,
          mistakes: 0,
          usedPenaltyHint: false,
          wasRevenge: true,
        },
      ],
      5,
    );
    expect(second.next.kanjiProgress['q01'].weakScore).toBe(2);
    expect(second.next.revengeClearedCount).toBe(1);
    expect(second.revengeClearedKanji).toEqual(['制']);
    expect(second.newlyUnlockedBadges).toContain('combo-5');
  });
});
