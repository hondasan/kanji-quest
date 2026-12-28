import { KANJI_QUESTION_MAP, KANJI_QUESTIONS } from '../data/kanjiQuestions';
import type {
  HandicapConfig,
  KanjiLayout,
  KanjiProgress,
  KanjiQuestion,
  KanjiRarity,
  MonsterKind,
  PlayerSaveData,
  StageDefinition,
  TrayPiece,
} from '../types/game';

/**
 * 11種レイアウトの必要スロット数を返す
 */
export function getExpectedSlotCount(layout: KanjiLayout): 1 | 2 | 3 {
  if (layout === 'single') return 1;
  if (
    layout === 'lcr' ||
    layout === 'tare_tb' ||
    layout === 'l_tb' ||
    layout === 'lr_b' ||
    layout === 't_lr'
  ) {
    return 3;
  }
  return 2;
}

/**
 * レイアウトの日本語ラベル
 */
export const LAYOUT_LABEL: Record<KanjiLayout, string> = {
  single: '見きわめ',
  lr: '左右',
  tb: '上下',
  tare: 'たれ',
  nyo: 'にょう',
  kamae: 'かまえ',
  lcr: '左中右',
  tare_tb: 'たれ＋上下',
  l_tb: '左＋上下',
  lr_b: '上左右＋下',
  t_lr: '上＋下左右',
};

/**
 * 決定論的PRNG（Mulberry32）
 */
export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededShuffle<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * コンボ倍率: 1 + 0.1 * combo（最大 2.5倍）
 */
export function getComboMultiplier(combo: number): number {
  const safeCombo = Math.max(0, combo);
  return Math.min(2.5, Math.round((1 + 0.1 * safeCombo) * 10) / 10);
}

/**
 * スピードクリティカル判定: 攻撃ゲージ50%未満かつペナルティヒント未使用
 */
export function isSpeedCritical(gaugeRatio: number, usedPenaltyHint: boolean): boolean {
  return gaugeRatio < 0.5 && !usedPenaltyHint;
}

export function calculateSoloDamage(
  baseDamage: number,
  combo: number,
  critical: boolean,
): number {
  const mult = getComboMultiplier(combo);
  const critMult = critical ? 1.5 : 1;
  return Math.round(baseDamage * mult * critMult);
}

export function calculateP2PDamage(combo: number): number {
  return Math.round(15 * getComboMultiplier(combo));
}

export function calculateGuardedDamage(rawDamage: number): number {
  return Math.max(1, Math.ceil(rawDamage / 2));
}

export function resolveSimultaneousSolve(
  hostElapsedMs: number,
  guestElapsedMs: number,
): { attacker: 'host' | 'guest'; defender: 'host' | 'guest' } {
  if (hostElapsedMs <= guestElapsedMs) {
    return { attacker: 'host', defender: 'guest' };
  }
  return { attacker: 'guest', defender: 'host' };
}

export function getDummyCount(handicap: HandicapConfig, extraDummy = 0): number {
  const base = handicap.dummyMode === 'few' ? 2 : 3;
  return Math.min(4, base + extraDummy);
}

export function buildTrayParts(
  question: KanjiQuestion,
  dummyCount: number,
  rng: () => number = Math.random,
): TrayPiece[] {
  const correctPieces: TrayPiece[] = question.slots.map((text, idx) => ({
    id: `${question.id}-c-${idx}`,
    text,
    isDummy: false,
  }));

  const effectiveDummyCount =
    question.layout === 'single' ? Math.min(4, Math.max(3, dummyCount)) : dummyCount;

  const uniqueDummies = Array.from(
    new Set(question.dummies.filter((d) => !question.slots.includes(d))),
  );
  const chosenDummies = uniqueDummies.slice(
    0,
    Math.min(effectiveDummyCount, uniqueDummies.length),
  );

  if (chosenDummies.length < effectiveDummyCount) {
    const usedSet = new Set([...question.slots, ...chosenDummies]);
    const poolSource =
      question.layout === 'single'
        ? KANJI_QUESTIONS.filter((q) => q.layout === 'single').map((q) => q.kanji)
        : KANJI_QUESTIONS.filter((q) => q.layout !== 'single').flatMap((q) => q.dummies);
    const fallbackPool = seededShuffle(poolSource, rng);
    for (const candidate of fallbackPool) {
      if (chosenDummies.length >= effectiveDummyCount) break;
      if (!usedSet.has(candidate)) {
        usedSet.add(candidate);
        chosenDummies.push(candidate);
      }
    }
  }

  const dummyPieces: TrayPiece[] = chosenDummies.map((text, idx) => ({
    id: `${question.id}-d-${idx}`,
    text,
    isDummy: true,
  }));

  return seededShuffle([...correctPieces, ...dummyPieces], rng);
}

export interface BattleStep {
  stepId: string;
  enemyName: string;
  monster: MonsterKind;
  maxHp: number;
  attackIntervalMs: number;
  attackDamage: number;
  isBoss: boolean;
  isRevenge: boolean;
  questionIds: string[];
}

/**
 * プールから「にがて ＞ 未登録 ＞ その他」の優先順でシャッフル選出
 */
function pickPrioritizedIds(
  pool: readonly string[],
  count: number,
  save: PlayerSaveData,
  exclude: Set<string>,
  rng: () => number,
): string[] {
  const available = Array.from(new Set(pool)).filter(
    (id) => !exclude.has(id) && Boolean(KANJI_QUESTION_MAP[id]),
  );

  const weak = seededShuffle(
    available.filter((id) => (save.kanjiProgress[id]?.weakScore ?? 0) > 0),
    rng,
  );
  const unseen = seededShuffle(
    available.filter(
      (id) =>
        (save.kanjiProgress[id]?.weakScore ?? 0) === 0 &&
        (save.kanjiProgress[id]?.solvedCount ?? 0) === 0,
    ),
    rng,
  );
  const mastered = seededShuffle(
    available.filter(
      (id) =>
        (save.kanjiProgress[id]?.weakScore ?? 0) === 0 &&
        (save.kanjiProgress[id]?.solvedCount ?? 0) > 0,
    ),
    rng,
  );

  const ordered = [...weak, ...unseen, ...mastered];
  const picked = ordered.slice(0, count);

  // プールが足りない場合は全問から補充
  if (picked.length < count) {
    const rest = seededShuffle(
      KANJI_QUESTIONS.map((q) => q.id).filter(
        (id) => !exclude.has(id) && !picked.includes(id),
      ),
      rng,
    );
    for (const id of rest) {
      if (picked.length >= count) break;
      picked.push(id);
    }
  }

  return picked;
}

/**
 * ソロステージの問題キューを構築
 * 各ステージのプールから未登録・にがて漢字を優先し、ザコ枠では25%確率でリベンジ敵を割り込ませる
 */
export function buildStageQueue(
  stage: StageDefinition,
  save: PlayerSaveData,
  rng: () => number = Math.random,
): BattleStep[] {
  const usedIds = new Set<string>();
  const stagePicks = pickPrioritizedIds(
    stage.questionPool,
    stage.enemies.length,
    save,
    usedIds,
    rng,
  );
  stagePicks.forEach((id) => usedIds.add(id));

  const bossPicks = pickPrioritizedIds(
    stage.bossPool,
    stage.boss.questionsCount,
    save,
    usedIds,
    rng,
  );
  bossPicks.forEach((id) => usedIds.add(id));

  const globalWeakPool = seededShuffle(
    KANJI_QUESTIONS.filter(
      (q) =>
        (save.kanjiProgress[q.id]?.weakScore ?? 0) > 0 && !usedIds.has(q.id),
    ).map((q) => q.id),
    rng,
  );
  let weakCursor = 0;

  const steps: BattleStep[] = stage.enemies.map((enemy, idx) => {
    let questionId = stagePicks[idx] ?? KANJI_QUESTIONS[idx].id;
    let isRevenge = false;
    let name = enemy.name;
    let monster: MonsterKind = enemy.monster;

    if (rng() < 0.25 && weakCursor < globalWeakPool.length) {
      questionId = globalWeakPool[weakCursor++];
      isRevenge = true;
      name = 'リベンジ紫炎霊';
      monster = 'revenge';
    } else if ((save.kanjiProgress[questionId]?.weakScore ?? 0) > 0) {
      isRevenge = true;
      name = `${enemy.name}（復讐）`;
    }

    return {
      stepId: `${stage.id}-e-${idx}`,
      enemyName: name,
      monster,
      maxHp: enemy.maxHp,
      attackIntervalMs: enemy.attackIntervalMs,
      attackDamage: enemy.attackDamage,
      isBoss: false,
      isRevenge,
      questionIds: [questionId],
    };
  });

  steps.push({
    stepId: `${stage.id}-boss`,
    enemyName: stage.boss.name,
    monster: stage.boss.monster,
    maxHp: stage.boss.maxHp,
    attackIntervalMs: stage.boss.attackIntervalMs,
    attackDamage: stage.boss.attackDamage,
    isBoss: true,
    isRevenge: bossPicks.some(
      (id) => (save.kanjiProgress[id]?.weakScore ?? 0) > 0,
    ),
    questionIds: bossPicks,
  });

  return steps;
}

const ENDLESS_MONSTERS: MonsterKind[] = [
  'lantern',
  'fox',
  'golem',
  'samurai',
  'hannya',
];
const ENDLESS_BOSSES: Array<{ name: string; monster: MonsterKind }> = [
  { name: '紅蓮の鬼武者', monster: 'oni' },
  { name: '白面の般若王', monster: 'hannya' },
  { name: '漢字大将軍・墨王', monster: 'shogun' },
];

/**
 * エンドレスサバイバルの次の1体（5問ごとに中ボス登場、徐々に速度上昇）
 */
export function buildEndlessStep(
  questionNumber: number, // 1-indexed
  usedIds: Set<string>,
  save: PlayerSaveData,
  rng: () => number = Math.random,
): BattleStep {
  const isBoss = questionNumber % 5 === 0;
  let candidates = KANJI_QUESTIONS.filter((q) => !usedIds.has(q.id));
  if (candidates.length === 0) {
    usedIds.clear();
    candidates = [...KANJI_QUESTIONS];
  }

  // 中ボス時は3パーツ漢字またはにがて漢字を少し優先
  const preferred = isBoss
    ? candidates.filter(
        (q) =>
          q.slots.length === 3 ||
          (save.kanjiProgress[q.id]?.weakScore ?? 0) > 0,
      )
    : candidates;
  const pool = preferred.length > 0 ? preferred : candidates;
  const chosen = pool[Math.floor(rng() * pool.length)];
  usedIds.add(chosen.id);

  const speedMs = Math.max(4800, 8400 - (questionNumber - 1) * 90);
  const dmg = Math.min(24, 11 + Math.floor(questionNumber / 4));

  if (isBoss) {
    const bossIdx = Math.floor((questionNumber / 5 - 1) % ENDLESS_BOSSES.length);
    const bossInfo = ENDLESS_BOSSES[bossIdx];
    return {
      stepId: `endless-boss-${questionNumber}-${chosen.id}`,
      enemyName: `第${questionNumber}番 ${bossInfo.name}`,
      monster: bossInfo.monster,
      maxHp: 110 + questionNumber * 2,
      attackIntervalMs: Math.max(4800, speedMs - 400),
      attackDamage: Math.min(26, dmg + 3),
      isBoss: true,
      isRevenge: (save.kanjiProgress[chosen.id]?.weakScore ?? 0) > 0,
      questionIds: [chosen.id],
    };
  }

  const m = ENDLESS_MONSTERS[(questionNumber - 1) % ENDLESS_MONSTERS.length];
  return {
    stepId: `endless-${questionNumber}-${chosen.id}`,
    enemyName: `第${questionNumber}番 ${chosen.reading}`,
    monster: m,
    maxHp: 65 + Math.floor(questionNumber * 1.5),
    attackIntervalMs: speedMs,
    attackDamage: dmg,
    isBoss: false,
    isRevenge: (save.kanjiProgress[chosen.id]?.weakScore ?? 0) > 0,
    questionIds: [chosen.id],
  };
}

/**
 * にがて道場の問題キューを構築（weakScore > 0 を優先、最大8問）
 */
export function buildDojoQueue(
  save: PlayerSaveData,
  rng: () => number = Math.random,
): { steps: BattleStep[]; hasWeakKanji: boolean } {
  const weakList = KANJI_QUESTIONS.filter(
    (q) => (save.kanjiProgress[q.id]?.weakScore ?? 0) > 0,
  ).sort(
    (a, b) =>
      (save.kanjiProgress[b.id]?.weakScore ?? 0) -
      (save.kanjiProgress[a.id]?.weakScore ?? 0),
  );

  const hasWeakKanji = weakList.length > 0;
  const targetQuestions = hasWeakKanji
    ? weakList.slice(0, 8)
    : seededShuffle(KANJI_QUESTIONS, rng).slice(0, 6);

  const steps: BattleStep[] = targetQuestions.map((q, idx) => ({
    stepId: `dojo-${idx}-${q.id}`,
    enemyName: hasWeakKanji ? `にがての影・${q.reading}` : `修行の影・${q.reading}`,
    monster: hasWeakKanji ? 'revenge' : idx % 2 === 0 ? 'fox' : 'lantern',
    maxHp: 60,
    attackIntervalMs: 9500,
    attackDamage: 10,
    isBoss: false,
    isRevenge: hasWeakKanji,
    questionIds: [q.id],
  }));

  return { steps, hasWeakKanji };
}

export function generateP2PQuestionIds(seed: number, count = 25): string[] {
  const rng = createSeededRng(seed);
  const shuffled = seededShuffle(KANJI_QUESTIONS, rng);
  return shuffled.slice(0, Math.min(count, shuffled.length)).map((q) => q.id);
}

export function getKanjiRarity(progress?: KanjiProgress): KanjiRarity {
  if (!progress || progress.solvedCount < 1) return 'none';
  if (progress.solvedCount >= 10 && progress.noMissCount >= 1) return 'rainbow';
  if (progress.solvedCount >= 5) return 'gold';
  if (progress.solvedCount >= 3) return 'silver';
  return 'bronze';
}

export function calculateStageStars(
  playerHp: number,
  maxHp: number,
  totalMistakes: number,
): 1 | 2 | 3 {
  const ratio = playerHp / Math.max(1, maxHp);
  if (ratio >= 0.7 && totalMistakes <= 1) return 3;
  if (ratio >= 0.4 || totalMistakes <= 3) return 2;
  return 1;
}

export function getQuestionById(id: string): KanjiQuestion {
  return KANJI_QUESTION_MAP[id] ?? KANJI_QUESTIONS[0];
}
