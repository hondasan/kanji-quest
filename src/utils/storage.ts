import { evaluateNewBadges } from '../data/badges';
import type {
  HandicapConfig,
  PlayerSaveData,
  QuestionResultRecord,
} from '../types/game';

export const STORAGE_KEY = 'kanjiquest_save_v1';

export function createDefaultSaveData(): PlayerSaveData {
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
  };
}

export function loadSaveData(): PlayerSaveData {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createDefaultSaveData();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSaveData();
    const parsed = JSON.parse(raw) as Partial<PlayerSaveData>;
    if (!parsed || typeof parsed !== 'object') return createDefaultSaveData();

    const defaults = createDefaultSaveData();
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
    };
  } catch {
    return createDefaultSaveData();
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
  },
): {
  next: PlayerSaveData;
  newlyUnlockedBadges: string[];
  revengeClearedKanji: string[];
  isNewBest: boolean;
} {
  const nextProgress = { ...prev.kanjiProgress };
  const revengeClearedKanji: string[] = [];
  let revengeAdded = 0;

  const now = Date.now();

  for (const r of results) {
    const existing = nextProgress[r.questionId] ?? {
      solvedCount: 0,
      noMissCount: 0,
      weakScore: 0,
      lastSeenAt: now,
    };

    let weakDelta = 0;
    if (r.mistakes > 0) weakDelta += r.mistakes * 2;
    if (r.usedPenaltyHint) weakDelta += 1;
    if (r.elapsedMs >= 6000 || r.guardFailed) weakDelta += 1;

    const noMiss = r.solved && r.mistakes === 0 && !r.usedPenaltyHint;
    if (r.solved && r.wasRevenge && noMiss) {
      weakDelta -= 2;
      revengeAdded += 1;
      revengeClearedKanji.push(r.kanji);
    } else if (noMiss) {
      weakDelta -= 1;
    }

    nextProgress[r.questionId] = {
      solvedCount: existing.solvedCount + (r.solved ? 1 : 0),
      noMissCount: existing.noMissCount + (noMiss ? 1 : 0),
      weakScore: Math.max(0, existing.weakScore + weakDelta),
      lastSeenAt: now,
    };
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
  };

  const newlyUnlockedBadges = evaluateNewBadges(candidate);
  const next: PlayerSaveData = {
    ...candidate,
    unlockedBadges: [...prev.unlockedBadges, ...newlyUnlockedBadges],
  };

  persistSaveData(next);
  return { next, newlyUnlockedBadges, revengeClearedKanji, isNewBest };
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
