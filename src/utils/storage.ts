import { evaluateNewBadges } from '../data/badges';
import {
  calculateStreakUpdate,
  createDailyMissionsForDate,
  getAutoUnlockedSlashesForLevel,
  getLevelInfo,
  getTodayDateKey,
  SLASH_STYLE_MAP,
} from '../data/progression';
import type {
  CardEvolutionRecord,
  ChestReward,
  DailyMissionState,
  HandicapConfig,
  KanjiRarity,
  PlayerSaveData,
  QuestionResultRecord,
  SlashStyleId,
} from '../types/game';
import { getKanjiRarity } from './gameLogic';

export const STORAGE_KEY = 'kanjiquest_save_v1';

const VALID_SLASH_IDS: SlashStyleId[] = ['white', 'blue', 'gold', 'violet', 'rainbow'];

export function createDefaultSaveData(dateKey: string = getTodayDateKey()): PlayerSaveData {
  return {
    version: 1,
    playerName: '漢字ファイター',
    kanjiProgress: {},
    stages: {},
    p2pStats: {
      wins: 0,
      losses: 0,
      draws: 0,
    },
    handicap: {
      hpMultiplier: 1,
      alwaysShowHint: false,
      dummyMode: 'standard',
    },
    muted: false,
    unlockedBadges: [],
    maxComboEver: 0,
    revengeClearedCount: 0,
    endlessBestCleared: 0,
    endlessBestScore: 0,
    exp: 0,
    koban: 0,
    equippedSlash: 'white',
    unlockedSlashes: ['white'],
    streakDays: 0,
    lastPlayedDate: '',
    dailyMissions: {
      dateKey,
      missions: createDailyMissionsForDate(dateKey),
    },
  };
}

function normalizeDailyMissions(
  raw: Partial<DailyMissionState> | undefined,
  todayKey: string,
): DailyMissionState {
  if (!raw || raw.dateKey !== todayKey || !Array.isArray(raw.missions) || raw.missions.length === 0) {
    return {
      dateKey: todayKey,
      missions: createDailyMissionsForDate(todayKey),
    };
  }
  return {
    dateKey: todayKey,
    missions: raw.missions,
  };
}

export function loadSaveData(todayKey: string = getTodayDateKey()): PlayerSaveData {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createDefaultSaveData(todayKey);
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSaveData(todayKey);
    const parsed = JSON.parse(raw) as Partial<PlayerSaveData>;
    if (!parsed || typeof parsed !== 'object') return createDefaultSaveData(todayKey);

    const defaults = createDefaultSaveData(todayKey);
    const exp = typeof parsed.exp === 'number' && parsed.exp >= 0 ? parsed.exp : 0;
    const levelInfo = getLevelInfo(exp);
    const autoUnlocked = getAutoUnlockedSlashesForLevel(levelInfo.level);

    const savedSlashes: SlashStyleId[] = Array.isArray(parsed.unlockedSlashes)
      ? parsed.unlockedSlashes.filter((id): id is SlashStyleId =>
          VALID_SLASH_IDS.includes(id as SlashStyleId),
        )
      : ['white'];
    const unlockedSlashes = Array.from(new Set<SlashStyleId>(['white', ...savedSlashes, ...autoUnlocked]));

    const equippedSlash: SlashStyleId =
      parsed.equippedSlash && unlockedSlashes.includes(parsed.equippedSlash)
        ? parsed.equippedSlash
        : 'white';

    return {
      version: 1,
      playerName:
        typeof parsed.playerName === 'string' && parsed.playerName.trim()
          ? parsed.playerName.slice(0, 12)
          : defaults.playerName,
      kanjiProgress:
        parsed.kanjiProgress && typeof parsed.kanjiProgress === 'object'
          ? parsed.kanjiProgress
          : {},
      stages:
        parsed.stages && typeof parsed.stages === 'object' ? parsed.stages : {},
      p2pStats: {
        wins: typeof parsed.p2pStats?.wins === 'number' ? parsed.p2pStats.wins : 0,
        losses:
          typeof parsed.p2pStats?.losses === 'number' ? parsed.p2pStats.losses : 0,
        draws: typeof parsed.p2pStats?.draws === 'number' ? parsed.p2pStats.draws : 0,
      },
      handicap: {
        hpMultiplier: parsed.handicap?.hpMultiplier === 1.5 ? 1.5 : 1,
        alwaysShowHint: Boolean(parsed.handicap?.alwaysShowHint),
        dummyMode: parsed.handicap?.dummyMode === 'few' ? 'few' : 'standard',
      },
      muted: Boolean(parsed.muted),
      unlockedBadges: Array.isArray(parsed.unlockedBadges)
        ? parsed.unlockedBadges.filter((id): id is string => typeof id === 'string')
        : [],
      maxComboEver:
        typeof parsed.maxComboEver === 'number' ? parsed.maxComboEver : 0,
      revengeClearedCount:
        typeof parsed.revengeClearedCount === 'number'
          ? parsed.revengeClearedCount
          : 0,
      endlessBestCleared:
        typeof parsed.endlessBestCleared === 'number'
          ? parsed.endlessBestCleared
          : 0,
      endlessBestScore:
        typeof parsed.endlessBestScore === 'number'
          ? parsed.endlessBestScore
          : 0,
      exp,
      koban: typeof parsed.koban === 'number' && parsed.koban >= 0 ? parsed.koban : 0,
      equippedSlash,
      unlockedSlashes,
      streakDays:
        typeof parsed.streakDays === 'number' && parsed.streakDays >= 0
          ? parsed.streakDays
          : 0,
      lastPlayedDate:
        typeof parsed.lastPlayedDate === 'string' ? parsed.lastPlayedDate : '',
      dailyMissions: normalizeDailyMissions(parsed.dailyMissions, todayKey),
    };
  } catch {
    return createDefaultSaveData(todayKey);
  }
}

export function persistSaveData(save: PlayerSaveData): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // ストレージ容量超過・プライベートモードでもクラッシュさせない
  }
}

function addExpAndUnlockSlashes(
  prev: PlayerSaveData,
  gainedExp: number,
  gainedKoban: number,
): {
  exp: number;
  koban: number;
  prevLevel: number;
  newLevel: number;
  unlockedSlashes: SlashStyleId[];
  newlyUnlockedSlashes: SlashStyleId[];
} {
  const prevLevel = getLevelInfo(prev.exp).level;
  const nextExp = prev.exp + Math.max(0, Math.round(gainedExp));
  const nextKoban = prev.koban + Math.max(0, Math.round(gainedKoban));
  const newLevel = getLevelInfo(nextExp).level;

  const autoUnlocked = getAutoUnlockedSlashesForLevel(newLevel);
  const existingSet = new Set(prev.unlockedSlashes);
  const newlyUnlockedSlashes = autoUnlocked.filter((id) => !existingSet.has(id));
  const unlockedSlashes = Array.from(new Set([...prev.unlockedSlashes, ...autoUnlocked]));

  return {
    exp: nextExp,
    koban: nextKoban,
    prevLevel,
    newLevel,
    unlockedSlashes,
    newlyUnlockedSlashes,
  };
}

export function applyBattleResults(
  prev: PlayerSaveData,
  results: QuestionResultRecord[],
  maxCombo: number,
  extra?: {
    stageId?: string;
    stageCleared?: boolean;
    stars?: 1 | 2 | 3;
    score?: number;
    p2pOutcome?: 'win' | 'lose' | 'draw';
    endlessCleared?: number;
    endlessScore?: number;
    gainedExp?: number;
    gainedKoban?: number;
    todayKey?: string;
  },
): {
  next: PlayerSaveData;
  newlyUnlockedBadges: string[];
  revengeClearedKanji: string[];
  isNewBest: boolean;
  prevExp: number;
  newExp: number;
  prevLevel: number;
  newLevel: number;
  gainedExp: number;
  gainedKoban: number;
  newlyUnlockedSlashes: SlashStyleId[];
  evolvedCards: CardEvolutionRecord[];
} {
  const todayKey = extra?.todayKey ?? getTodayDateKey();
  const nextProgress = { ...prev.kanjiProgress };
  const revengeClearedKanji: string[] = [];
  const evolvedMap = new Map<string, CardEvolutionRecord>();
  let revengeAdded = 0;
  let solvedCountInBattle = 0;

  const now = Date.now();

  for (const r of results) {
    const existing = nextProgress[r.questionId] ?? {
      solvedCount: 0,
      noMissCount: 0,
      weakScore: 0,
      lastSeenAt: now,
    };
    const beforeRarity: KanjiRarity = getKanjiRarity(existing);

    let weakDelta = 0;
    if (r.mistakes > 0) weakDelta += r.mistakes * 2;
    if (r.usedPenaltyHint) weakDelta += 1;
    if (r.elapsedMs >= 6000 || r.guardFailed) weakDelta += 1;

    const noMiss = r.solved && r.mistakes === 0 && !r.usedPenaltyHint;
    if (r.solved) solvedCountInBattle += 1;
    if (r.solved && r.wasRevenge && noMiss) {
      weakDelta -= 2;
      revengeAdded += 1;
      revengeClearedKanji.push(r.kanji);
    } else if (noMiss) {
      weakDelta -= 1;
    }

    const updatedEntry = {
      solvedCount: existing.solvedCount + (r.solved ? 1 : 0),
      noMissCount: existing.noMissCount + (noMiss ? 1 : 0),
      weakScore: Math.max(0, existing.weakScore + weakDelta),
      lastSeenAt: now,
    };
    nextProgress[r.questionId] = updatedEntry;

    const afterRarity: KanjiRarity = getKanjiRarity(updatedEntry);
    if (beforeRarity !== 'none' && afterRarity !== beforeRarity) {
      const prevEvo = evolvedMap.get(r.questionId);
      evolvedMap.set(r.questionId, {
        questionId: r.questionId,
        kanji: r.kanji,
        from: prevEvo ? prevEvo.from : beforeRarity,
        to: afterRarity,
      });
    }
  }

  const nextStages = { ...prev.stages };
  if (extra?.stageId && extra.stageCleared) {
    const current = nextStages[extra.stageId];
    const newStars = extra.stars ?? 1;
    const newScore = extra.score ?? 0;
    nextStages[extra.stageId] = {
      cleared: true,
      stars: current ? (Math.max(current.stars, newStars) as 1 | 2 | 3) : newStars,
      bestScore: current ? Math.max(current.bestScore, newScore) : newScore,
    };
  }

  const nextP2P = { ...prev.p2pStats };
  if (extra?.p2pOutcome === 'win') nextP2P.wins += 1;
  if (extra?.p2pOutcome === 'lose') nextP2P.losses += 1;
  if (extra?.p2pOutcome === 'draw') nextP2P.draws += 1;

  const isNewBest =
    (extra?.endlessCleared !== undefined &&
      extra.endlessCleared > prev.endlessBestCleared) ||
    (extra?.endlessScore !== undefined &&
      extra.endlessScore > prev.endlessBestScore);

  // EXP・小判（呼び出し側でFEVER込み計算を渡すか、デフォルト算出）
  const gainedExp =
    extra?.gainedExp !== undefined
      ? Math.max(0, Math.round(extra.gainedExp))
      : solvedCountInBattle * 20 + (extra?.stageCleared ? 40 : 0);
  const gainedKoban =
    extra?.gainedKoban !== undefined
      ? Math.max(0, Math.round(extra.gainedKoban))
      : solvedCountInBattle * 6 + (extra?.stageCleared ? 20 : 0);

  const growth = addExpAndUnlockSlashes(prev, gainedExp, gainedKoban);
  const streak = calculateStreakUpdate(prev.lastPlayedDate, prev.streakDays, todayKey);

  // きょうの任務の進捗更新
  const dailyState = normalizeDailyMissions(prev.dailyMissions, todayKey);
  const updatedMissions = dailyState.missions.map((m) => {
    if (m.claimed) return m;
    let nextProg = m.progress;
    if (m.kind === 'solve_kanji') nextProg = m.progress + solvedCountInBattle;
    if (m.kind === 'max_combo') nextProg = Math.max(m.progress, maxCombo);
    if (m.kind === 'play_battle') nextProg = m.progress + 1;
    if (m.kind === 'clear_weak') nextProg = m.progress + revengeAdded;
    return {
      ...m,
      progress: Math.min(m.target, nextProg),
    };
  });

  const candidate: PlayerSaveData = {
    ...prev,
    kanjiProgress: nextProgress,
    stages: nextStages,
    p2pStats: nextP2P,
    maxComboEver: Math.max(prev.maxComboEver, maxCombo),
    revengeClearedCount: prev.revengeClearedCount + revengeAdded,
    endlessBestCleared: Math.max(
      prev.endlessBestCleared,
      extra?.endlessCleared ?? 0,
    ),
    endlessBestScore: Math.max(
      prev.endlessBestScore,
      extra?.endlessScore ?? 0,
    ),
    exp: growth.exp,
    koban: growth.koban,
    unlockedSlashes: growth.unlockedSlashes,
    streakDays: streak.streakDays,
    lastPlayedDate: streak.lastPlayedDate,
    dailyMissions: {
      dateKey: todayKey,
      missions: updatedMissions,
    },
  };

  const newlyUnlockedBadges = evaluateNewBadges(candidate);
  const next: PlayerSaveData = {
    ...candidate,
    unlockedBadges: [...prev.unlockedBadges, ...newlyUnlockedBadges],
  };

  persistSaveData(next);
  return {
    next,
    newlyUnlockedBadges,
    revengeClearedKanji,
    isNewBest,
    prevExp: prev.exp,
    newExp: growth.exp,
    prevLevel: growth.prevLevel,
    newLevel: growth.newLevel,
    gainedExp,
    gainedKoban,
    newlyUnlockedSlashes: growth.newlyUnlockedSlashes,
    evolvedCards: Array.from(evolvedMap.values()),
  };
}

/**
 * 宝箱開封報酬をセーブへ反映
 */
export function claimChestReward(
  prev: PlayerSaveData,
  reward: ChestReward,
): {
  next: PlayerSaveData;
  leveledUp: boolean;
  newLevel: number;
  newlyUnlockedSlashes: SlashStyleId[];
} {
  const growth = addExpAndUnlockSlashes(prev, reward.bonusExp, reward.koban);
  const next: PlayerSaveData = {
    ...prev,
    exp: growth.exp,
    koban: growth.koban,
    unlockedSlashes: growth.unlockedSlashes,
  };
  persistSaveData(next);
  return {
    next,
    leveledUp: growth.newLevel > growth.prevLevel,
    newLevel: growth.newLevel,
    newlyUnlockedSlashes: growth.newlyUnlockedSlashes,
  };
}

/**
 * きょうの任務報酬を受け取る
 */
export function claimDailyMission(
  prev: PlayerSaveData,
  missionId: string,
): {
  next: PlayerSaveData;
  rewardExp: number;
  rewardKoban: number;
  leveledUp: boolean;
  newLevel: number;
  newlyUnlockedSlashes: SlashStyleId[];
} | null {
  const target = prev.dailyMissions.missions.find((m) => m.id === missionId);
  if (!target || target.claimed || target.progress < target.target) return null;

  const growth = addExpAndUnlockSlashes(prev, target.rewardExp, target.rewardKoban);
  const next: PlayerSaveData = {
    ...prev,
    exp: growth.exp,
    koban: growth.koban,
    unlockedSlashes: growth.unlockedSlashes,
    dailyMissions: {
      ...prev.dailyMissions,
      missions: prev.dailyMissions.missions.map((m) =>
        m.id === missionId ? { ...m, claimed: true } : m,
      ),
    },
  };
  persistSaveData(next);
  return {
    next,
    rewardExp: target.rewardExp,
    rewardKoban: target.rewardKoban,
    leveledUp: growth.newLevel > growth.prevLevel,
    newLevel: growth.newLevel,
    newlyUnlockedSlashes: growth.newlyUnlockedSlashes,
  };
}

/**
 * 斬撃エフェクトの装備または小判での早期解放＆即装備
 */
export function equipOrUnlockSlash(
  prev: PlayerSaveData,
  slashId: SlashStyleId,
): { next: PlayerSaveData; purchased: boolean } | null {
  if (prev.unlockedSlashes.includes(slashId)) {
    const next = { ...prev, equippedSlash: slashId };
    persistSaveData(next);
    return { next, purchased: false };
  }

  const def = SLASH_STYLE_MAP[slashId];
  if (!def || prev.koban < def.costKoban) return null;

  const next: PlayerSaveData = {
    ...prev,
    koban: prev.koban - def.costKoban,
    unlockedSlashes: [...prev.unlockedSlashes, slashId],
    equippedSlash: slashId,
  };
  persistSaveData(next);
  return { next, purchased: true };
}

export function updateHandicapInSave(
  prev: PlayerSaveData,
  handicap: HandicapConfig,
): PlayerSaveData {
  const next = { ...prev, handicap };
  persistSaveData(next);
  return next;
}

export function updatePlayerNameInSave(
  prev: PlayerSaveData,
  name: string,
): PlayerSaveData {
  const trimmed = name.trim().slice(0, 12) || '漢字ファイター';
  const next = { ...prev, playerName: trimmed };
  persistSaveData(next);
  return next;
}

export function updateMutedInSave(
  prev: PlayerSaveData,
  muted: boolean,
): PlayerSaveData {
  const next = { ...prev, muted };
  persistSaveData(next);
  return next;
}

export function getWeakKanjiCount(save: PlayerSaveData): number {
  return Object.values(save.kanjiProgress).filter((p) => p.weakScore > 0).length;
}
