import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BattleHud } from '../components/BattleHud';
import {
  EffectsLayer,
  type BossCutinData,
  type EffectPopup,
} from '../components/EffectsLayer';
import type { MonsterState } from '../components/MonsterAvatar';
import { PuzzleBoard } from '../components/PuzzleBoard';
import { STAGE_MAP } from '../data/stages';
import type {
  BattleSummary,
  PlayerSaveData,
  QuestionResultRecord,
  TrayPiece,
} from '../types/game';
import {
  buildDojoQueue,
  buildEndlessStep,
  buildStageQueue,
  buildTrayParts,
  calculateSoloDamage,
  calculateStageStars,
  getDummyCount,
  getQuestionById,
  isSpeedCritical,
  type BattleStep,
} from '../utils/gameLogic';
import { sound } from '../utils/sound';
import { applyBattleResults } from '../utils/storage';

interface SoloBattleScreenProps {
  mode: 'solo' | 'dojo' | 'endless';
  stageId?: string;
  save: PlayerSaveData;
  onUpdateSave: (next: PlayerSaveData) => void;
  onToggleMute: () => void;
  onFinish: (summary: BattleSummary) => void;
  onExit: () => void;
}

const PLAYER_MAX_HP = 100;
const MISTAKE_DAMAGE = 12;

export const SoloBattleScreen: React.FC<SoloBattleScreenProps> = ({
  mode,
  stageId,
  save,
  onUpdateSave,
  onToggleMute,
  onFinish,
  onExit,
}) => {
  const stage = stageId ? STAGE_MAP[stageId] : undefined;
  const endlessUsedRef = useRef<Set<string>>(new Set());

  const initialPlan = useMemo(() => {
    if (mode === 'endless') {
      const first = buildEndlessStep(1, endlessUsedRef.current, save);
      return {
        steps: [first],
        title: 'エンドレスサバイバル',
      };
    }
    if (mode === 'dojo') {
      return {
        steps: buildDojoQueue(save).steps,
        title: 'にがて道場',
      };
    }
    if (stage) {
      return {
        steps: buildStageQueue(stage, save),
        title: `${stage.numeral}ノ巻：${stage.title}`,
      };
    }
    return { steps: buildDojoQueue(save).steps, title: 'にがて道場' };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, stageId]);

  const [steps, setSteps] = useState<BattleStep[]>(initialPlan.steps);
  const totalQuestions = useMemo(
    () =>
      mode === 'endless'
        ? undefined
        : steps.reduce((acc, s) => acc + s.questionIds.length, 0),
    [mode, steps],
  );

  const [stepIdx, setStepIdx] = useState(0);
  const [subIdx, setSubIdx] = useState(0);
  const [globalQIdx, setGlobalQIdx] = useState(0);
  const [endlessCleared, setEndlessCleared] = useState(0);

  const currentStep = steps[stepIdx] ?? steps[0];
  const currentQuestionId =
    currentStep?.questionIds[subIdx] ?? currentStep?.questionIds[0];
  const currentQuestion = getQuestionById(currentQuestionId);

  const [playerHp, setPlayerHp] = useState(PLAYER_MAX_HP);
  const [enemyHp, setEnemyHp] = useState(currentStep.maxHp);
  const [enemyState, setEnemyState] = useState<MonsterState>('idle');
  const [attackRatio, setAttackRatio] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [skillCharge, setSkillCharge] = useState(0);
  const [score, setScore] = useState(0);
  const [shake, setShake] = useState(false);
  const [hintShown, setHintShown] = useState(false);
  const [hintIsFree, setHintIsFree] = useState(false);
  const [usedPenaltyHint, setUsedPenaltyHint] = useState(false);
  const [mistakesThisQ, setMistakesThisQ] = useState(0);
  const [totalMistakes, setTotalMistakes] = useState(0);
  const [busy, setBusy] = useState(false);
  const [finished, setFinished] = useState(false);
  const [bossCutin, setBossCutin] = useState<BossCutinData | null>(null);

  const [slashTrigger, setSlashTrigger] = useState(0);
  const [shockwaveTrigger, setShockwaveTrigger] = useState(0);
  const [popups, setPopups] = useState<EffectPopup[]>([]);

  const [trayPieces, setTrayPieces] = useState<TrayPiece[]>(() =>
    buildTrayParts(currentQuestion, getDummyCount(save.handicap)),
  );

  const resultsRef = useRef<QuestionResultRecord[]>([]);
  const questionStartRef = useRef<number>(Date.now());
  const attackRatioRef = useRef(0);
  const popupIdRef = useRef(0);
  const cutinShownForRef = useRef<Set<string>>(new Set());

  const pushPopup = useCallback(
    (text: string, tone: EffectPopup['tone'], subtext?: string, topPercent = 13) => {
      const id = ++popupIdRef.current;
      setPopups((prev) => [...prev.slice(-3), { id, text, subtext, tone, topPercent }]);
      window.setTimeout(() => {
        setPopups((prev) => prev.filter((p) => p.id !== id));
      }, 1150);
    },
    [],
  );

  const triggerShake = useCallback(() => {
    setShake(true);
    window.setTimeout(() => setShake(false), 360);
  }, []);

  // ボス登場カットイン演出
  useEffect(() => {
    if (
      currentStep.isBoss &&
      subIdx === 0 &&
      !cutinShownForRef.current.has(currentStep.stepId)
    ) {
      cutinShownForRef.current.add(currentStep.stepId);
      setBusy(true);
      sound.playOjama();
      setBossCutin({
        name: currentStep.enemyName,
        subtitle:
          mode === 'endless'
            ? '倒すとHPが20回復するぞ！'
            : `${currentStep.questionIds.length}問連続で撃破せよ！`,
        monster: currentStep.monster,
      });
      const t = window.setTimeout(() => {
        setBossCutin(null);
        setBusy(false);
        questionStartRef.current = Date.now();
      }, 1150);
      return () => window.clearTimeout(t);
    }
  }, [currentStep.isBoss, currentStep.stepId, currentStep.enemyName, currentStep.monster, currentStep.questionIds.length, subIdx, mode]);

  // 問題切替時の初期化
  useEffect(() => {
    setTrayPieces(buildTrayParts(currentQuestion, getDummyCount(save.handicap)));
    setHintShown(save.handicap.alwaysShowHint);
    setHintIsFree(save.handicap.alwaysShowHint);
    setUsedPenaltyHint(false);
    setMistakesThisQ(0);
    questionStartRef.current = Date.now();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentQuestion.id, stepIdx, subIdx]);

  const finishBattle = useCallback(
    (
      outcome: 'win' | 'lose',
      finalPlayerHp: number,
      finalScore: number,
      finalMaxCombo: number,
      finalMistakes: number,
      finalClearedCount: number,
    ) => {
      if (finished) return;
      setFinished(true);
      setBusy(true);

      const stars =
        outcome === 'win' && mode === 'solo'
          ? calculateStageStars(finalPlayerHp, PLAYER_MAX_HP, finalMistakes)
          : undefined;

      const { next, newlyUnlockedBadges, revengeClearedKanji, isNewBest } =
        applyBattleResults(save, resultsRef.current, finalMaxCombo, {
          stageId: mode === 'solo' ? stageId : undefined,
          stageCleared: mode === 'solo' && outcome === 'win',
          stars,
          score: finalScore,
          endlessCleared: mode === 'endless' ? finalClearedCount : undefined,
          endlessScore: mode === 'endless' ? finalScore : undefined,
        });

      onUpdateSave(next);
      if (outcome === 'win') sound.playVictory();
      else sound.playDefeat();

      onFinish({
        mode,
        outcome,
        title: initialPlan.title,
        score: finalScore,
        maxCombo: finalMaxCombo,
        stars,
        stageId: mode === 'solo' ? stageId : undefined,
        clearedCount: mode === 'endless' ? finalClearedCount : undefined,
        isNewBest: mode === 'endless' ? isNewBest : undefined,
        results: [...resultsRef.current],
        newlyUnlockedBadges,
        revengeClearedKanji,
      });
    },
    [finished, mode, save, stageId, onUpdateSave, onFinish, initialPlan.title],
  );

  // 敵攻撃ゲージ進行
  useEffect(() => {
    if (busy || finished || bossCutin) return;
    const intervalMs = 50;
    const stepRatio = intervalMs / currentStep.attackIntervalMs;

    const timer = window.setInterval(() => {
      setAttackRatio((prev) => {
        const next = prev + stepRatio;
        attackRatioRef.current = next;
        if (next >= 0.78) {
          setEnemyState((s) => (s === 'idle' ? 'charging' : s));
        }
        if (next >= 1) {
          attackRatioRef.current = 0;
          setEnemyState('idle');
          sound.playMistake();
          triggerShake();
          setCombo(0);
          setPlayerHp((hp) => {
            const newHp = Math.max(0, hp - currentStep.attackDamage);
            pushPopup(`-${currentStep.attackDamage} HP`, 'rose', '敵の攻撃！', 12);
            if (newHp <= 0) {
              window.setTimeout(() => {
                finishBattle(
                  mode === 'endless' ? 'win' : 'lose',
                  0,
                  score,
                  maxCombo,
                  totalMistakes,
                  endlessCleared,
                );
              }, 260);
            }
            return newHp;
          });
          return 0;
        }
        return next;
      });
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [
    busy,
    finished,
    bossCutin,
    currentStep.attackIntervalMs,
    currentStep.attackDamage,
    triggerShake,
    pushPopup,
    finishBattle,
    mode,
    score,
    maxCombo,
    totalMistakes,
    endlessCleared,
  ]);

  const handleRequestPenaltyHint = useCallback(() => {
    if (hintShown) return;
    sound.playSelect();
    setHintShown(true);
    setHintIsFree(false);
    setUsedPenaltyHint(true);
    pushPopup('ヒント表示', 'cyan', 'スピードボーナス無効', 16);
  }, [hintShown, pushPopup]);

  const handleUseSkillEliminateDummies = useCallback(() => {
    if (skillCharge < 5) return;
    sound.playSkill();
    setSkillCharge(0);
    setTrayPieces((prev) => {
      let removed = 0;
      return prev.map((piece) => {
        if (piece.isDummy && !piece.eliminated && removed < 2) {
          removed += 1;
          return { ...piece, eliminated: true };
        }
        return piece;
      });
    });
    pushPopup('必殺！ダミー消去', 'gold', '2つ消した！', 14);
  }, [skillCharge, pushPopup]);

  const handleUseSkillFreeHint = useCallback(() => {
    if (skillCharge < 5 || hintShown) return;
    sound.playSkill();
    setSkillCharge(0);
    setHintShown(true);
    setHintIsFree(true);
    pushPopup('必殺！無料ヒント', 'gold', 'クリティカル維持！', 14);
  }, [skillCharge, hintShown, pushPopup]);

  const handleSolved = useCallback(() => {
    const elapsedMs = Date.now() - questionStartRef.current;
    const nextCombo = combo + 1;
    const nextMaxCombo = Math.max(maxCombo, nextCombo);
    const crit = isSpeedCritical(attackRatioRef.current, usedPenaltyHint);
    const baseDamage = currentStep.isBoss
      ? Math.ceil(currentStep.maxHp / currentStep.questionIds.length)
      : currentStep.maxHp;
    const damage = calculateSoloDamage(baseDamage, nextCombo, crit);
    const gainedScore = Math.round((crit ? 180 : 120) * (1 + 0.1 * nextCombo));
    const nextScore = score + gainedScore;
    const nextCleared = mode === 'endless' ? endlessCleared + 1 : endlessCleared;

    setCombo(nextCombo);
    setMaxCombo(nextMaxCombo);
    setSkillCharge((c) => Math.min(5, c + 1));
    setScore(nextScore);
    if (mode === 'endless') setEndlessCleared(nextCleared);

    const wasRevenge = currentStep.isRevenge;
    const noMiss = mistakesThisQ === 0 && !usedPenaltyHint;
    resultsRef.current.push({
      questionId: currentQuestion.id,
      kanji: currentQuestion.kanji,
      solved: true,
      elapsedMs,
      mistakes: mistakesThisQ,
      usedPenaltyHint,
      wasRevenge,
      revengeCleared: wasRevenge && noMiss,
    });

    sound.playCombineSuccess(nextCombo);
    if (crit) sound.playCritical();
    setSlashTrigger((v) => v + 1);
    setShockwaveTrigger((v) => v + 1);
    triggerShake();

    if (wasRevenge && noMiss) {
      pushPopup('リベンジ克服！', 'purple', `「${currentQuestion.kanji}」撃破！`, 11);
    } else if (crit) {
      pushPopup('SPEED CRITICAL!', 'gold', `${damage} ダメージ！`, 11);
    } else {
      pushPopup(`${damage} ダメージ！`, 'cyan', `+${gainedScore} pts`, 12);
    }

    if (crit) {
      const pushed = Math.max(0, attackRatioRef.current - 0.25);
      attackRatioRef.current = pushed;
      setAttackRatio(pushed);
    }

    const isLastSubQuestion = subIdx + 1 >= currentStep.questionIds.length;
    const newEnemyHp = isLastSubQuestion ? 0 : Math.max(1, enemyHp - damage);
    setEnemyHp(newEnemyHp);
    setEnemyState(isLastSubQuestion ? 'defeated' : 'hit');
    setBusy(true);

    // エンドレスのボス撃破時は HP+20 回復
    let updatedPlayerHp = playerHp;
    if (mode === 'endless' && currentStep.isBoss && isLastSubQuestion) {
      updatedPlayerHp = Math.min(PLAYER_MAX_HP, playerHp + 20);
      setPlayerHp(updatedPlayerHp);
      pushPopup('HP +20 回復！', 'emerald', '中ボス撃破ボーナス', 18);
    }

    window.setTimeout(() => {
      if (mode === 'endless') {
        const nextStep = buildEndlessStep(
          nextCleared + 1,
          endlessUsedRef.current,
          save,
        );
        setSteps((prev) => [...prev, nextStep]);
        setStepIdx((i) => i + 1);
        setSubIdx(0);
        setEnemyHp(nextStep.maxHp);
        setGlobalQIdx((g) => g + 1);
        setEnemyState('idle');
        attackRatioRef.current = 0;
        setAttackRatio(0);
        setBusy(false);
        return;
      }

      const isLastStep = stepIdx + 1 >= steps.length;
      if (isLastSubQuestion && isLastStep) {
        finishBattle(
          'win',
          updatedPlayerHp,
          nextScore,
          nextMaxCombo,
          totalMistakes,
          nextCleared,
        );
        return;
      }

      if (isLastSubQuestion) {
        const nextStep = steps[stepIdx + 1];
        setStepIdx((i) => i + 1);
        setSubIdx(0);
        setEnemyHp(nextStep.maxHp);
      } else {
        setSubIdx((i) => i + 1);
      }
      setGlobalQIdx((g) => g + 1);
      setEnemyState('idle');
      attackRatioRef.current = 0;
      setAttackRatio(0);
      setBusy(false);
    }, isLastSubQuestion ? 560 : 380);
  }, [
    combo,
    maxCombo,
    usedPenaltyHint,
    currentStep,
    score,
    mode,
    endlessCleared,
    mistakesThisQ,
    currentQuestion,
    subIdx,
    enemyHp,
    playerHp,
    save,
    stepIdx,
    steps,
    totalMistakes,
    triggerShake,
    pushPopup,
    finishBattle,
  ]);

  const handleMistake = useCallback(() => {
    setCombo(0);
    setMistakesThisQ((m) => m + 1);
    setTotalMistakes((m) => m + 1);
    triggerShake();

    setPlayerHp((hp) => {
      const nextHp = Math.max(0, hp - MISTAKE_DAMAGE);
      pushPopup(`ミス！ -${MISTAKE_DAMAGE} HP`, 'rose', 'コンボリセット', 14);
      if (nextHp <= 0) {
        resultsRef.current.push({
          questionId: currentQuestion.id,
          kanji: currentQuestion.kanji,
          solved: false,
          elapsedMs: Date.now() - questionStartRef.current,
          mistakes: mistakesThisQ + 1,
          usedPenaltyHint,
          wasRevenge: currentStep.isRevenge,
        });
        window.setTimeout(() => {
          finishBattle(
            mode === 'endless' ? 'win' : 'lose',
            0,
            score,
            maxCombo,
            totalMistakes + 1,
            endlessCleared,
          );
        }, 420);
      }
      return nextHp;
    });
  }, [
    triggerShake,
    pushPopup,
    currentQuestion,
    mistakesThisQ,
    usedPenaltyHint,
    currentStep.isRevenge,
    finishBattle,
    mode,
    score,
    maxCombo,
    totalMistakes,
    endlessCleared,
  ]);

  // エンドレス途中でやめる時は記録を保存してリザルトへ
  const handleExit = useCallback(() => {
    if (mode === 'endless' && endlessCleared > 0) {
      finishBattle('win', playerHp, score, maxCombo, totalMistakes, endlessCleared);
      return;
    }
    onExit();
  }, [mode, endlessCleared, finishBattle, playerHp, score, maxCombo, totalMistakes, onExit]);

  return (
    <div
      className={`h-[100dvh] w-full overflow-hidden touch-none select-none bg-washi-dark ${
        shake ? 'animate-screen-shake' : ''
      }`}
    >
      <div className="relative max-w-lg mx-auto h-full flex flex-col">
        <EffectsLayer
          slashTrigger={slashTrigger}
          shockwaveTrigger={shockwaveTrigger}
          popups={popups}
          combo={combo}
          bossCutin={bossCutin}
        />

        <BattleHud
          mode={mode === 'endless' ? 'endless' : 'solo'}
          questionIndex={globalQIdx}
          totalQuestions={totalQuestions}
          playerHp={playerHp}
          playerMaxHp={PLAYER_MAX_HP}
          combo={combo}
          muted={save.muted}
          onToggleMute={onToggleMute}
          onExit={handleExit}
          stageLabel={initialPlan.title}
          endlessCleared={endlessCleared}
          enemyName={currentStep.enemyName}
          enemyMonster={currentStep.monster}
          enemyState={enemyState}
          enemyHp={enemyHp}
          enemyMaxHp={currentStep.maxHp}
          enemyAttackRatio={attackRatio}
          isBoss={currentStep.isBoss}
          isRevenge={currentStep.isRevenge}
        />

        <PuzzleBoard
          question={currentQuestion}
          trayPieces={trayPieces}
          combo={combo}
          skillCharge={skillCharge}
          hintShown={hintShown}
          hintIsFree={hintIsFree}
          disabled={busy || finished || Boolean(bossCutin)}
          onRequestPenaltyHint={handleRequestPenaltyHint}
          onUseSkillEliminateDummies={handleUseSkillEliminateDummies}
          onUseSkillFreeHint={handleUseSkillFreeHint}
          onSolved={handleSolved}
          onMistake={handleMistake}
        />
      </div>
    </div>
  );
};
