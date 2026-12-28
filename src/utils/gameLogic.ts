import { KANJI_QUESTION_MAP, KANJI_QUESTIONS } from '../data/kanjiQuestions';
import type {
  HandicapConfig,
  KanjiProgress,
  KanjiQuestion,
  KanjiRarity,
  MonsterKind,
  PlayerSaveData,
  StageDefinition,
  TrayPiece,
} from '../types/game';

/**
 * 決定論的PRNG（Mulberry32）
 * P2P対戦で同一シードから問題配列・トレイ並び・シャッフルを一致させる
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

/**
 * ソロダメージ計算
 */
export function calculateSoloDamage(
  baseDamage: number,
  combo: number,
  critical: boolean,
): number {
  const mult = getComboMultiplier(combo);
  const critMult = critical ? 1.5 : 1;
  return Math.round(baseDamage * mult * critMult);
}

/**
 * P2P HPバトルダメージ計算（基本15 × コンボ倍率）
 */
export function calculateP2PDamage(combo: number): number {
  return Math.round(15 * getComboMultiplier(combo));
}

/**
 * P2P ガード成功時のダメージ半減
 */
export function calculateGuardedDamage(rawDamage: number): number {
  return Math.max(1, Math.ceil(rawDamage / 2));
}

/**
 * 同時正解レースの決定論的解決
 * 経過msが小さい側が先攻、大きい側がガード成功（同値なら host 先攻）
 */
export function resolveSimultaneousSolve(
  hostElapsedMs: number,
  guestElapsedMs: number,
): { attacker: 'host' | 'guest'; defender: 'host' | 'guest' } {
  if (hostElapsedMs <= guestElapsedMs) {
    return { attacker: 'host', defender: 'guest' };
  }
  return { attacker: 'guest', defender: 'host' };
}

/**
 * トレイ表示用のダミーパーツ数をハンデ＆おじゃまから算出
 */
export function getDummyCount(handicap: HandicapConfig, extraDummy = 0): number {
  const base = handicap.dummyMode === 'few' ? 2 : 3;
  return Math.min(4, base + extraDummy);
}

/**
 * トレイ部品リスト生成（正解パーツ＋ダミーパーツ）
 */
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

  const uniqueDummies = Array.from(
    new Set(question.dummies.filter((d) => !question.slots.includes(d))),
  );
  const chosenDummies = uniqueDummies.slice(0, Math.min(dummyCount, uniqueDummies.length));

  // おじゃま追加などで登録ダミーが足りない場合は別問題の類似パーツから補充
  if (chosenDummies.length < dummyCount) {
    const usedSet = new Set([...question.slots, ...chosenDummies]);
    const fallbackPool = seededShuffle(
      KANJI_QUESTIONS.flatMap((q) => q.dummies),
      rng,
    );
    for (const candidate of fallbackPool) {
      if (chosenDummies.length >= dummyCount) break;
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
 * ソロステージの問題キューを構築
 * ザコ敵枠で25%の確率でにがて漢字（weakScore > 0）を「リベンジ敵」として割り込み出題
 */
export function buildStageQueue(
  stage: StageDefinition,
  save: PlayerSaveData,
  rng: () => number = Math.random,
): BattleStep[] {
  const weakCandidates = KANJI_QUESTIONS.filter(
    (q) => (save.kanjiProgress[q.id]?.weakScore ?? 0) > 0,
  ).sort(
    (a, b) =>
      (save.kanjiProgress[b.id]?.weakScore ?? 0) -
      (save.kanjiProgress[a.id]?.weakScore ?? 0),
  );

  const usedInStage = new Set<string>([
    ...stage.enemies.map((e) => e.questionId),
    ...stage.boss.questionIds,
  ]);

  const revengePool = weakCandidates.filter((q) => !usedInStage.has(q.id));
  const usedRevenge = new Set<string>();

  const steps: BattleStep[] = stage.enemies.map((enemy, idx) => {
    const rollRevenge = rng() < 0.25 && revengePool.length > 0;
    let questionId = enemy.questionId;
    let isRevenge = false;
    let name = enemy.name;
    let monster: MonsterKind = enemy.monster;

    if (rollRevenge) {
      const nextWeak = revengePool.find((q) => !usedRevenge.has(q.id));
      if (nextWeak) {
        questionId = nextWeak.id;
        usedRevenge.add(nextWeak.id);
        isRevenge = true;
        name = 'リベンジ紫炎霊';
        monster = 'revenge';
      }
    } else if ((save.kanjiProgress[enemy.questionId]?.weakScore ?? 0) > 0) {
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
    isRevenge: stage.boss.questionIds.some(
      (id) => (save.kanjiProgress[id]?.weakScore ?? 0) > 0,
    ),
    questionIds: [...stage.boss.questionIds],
  });

  return steps;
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
    ? weakList.slice(0, 6)
    : seededShuffle(KANJI_QUESTIONS, rng).slice(0, 5);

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

/**
 * P2P対戦用の問題ID配列をシード値から生成
 */
export function generateP2PQuestionIds(seed: number, count = 20): string[] {
  const rng = createSeededRng(seed);
  const shuffled = seededShuffle(KANJI_QUESTIONS, rng);
  return shuffled.slice(0, Math.min(count, shuffled.length)).map((q) => q.id);
}

/**
 * 図鑑カードのレアリティ算出
 * 1回: 銅 / 3回: 銀 / 5回: 金 / 10回かつノーミス達成: 虹ホロ
 */
export function getKanjiRarity(progress?: KanjiProgress): KanjiRarity {
  if (!progress || progress.solvedCount < 1) return 'none';
  if (progress.solvedCount >= 10 && progress.noMissCount >= 1) return 'rainbow';
  if (progress.solvedCount >= 5) return 'gold';
  if (progress.solvedCount >= 3) return 'silver';
  return 'bronze';
}

/**
 * ステージクリア時の星評価（★1〜3）
 */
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
