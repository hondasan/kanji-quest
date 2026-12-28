import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BattleHud } from '../components/BattleHud';
import { EffectsLayer, type EffectPopup } from '../components/EffectsLayer';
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
  mode: 'solo' | 'dojo';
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

  // 初回マウント時にキュー確定
  const initialPlan = useMemo(() => {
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

  const steps: BattleStep[] = initialPlan.steps;
  const totalQuestions = useMemo(
    () => steps.reduce((acc, s) => acc + s.questionIds.length, 0),
    [steps],
  );

  const [stepIdx, setStepIdx] = useState(0);
  const [subIdx, setSubIdx] = useState(0);
  const [globalQIdx, setGlobalQIdx] = useState(0);

  const currentStep = steps[stepIdx] ?? steps[0];
  const currentQuestionId =
    currentStep?.questionIds[subIdx] ?? currentStep?.questionIds[0];
  const currentQuestion = getQuestionById(currentQuestionId);

  const [playerHp, setPlayerHp] = useState(PLAYER_MAX_HP);
  const [enemyHp, setEnemyHp] = useState(currentStep.maxHp);
  const [enemyState, setEnemyState] = useState<MonsterState>('idle');
  const [attackRatio, setAttackRatio] = useState(0); // 0..1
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

  const pushPopup = useCallback(
    (text: string, tone: EffectPopup['tone'], subtext?: string, topPercent = 30) => {
      const id = ++popupIdRef.current;
      setPopups((prev) => [...prev.slice(-3), { id, text, subtext, tone, topPercent }]);
      window.setTimeout(() => {
        setPopups((prev) => prev.filter((p) => p.id !== id));
      }, 1200);
    },
    [],
  );

  const triggerShake = useCallback(() => {
    setShake(true);
    window.setTimeout(() => setShake(false), 360);
  }, []);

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
    (outcome: 'win' | 'lose', finalPlayerHp: number, finalScore: number, finalMaxCombo: number, finalMistakes: number) => {
      if (finished) return;
      setFinished(true);
      setBusy(true);

      const stars =
        outcome === 'win' && mode === 'solo'
          ? calculateStageStars(finalPlayerHp, PLAYER_MAX_HP, finalMistakes)
          : undefined;

      const { next, newlyUnlockedBadges, revengeClearedKanji } =
        applyBattleResults(save, resultsRef.current, finalMaxCombo, {
          stageId: mode === 'solo' ? stageId : undefined,
          stageCleared: mode === 'solo' && outcome === 'win',
          stars,
          score: finalScore,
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
        results: [...resultsRef.current],
        newlyUnlockedBadges,
        revengeClearedKanji,
      });
    },
    [finished, mode, save, stageId, onUpdateSave, onFinish, initialPlan.title],
  );

  // 敵攻撃ゲージ進行（50ms精度）
  useEffect(() => {
    if (busy || finished) return;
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
          // 敵の攻撃発動！
          attackRatioRef.current = 0;
          setEnemyState('idle');
          sound.playMistake();
          triggerShake();
          setCombo(0);
          setPlayerHp((hp) => {
            const newHp = Math.max(0, hp - currentStep.attackDamage);
            pushPopup(`-${currentStep.attackDamage} HP`, 'rose', '敵の攻撃！', 22);
            if (newHp <= 0) {
              window.setTimeout(() => {
                finishBattle('lose', 0, score, maxCombo, totalMistakes);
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
    currentStep.attackIntervalMs,
    currentStep.attackDamage,
    triggerShake,
    pushPopup,
    finishBattle,
    score,
    maxCombo,
    totalMistakes,
  ]);

  const handleRequestPenaltyHint = useCallback(() => {
    if (hintShown) return;
    sound.playSelect();
    setHintShown(true);
    setHintIsFree(false);
    setUsedPenaltyHint(true);
    pushPopup('ヒント表示', 'cyan', 'スピードボーナス無効', 38);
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
    pushPopup('必殺！ダミー消去', 'gold', 'まちがい部品を2つ消した！', 34);
  }, [skillCharge, pushPopup]);

  const handleUseSkillFreeHint = useCallback(() => {
    if (skillCharge < 5 || hintShown) return;
    sound.playSkill();
    setSkillCharge(0);
    setHintShown(true);
    setHintIsFree(true);
    pushPopup('必殺！無料ヒント', 'gold', 'クリティカル維持！', 34);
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

    setCombo(nextCombo);
    setMaxCombo(nextMaxCombo);
    setSkillCharge((c) => Math.min(5, c + 1));
    setScore(nextScore);

    // 結果記録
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

    // 演出
    sound.playCombineSuccess(nextCombo);
    if (crit) sound.playCritical();
    setSlashTrigger((v) => v + 1);
    setShockwaveTrigger((v) => v + 1);
    triggerShake();

    if (wasRevenge && noMiss) {
      pushPopup('リベンジ克服！', 'purple', `「${currentQuestion.kanji}」を攻略！`, 11);
    } else if (crit) {
      pushPopup('SPEED CRITICAL!', 'gold', `${damage} ダメージ！`, 12);
    } else {
      pushPopup(`${damage} ダメージ！`, 'cyan', `+${gainedScore} pts`, 13);
    }

    // クリティカルなら敵ゲージ押し戻し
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

    window.setTimeout(() => {
      const isLastStep = stepIdx + 1 >= steps.length;
      if (isLastSubQuestion && isLastStep) {
        finishBattle('win', playerHp, nextScore, nextMaxCombo, totalMistakes);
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
    mistakesThisQ,
    currentQuestion,
    subIdx,
    enemyHp,
    stepIdx,
    steps,
    playerHp,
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
      pushPopup(`ミス！ -${MISTAKE_DAMAGE} HP`, 'rose', 'コンボリセット', 26);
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
          finishBattle('lose', 0, score, maxCombo, totalMistakes + 1);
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
    score,
    maxCombo,
    totalMistakes,
  ]);

  const hintText = hintShown
    ? `${currentQuestion.radical.name}：${currentQuestion.radical.meaning}`
    : null;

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
        />

        <BattleHud
          mode="solo"
          question={currentQuestion}
          questionIndex={globalQIdx}
          totalQuestions={totalQuestions}
          playerHp={playerHp}
          playerMaxHp={PLAYER_MAX_HP}
          combo={combo}
          hintText={hintText}
          hintIsFree={hintIsFree}
          muted={save.muted}
          onToggleMute={onToggleMute}
          onExit={onExit}
          stageLabel={initialPlan.title}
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
          disabled={busy || finished}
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
