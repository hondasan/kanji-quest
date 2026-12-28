/**
 * 漢字の構造レイアウト（全11種）
 * 1パーツ（1種）: single（分解できない単体字・見きわめ4択）
 * 2パーツ（5種）: lr, tb, tare, nyo, kamae
 * 3パーツ（5種）: lcr, tare_tb, l_tb, lr_b, t_lr
 */
export type KanjiLayout =
  | 'single'
  | 'lr'
  | 'tb'
  | 'lcr'
  | 'tare'
  | 'nyo'
  | 'kamae'
  | 'tare_tb'
  | 'l_tb'
  | 'lr_b'
  | 't_lr';

export type QuestionType = 'context' | 'idiom' | 'radical';

export interface KanjiQuestion {
  id: string;
  kanji: string;
  grade: 2 | 3 | 4 | 5 | 6;
  kanken: 5;
  reading: string;
  /** 空欄1文字だけの正確な読み（パズル枠真上に直結表示） */
  targetReading: string;
  type: QuestionType;
  prompt: string;
  layout: KanjiLayout;
  slots: string[];
  dummies: string[];
  radical: {
    name: string;
    group: string;
    meaning: string;
  };
  etymology: string;
  confusable?: string;
}

export interface RadicalGroupInfo {
  title: string;
  tip: string;
}

export type SlashStyleId = 'white' | 'blue' | 'gold' | 'violet' | 'rainbow';

export type DailyMissionKind =
  | 'solve_kanji'
  | 'max_combo'
  | 'play_battle'
  | 'clear_weak';

export interface DailyMission {
  id: string;
  kind: DailyMissionKind;
  title: string;
  target: number;
  progress: number;
  rewardExp: number;
  rewardKoban: number;
  claimed: boolean;
}

export interface DailyMissionState {
  dateKey: string;
  missions: DailyMission[];
}

export interface CardEvolutionRecord {
  questionId: string;
  kanji: string;
  from: KanjiRarity;
  to: KanjiRarity;
}

export type ChestTier = 'wood' | 'gold' | 'rainbow';

export interface ChestReward {
  tier: ChestTier;
  koban: number;
  bonusExp: number;
  label: string;
}

export interface HandicapConfig {
  hpMultiplier: 1 | 1.5;
  alwaysShowHint: boolean;
  dummyMode: 'few' | 'standard';
}

export type P2PMode = 'hp' | 'score';
export type P2PRole = 'host' | 'guest';
export type P2PTransport = 'none' | 'local' | 'webrtc';

export type P2PMessage =
  | { type: 'READY'; name: string; handicap: HandicapConfig }
  | {
      type: 'MATCH_START';
      mode: P2PMode;
      seed: number;
      questionIds: string[];
      startAt: number;
    }
  | {
      type: 'PROGRESS';
      questionIndex: number;
      filledSlots: number;
      totalSlots: number;
    }
  | {
      type: 'SOLVED';
      questionIndex: number;
      elapsedMs: number;
      combo: number;
      damage: number;
      ojama?: 'add_dummy' | 'shuffle';
      score?: number;
    }
  | { type: 'GUARDED'; questionIndex: number; reducedDamage: number }
  | { type: 'MISTAKE'; questionIndex: number }
  | { type: 'FINISH'; winner: 'host' | 'guest' | 'draw'; score: number }
  | { type: 'REMATCH_REQUEST' };

export type MonsterKind =
  | 'lantern'
  | 'fox'
  | 'samurai'
  | 'golem'
  | 'oni'
  | 'shogun'
  | 'revenge'
  | 'hannya';

export interface StageEnemyTemplate {
  name: string;
  monster: MonsterKind;
  maxHp: number;
  attackIntervalMs: number;
  attackDamage: number;
}

export interface StageDefinition {
  id: string;
  part: 1 | 2 | 3;
  partLabel: string;
  numeral: string;
  title: string;
  subtitle: string;
  themeColor: string;
  accentColor: string;
  questionPool: string[];
  bossPool: string[];
  enemies: StageEnemyTemplate[];
  boss: {
    name: string;
    monster: MonsterKind;
    maxHp: number;
    attackIntervalMs: number;
    attackDamage: number;
    questionsCount: number;
  };
}

export type KanjiRarity = 'none' | 'bronze' | 'silver' | 'gold' | 'rainbow';

export interface KanjiProgress {
  solvedCount: number;
  noMissCount: number;
  weakScore: number;
  lastSeenAt: number;
}

export interface StageClearRecord {
  cleared: boolean;
  stars: 1 | 2 | 3;
  bestScore: number;
}

export interface BadgeDefinition {
  id: string;
  name: string;
  icon: string;
  description: string;
  color: string;
}

export interface PlayerSaveData {
  version: 1;
  playerName: string;
  kanjiProgress: Record<string, KanjiProgress>;
  stages: Record<string, StageClearRecord>;
  p2pStats: {
    wins: number;
    losses: number;
    draws: number;
  };
  handicap: HandicapConfig;
  muted: boolean;
  unlockedBadges: string[];
  maxComboEver: number;
  revengeClearedCount: number;
  endlessBestCleared: number;
  endlessBestScore: number;
  // v3 成長＆報酬ループ
  exp: number;
  koban: number;
  equippedSlash: SlashStyleId;
  unlockedSlashes: SlashStyleId[];
  streakDays: number;
  lastPlayedDate: string;
  dailyMissions: DailyMissionState;
}

export interface QuestionResultRecord {
  questionId: string;
  kanji: string;
  solved: boolean;
  elapsedMs: number;
  mistakes: number;
  usedPenaltyHint: boolean;
  wasRevenge?: boolean;
  revengeCleared?: boolean;
  guardFailed?: boolean;
}

export interface BattleSummary {
  mode: 'solo' | 'dojo' | 'endless' | 'p2p-hp' | 'p2p-score';
  outcome: 'win' | 'lose' | 'draw';
  title: string;
  score: number;
  opponentScore?: number;
  opponentName?: string;
  maxCombo: number;
  stars?: 1 | 2 | 3;
  stageId?: string;
  clearedCount?: number;
  isNewBest?: boolean;
  results: QuestionResultRecord[];
  newlyUnlockedBadges: string[];
  revengeClearedKanji: string[];
  // v3 連鎖演出データ
  gainedExp: number;
  gainedKoban: number;
  prevExp: number;
  newExp: number;
  prevLevel: number;
  newLevel: number;
  newlyUnlockedSlashes: SlashStyleId[];
  evolvedCards: CardEvolutionRecord[];
  chestReward?: ChestReward;
  feverTriggers: number;
}

export interface TrayPiece {
  id: string;
  text: string;
  isDummy: boolean;
  eliminated?: boolean;
}

export type ScreenRoute =
  | { name: 'home' }
  | { name: 'solo'; stageId: string }
  | { name: 'dojo' }
  | { name: 'endless' }
  | { name: 'p2p-lobby'; initialRoomCode?: string }
  | {
      name: 'p2p-battle';
      role: P2PRole;
      mode: P2PMode;
      roomCode: string;
      seed: number;
      questionIds: string[];
      startAt: number;
      playerName: string;
      opponentName: string;
      playerHandicap: HandicapConfig;
      opponentHandicap: HandicapConfig;
    }
  | { name: 'result'; summary: BattleSummary }
  | { name: 'encyclopedia' };
