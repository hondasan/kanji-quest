export type KanjiLayout = 'lr' | 'tb' | 'lcr' | 'tare' | 'nyo' | 'kamae';

export type QuestionType = 'context' | 'idiom' | 'radical';

export interface KanjiQuestion {
  id: string;
  kanji: string;
  grade: 3 | 4 | 5 | 6;
  kanken: 5;
  reading: string;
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

export interface EnemyDefinition {
  name: string;
  monster: MonsterKind;
  maxHp: number;
  attackIntervalMs: number;
  attackDamage: number;
  isBoss?: boolean;
  isRevenge?: boolean;
  questionsRequired: number;
}

export interface StageDefinition {
  id: string;
  numeral: string;
  title: string;
  subtitle: string;
  themeColor: string;
  accentColor: string;
  enemies: Array<{
    name: string;
    monster: MonsterKind;
    maxHp: number;
    attackIntervalMs: number;
    attackDamage: number;
    questionId: string;
  }>;
  boss: {
    name: string;
    monster: MonsterKind;
    maxHp: number;
    attackIntervalMs: number;
    attackDamage: number;
    questionIds: string[];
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
  mode: 'solo' | 'dojo' | 'p2p-hp' | 'p2p-score';
  outcome: 'win' | 'lose' | 'draw';
  title: string;
  score: number;
  opponentScore?: number;
  opponentName?: string;
  maxCombo: number;
  stars?: 1 | 2 | 3;
  stageId?: string;
  results: QuestionResultRecord[];
  newlyUnlockedBadges: string[];
  revengeClearedKanji: string[];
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
