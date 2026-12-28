import { beforeEach, describe, expect, it } from 'vitest';
import {
  calculateStreakUpdate,
  createDailyMissionsForDate,
  getLevelInfo,
  getRequiredExpForLevel,
  rollChestReward,
  SLASH_STYLES,
} from '../data/progression';
import {
  applyBattleResults,
  claimChestReward,
  claimDailyMission,
  createDefaultSaveData,
  equipOrUnlockSlash,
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

describe('progression & dopamine loop', () => {
  beforeEach(() => {
    installMemoryLocalStorage().clear();
  });

  it('has 5 slash styles and smooth leveling curve', () => {
    expect(SLASH_STYLES.length).toBe(5);
    expect(getRequiredExpForLevel(1)).toBe(80);

    expect(getLevelInfo(0).level).toBe(1);
    expect(getLevelInfo(79).level).toBe(1);
    expect(getLevelInfo(80).level).toBe(2);
    expect(getLevelInfo(80).rank.title).toBe('漢字見習い');
  });

  it('updates daily streak accurately', () => {
    expect(calculateStreakUpdate('', 0, '2026-12-28')).toEqual({
      streakDays: 1,
      lastPlayedDate: '2026-12-28',
    });
    expect(calculateStreakUpdate('2026-12-28', 3, '2026-12-28')).toEqual({
      streakDays: 3,
      lastPlayedDate: '2026-12-28',
    });
    expect(calculateStreakUpdate('2026-12-27', 3, '2026-12-28')).toEqual({
      streakDays: 4,
      lastPlayedDate: '2026-12-28',
    });
    expect(calculateStreakUpdate('2026-12-20', 5, '2026-12-28')).toEqual({
      streakDays: 1,
      lastPlayedDate: '2026-12-28',
    });
  });

  it('generates 3 deterministic daily missions per date', () => {
    const a = createDailyMissionsForDate('2026-12-28');
    const b = createDailyMissionsForDate('2026-12-28');
    expect(a.length).toBe(3);
    expect(a).toEqual(b);
  });

  it('detects card evolution, levels up, unlocks blue slash, and claims chest/mission rewards', () => {
    const initial = createDefaultSaveData('2026-12-28');
    // 2回クリア済み(銅)の g5_192 をもう1回クリア → 銀へ進化
    initial.kanjiProgress['g5_192'] = {
      solvedCount: 2,
      noMissCount: 2,
      weakScore: 0,
      lastSeenAt: 0,
    };

    const applied = applyBattleResults(
      initial,
      [
        {
          questionId: 'g5_192',
          kanji: '歴',
          solved: true,
          elapsedMs: 2000,
          mistakes: 0,
          usedPenaltyHint: false,
        },
      ],
      5,
      {
        stageId: 'stage-1',
        stageCleared: true,
        stars: 3,
        score: 900,
        gainedExp: 90,
        gainedKoban: 40,
        todayKey: '2026-12-28',
      },
    );

    expect(applied.prevLevel).toBe(1);
    expect(applied.newLevel).toBe(2);
    expect(applied.newlyUnlockedSlashes).toContain('blue');
    expect(applied.evolvedCards).toEqual([
      { questionId: 'g5_192', kanji: '歴', from: 'bronze', to: 'silver' },
    ]);
    expect(applied.next.streakDays).toBe(1);

    // 宝箱開封
    const chest = rollChestReward(true, () => 0.1);
    expect(chest.tier).toBe('rainbow');
    const afterChest = claimChestReward(applied.next, chest);
    expect(afterChest.next.koban).toBe(applied.next.koban + chest.koban);

    // 任務受取（コンボ任務達成済みの想定）
    const comboMission = afterChest.next.dailyMissions.missions.find(
      (m) => m.kind === 'max_combo',
    )!;
    expect(comboMission.progress).toBeGreaterThanOrEqual(comboMission.target);
    const claimed = claimDailyMission(afterChest.next, comboMission.id);
    expect(claimed).not.toBeNull();
    expect(
      claimed!.next.dailyMissions.missions.find((m) => m.id === comboMission.id)?.claimed,
    ).toBe(true);

    // 解放済みの blue 斬撃を装備
    const equipped = equipOrUnlockSlash(claimed!.next, 'blue');
    expect(equipped?.purchased).toBe(false);
    expect(equipped?.next.equippedSlash).toBe('blue');

    // 旧セーブマイグレーション安全性
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 1, playerName: 'むかし', kanjiProgress: {} }),
    );
    const migrated = loadSaveData('2026-12-28');
    expect(migrated.exp).toBe(0);
    expect(migrated.koban).toBe(0);
    expect(migrated.equippedSlash).toBe('white');
    expect(migrated.dailyMissions.missions.length).toBe(3);
  });
});
