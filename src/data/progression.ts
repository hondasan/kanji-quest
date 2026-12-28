import type {
  ChestReward,
  ChestTier,
  DailyMission,
  SlashStyleId,
} from '../types/game';
import { createSeededRng } from '../utils/gameLogic';

export interface SlashStyleDefinition {
  id: SlashStyleId;
  name: string;
  unlockLevel: number;
  costKoban: number;
  desc: string;
  previewGradient: string;
  slashClass: string;
  coreClass: string;
  ringColor: string;
  glowShadow: string;
}

/**
 * 斬撃エフェクト5種（レベル到達で自動解放、小判で早期解放可能）
 */
export const SLASH_STYLES: SlashStyleDefinition[] = [
  {
    id: 'white',
    name: '白閃',
    unlockLevel: 1,
    costKoban: 0,
    desc: '初期装備の鋭い一閃',
    previewGradient: 'from-slate-100 via-white to-amber-100',
    slashClass: 'from-transparent via-amber-100 to-transparent',
    coreClass: 'bg-white',
    ringColor: '#fef3c7',
    glowShadow: '0 0 24px rgba(255, 255, 255, 0.9)',
  },
  {
    id: 'blue',
    name: '蒼炎',
    unlockLevel: 2,
    costKoban: 100,
    desc: '静かに燃える蒼き刃',
    previewGradient: 'from-sky-400 via-cyan-300 to-blue-500',
    slashClass: 'from-transparent via-cyan-300 to-transparent',
    coreClass: 'bg-sky-100',
    ringColor: '#22d3ee',
    glowShadow: '0 0 26px rgba(34, 211, 238, 0.95)',
  },
  {
    id: 'gold',
    name: '黄金',
    unlockLevel: 4,
    costKoban: 250,
    desc: '豪華絢爛の金の斬撃',
    previewGradient: 'from-amber-300 via-yellow-200 to-orange-500',
    slashClass: 'from-transparent via-amber-300 to-transparent',
    coreClass: 'bg-yellow-50',
    ringColor: '#fbbf24',
    glowShadow: '0 0 28px rgba(251, 191, 36, 0.95)',
  },
  {
    id: 'violet',
    name: '紫電',
    unlockLevel: 7,
    costKoban: 500,
    desc: '轟く稲妻の紫の刃',
    previewGradient: 'from-violet-400 via-fuchsia-300 to-purple-600',
    slashClass: 'from-transparent via-fuchsia-400 to-transparent',
    coreClass: 'bg-violet-100',
    ringColor: '#c084fc',
    glowShadow: '0 0 28px rgba(192, 132, 252, 0.95)',
  },
  {
    id: 'rainbow',
    name: '虹斬り',
    unlockLevel: 12,
    costKoban: 1000,
    desc: '伝説の七色フル閃光',
    previewGradient: 'from-rose-400 via-amber-300 via-emerald-300 to-cyan-400',
    slashClass: 'from-rose-400 via-amber-200 to-cyan-400',
    coreClass: 'bg-white',
    ringColor: '#f472b6',
    glowShadow: '0 0 32px rgba(244, 114, 182, 0.95)',
  },
];

export const SLASH_STYLE_MAP: Record<SlashStyleId, SlashStyleDefinition> =
  Object.fromEntries(SLASH_STYLES.map((s) => [s.id, s])) as Record<
    SlashStyleId,
    SlashStyleDefinition
  >;

export interface RankDefinition {
  minLevel: number;
  title: string;
  badgeColor: string;
}

/**
 * 段位8段階
 */
export const RANKS: RankDefinition[] = [
  { minLevel: 1, title: '漢字見習い', badgeColor: 'from-slate-400 to-slate-200' },
  { minLevel: 3, title: '若葉剣士', badgeColor: 'from-emerald-400 to-teal-300' },
  { minLevel: 6, title: '一人前剣士', badgeColor: 'from-cyan-400 to-blue-400' },
  { minLevel: 10, title: '師範代', badgeColor: 'from-amber-400 to-yellow-300' },
  { minLevel: 15, title: '漢字剣豪', badgeColor: 'from-orange-400 to-rose-400' },
  { minLevel: 20, title: '筆頭師範', badgeColor: 'from-violet-400 to-fuchsia-400' },
  { minLevel: 25, title: '漢字大将軍', badgeColor: 'from-rose-500 to-amber-300' },
  { minLevel: 30, title: '漢検5級マスター', badgeColor: 'from-rose-400 via-amber-300 to-cyan-400' },
];

export function getRankForLevel(level: number): RankDefinition {
  let chosen = RANKS[0];
  for (const r of RANKS) {
    if (level >= r.minLevel) chosen = r;
  }
  return chosen;
}

/**
 * 指定レベルから次レベルへ上がるのに必要なEXP（序盤サクサク: Lv1→2 = 80 EXP）
 */
export function getRequiredExpForLevel(level: number): number {
  const safe = Math.max(1, Math.floor(level));
  return Math.round(80 + (safe - 1) * 35 + Math.pow(safe - 1, 1.35) * 10);
}

export interface LevelInfo {
  level: number;
  currentLevelExp: number;
  nextLevelExp: number;
  progressPct: number;
  rank: RankDefinition;
}

export function getLevelInfo(totalExp: number): LevelInfo {
  let remaining = Math.max(0, Math.floor(totalExp));
  let level = 1;
  let need = getRequiredExpForLevel(level);

  while (remaining >= need && level < 99) {
    remaining -= need;
    level += 1;
    need = getRequiredExpForLevel(level);
  }

  const progressPct = Math.min(100, Math.round((remaining / Math.max(1, need)) * 100));
  return {
    level,
    currentLevelExp: remaining,
    nextLevelExp: need,
    progressPct,
    rank: getRankForLevel(level),
  };
}

export function getAutoUnlockedSlashesForLevel(level: number): SlashStyleId[] {
  return SLASH_STYLES.filter((s) => level >= s.unlockLevel).map((s) => s.id);
}

/**
 * ローカル日付キー (YYYY-MM-DD)
 */
export function getTodayDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * 連続学習ストリーク日数を更新
 */
export function calculateStreakUpdate(
  lastPlayedDate: string,
  currentStreak: number,
  todayKey: string,
): { streakDays: number; lastPlayedDate: string } {
  if (!lastPlayedDate) {
    return { streakDays: 1, lastPlayedDate: todayKey };
  }
  if (lastPlayedDate === todayKey) {
    return { streakDays: Math.max(1, currentStreak), lastPlayedDate: todayKey };
  }

  const prevMs = Date.parse(`${lastPlayedDate}T00:00:00Z`);
  const todayMs = Date.parse(`${todayKey}T00:00:00Z`);
  if (Number.isNaN(prevMs) || Number.isNaN(todayMs)) {
    return { streakDays: 1, lastPlayedDate: todayKey };
  }

  const diffDays = Math.round((todayMs - prevMs) / 86_400_000);
  if (diffDays === 1) {
    return { streakDays: Math.max(1, currentStreak) + 1, lastPlayedDate: todayKey };
  }
  if (diffDays < 0) {
    return { streakDays: Math.max(1, currentStreak), lastPlayedDate };
  }
  return { streakDays: 1, lastPlayedDate: todayKey };
}

/**
 * 日付シードで毎日3つの「きょうの任務」を生成
 */
export function createDailyMissionsForDate(dateKey: string): DailyMission[] {
  const seed = dateKey
    .split('')
    .reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7);
  const rng = createSeededRng(Math.abs(seed) + 1);

  const solveTarget = rng() < 0.5 ? 5 : 8;
  const comboTarget = rng() < 0.5 ? 3 : 5;
  const thirdIsWeak = rng() < 0.35;

  return [
    {
      id: `${dateKey}-solve`,
      kind: 'solve_kanji',
      title: `漢字を${solveTarget}問クリア`,
      target: solveTarget,
      progress: 0,
      rewardExp: solveTarget === 5 ? 45 : 65,
      rewardKoban: solveTarget === 5 ? 35 : 55,
      claimed: false,
    },
    {
      id: `${dateKey}-combo`,
      kind: 'max_combo',
      title: `${comboTarget}コンボを達成`,
      target: comboTarget,
      progress: 0,
      rewardExp: comboTarget === 3 ? 40 : 60,
      rewardKoban: comboTarget === 3 ? 30 : 50,
      claimed: false,
    },
    thirdIsWeak
      ? {
          id: `${dateKey}-weak`,
          kind: 'clear_weak',
          title: 'にがて/復讐を1回撃破',
          target: 1,
          progress: 0,
          rewardExp: 55,
          rewardKoban: 45,
          claimed: false,
        }
      : {
          id: `${dateKey}-play`,
          kind: 'play_battle',
          title: 'バトルを1回遊ぶ',
          target: 1,
          progress: 0,
          rewardExp: 40,
          rewardKoban: 30,
          claimed: false,
        },
  ];
}

/**
 * 宝箱報酬を抽選（wood / gold / rainbow）
 */
export function rollChestReward(
  qualityBoost = false,
  rng: () => number = Math.random,
): ChestReward {
  const r = rng();
  let tier: ChestTier = 'wood';
  if (qualityBoost) {
    if (r < 0.22) tier = 'rainbow';
    else if (r < 0.68) tier = 'gold';
    else tier = 'wood';
  } else {
    if (r < 0.08) tier = 'rainbow';
    else if (r < 0.38) tier = 'gold';
    else tier = 'wood';
  }

  if (tier === 'rainbow') {
    return {
      tier: 'rainbow',
      koban: 120 + Math.floor(rng() * 81),
      bonusExp: 90,
      label: '虹の宝箱',
    };
  }
  if (tier === 'gold') {
    return {
      tier: 'gold',
      koban: 55 + Math.floor(rng() * 41),
      bonusExp: 50,
      label: '金の宝箱',
    };
  }
  return {
    tier: 'wood',
    koban: 25 + Math.floor(rng() * 21),
    bonusExp: 25,
    label: '木の宝箱',
  };
}
