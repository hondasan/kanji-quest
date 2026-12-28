import React, { useCallback, useEffect, useRef, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { BattleHud } from '../components/BattleHud';
import { EffectsLayer, type EffectPopup } from '../components/EffectsLayer';
import { PuzzleBoard } from '../components/PuzzleBoard';
import type {
  BattleSummary,
  HandicapConfig,
  P2PMessage,
  P2PMode,
  P2PRole,
  PlayerSaveData,
  QuestionResultRecord,
  TrayPiece,
} from '../types/game';
import { rollChestReward } from '../data/progression';
import {
  buildTrayParts,
  calculateGuardedDamage,
  calculateP2PDamage,
  createSeededRng,
  getDummyCount,
  getQuestionById,
  resolveSimultaneousSolve,
  seededShuffle,
} from '../utils/gameLogic';
import type { P2PClient } from '../utils/p2p';
import { sound } from '../utils/sound';
import { applyBattleResults } from '../utils/storage';

interface P2PBattleScreenProps {
  client: P2PClient;
  role: P2PRole;
  mode: P2PMode;
  roomCode: string;
  seed: number;
  questionIds: string[];
  playerName: string;
  opponentName: string;
  playerHandicap: HandicapConfig;
  opponentHandicap: HandicapConfig;
  save: PlayerSaveData;
  onUpdateSave: (next: PlayerSaveData) => void;
  onToggleMute: () => void;
  onFinish: (summary: BattleSummary) => void;
  onExit: () => void;
}

const BASE_HP = 100;
const GUARD_WINDOW_MS = 2000;
const SCORE_ATTACK_SECONDS = 90;

export const P2PBattleScreen: React.FC<P2PBattleScreenProps> = ({
  client,
  role,
  mode,
  seed,
  questionIds,
  opponentName,
  playerHandicap,
  opponentHandicap,
  save,
  onUpdateSave,
  onToggleMute,
  onFinish,
  onExit,
}) => {
  const playerMaxHp = Math.round(BASE_HP * playerHandicap.hpMultiplier);
  const opponentMaxHp = Math.round(BASE_HP * opponentHandicap.hpMultiplier);

  const [questionIdx, setQuestionIdx] = useState(0);
  const currentQuestion = getQuestionById(
    questionIds[questionIdx % questionIds.length],
  );

  const [playerHp, setPlayerHp] = useState(playerMaxHp);
  const [opponentHp, setOpponentHp] = useState(opponentMaxHp);
  const [playerScore, setPlayerScore] = useState(0);
  const [opponentScore, setOpponentScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [skillCharge, setSkillCharge] = useState(0);
  const [timeRemainingSec, setTimeRemainingSec] = useState(SCORE_ATTACK_SECONDS);

  const [opponentFilledSlots, setOpponentFilledSlots] = useState(0);
  const [opponentTotalSlots, setOpponentTotalSlots] = useState(
    currentQuestion.slots.length,
  );

  const [guardRemainingMs, setGuardRemainingMs] = useState(0);
  const [waitingOpponent, setWaitingOpponent] = useState(false);
  const [hintShown, setHintShown] = useState(playerHandicap.alwaysShowHint);
  const [hintIsFree, setHintIsFree] = useState(playerHandicap.alwaysShowHint);
  const [usedPenaltyHint, setUsedPenaltyHint] = useState(false);
  const [mistakesThisQ, setMistakesThisQ] = useState(0);
  const [nextOjama, setNextOjama] = useState<'add_dummy' | 'shuffle' | null>(null);
  const [shake, setShake] = useState(false);
  const [disconnectedMsg, setDisconnectedMsg] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);

  const [slashTrigger, setSlashTrigger] = useState(0);
  const [shockwaveTrigger, setShockwaveTrigger] = useState(0);
  const [popups, setPopups] = useState<EffectPopup[]>([]);

  const [trayPieces, setTrayPieces] = useState<TrayPiece[]>(() =>
    buildTrayParts(
      currentQuestion,
      getDummyCount(playerHandicap),
      createSeededRng(seed + 1),
    ),
  );

  const resultsRef = useRef<QuestionResultRecord[]>([]);
  const questionStartRef = useRef<number>(Date.now());
  const mySolveRef = useRef<{
    questionIndex: number;
    elapsedMs: number;
    damage: number;
    ojama?: 'add_dummy' | 'shuffle';
  } | null>(null);
  const oppSolveRef = useRef<{
    questionIndex: number;
    elapsedMs: number;
    damage: number;
    ojama?: 'add_dummy' | 'shuffle';
  } | null>(null);
  const guardTimerRef = useRef<number | null>(null);
  const guardTickRef = useRef<number | null>(null);
  const roundAdvanceRef = useRef<number | null>(null);
  const roundSettledRef = useRef<number>(-1);
  const popupIdRef = useRef(0);
  const playerHpRef = useRef(playerHp);
  const opponentHpRef = useRef(opponentHp);
  const playerScoreRef = useRef(playerScore);
  const opponentScoreRef = useRef(opponentScore);
  const comboRef = useRef(combo);
  const maxComboRef = useRef(maxCombo);
  const questionIdxRef = useRef(questionIdx);
  const finishedRef = useRef(finished);

  playerHpRef.current = playerHp;
  opponentHpRef.current = opponentHp;
  playerScoreRef.current = playerScore;
  opponentScoreRef.current = opponentScore;
  comboRef.current = combo;
  maxComboRef.current = maxCombo;
  questionIdxRef.current = questionIdx;
  finishedRef.current = finished;

  const pushPopup = useCallback(
    (text: string, tone: EffectPopup['tone'], subtext?: string, topPercent = 30) => {
      const id = ++popupIdRef.current;
      setPopups((prev) => [...prev.slice(-3), { id, text, subtext, tone, topPercent }]);
      window.setTimeout(() => {
        setPopups((prev) => prev.filter((p) => p.id !== id));
      }, 1250);
    },
    [],
  );

  const triggerShake = useCallback(() => {
    setShake(true);
    window.setTimeout(() => setShake(false), 360);
  }, []);

  const clearGuardTimers = useCallback(() => {
    if (guardTimerRef.current !== null) {
      window.clearTimeout(guardTimerRef.current);
      guardTimerRef.current = null;
    }
    if (guardTickRef.current !== null) {
      window.clearInterval(guardTickRef.current);
      guardTickRef.current = null;
    }
    setGuardRemainingMs(0);
  }, []);

  useEffect(
    () => () => {
      clearGuardTimers();
      if (roundAdvanceRef.current !== null) {
        window.clearTimeout(roundAdvanceRef.current);
      }
    },
    [clearGuardTimers],
  );

  // 問題切替時のトレイ生成＆おじゃま適用
  useEffect(() => {
    const q = getQuestionById(questionIds[questionIdx % questionIds.length]);
    const extraDummy = nextOjama === 'add_dummy' ? 1 : 0;
    const rng = createSeededRng(seed + questionIdx * 31 + 7);
    setTrayPieces(buildTrayParts(q, getDummyCount(playerHandicap, extraDummy), rng));
    setHintShown(playerHandicap.alwaysShowHint);
    setHintIsFree(playerHandicap.alwaysShowHint);
    setUsedPenaltyHint(false);
    setMistakesThisQ(0);
    setOpponentFilledSlots(0);
    setOpponentTotalSlots(q.slots.length);
    setWaitingOpponent(false);
    mySolveRef.current = null;
    oppSolveRef.current = null;
    questionStartRef.current = Date.now();

    if (nextOjama === 'add_dummy') {
      sound.playOjama();
      pushPopup('おじゃま！', 'purple', 'ダミーパーツ +1', 35);
      setNextOjama(null);
    } else if (nextOjama === 'shuffle') {
      sound.playOjama();
      pushPopup('おじゃま！', 'purple', '2.5秒後にシャッフル', 35);
      setNextOjama(null);
      const t = window.setTimeout(() => {
        setTrayPieces((prev) => seededShuffle(prev, Math.random));
      }, 2500);
      return () => window.clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questionIdx]);

  const concludeMatch = useCallback(
    (outcome: 'win' | 'lose' | 'draw', myScore: number, oppScore: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      setFinished(true);
      clearGuardTimers();

      const applied = applyBattleResults(save, resultsRef.current, maxComboRef.current, {
        p2pOutcome: outcome,
      });
      onUpdateSave(applied.next);

      if (outcome === 'win') sound.playVictory();
      else if (outcome === 'lose') sound.playDefeat();

      const chestReward =
        outcome === 'win' ? rollChestReward(true) : undefined;

      onFinish({
        mode: mode === 'hp' ? 'p2p-hp' : 'p2p-score',
        outcome,
        title: mode === 'hp' ? 'P2P HPバトル' : 'P2P 90秒スコアアタック',
        score: myScore,
        opponentScore: oppScore,
        opponentName,
        maxCombo: maxComboRef.current,
        results: [...resultsRef.current],
        newlyUnlockedBadges: applied.newlyUnlockedBadges,
        revengeClearedKanji: applied.revengeClearedKanji,
        gainedExp: applied.gainedExp,
        gainedKoban: applied.gainedKoban,
        prevExp: applied.prevExp,
        newExp: applied.newExp,
        prevLevel: applied.prevLevel,
        newLevel: applied.newLevel,
        newlyUnlockedSlashes: applied.newlyUnlockedSlashes,
        evolvedCards: applied.evolvedCards,
        chestReward,
        feverTriggers: 0,
      });
    },
    [clearGuardTimers, save, onUpdateSave, onFinish, mode, opponentName],
  );

  // HPバトル：ラウンド終了→次ラウンド遷移
  const scheduleNextRound = useCallback(
    (roundIdx: number, nextMyHp: number, nextOppHp: number) => {
      if (roundSettledRef.current === roundIdx || finishedRef.current) return;
      roundSettledRef.current = roundIdx;
      clearGuardTimers();

      if (nextMyHp <= 0 || nextOppHp <= 0) {
        const winner: 'host' | 'guest' | 'draw' =
          nextMyHp <= 0 && nextOppHp <= 0
            ? 'draw'
            : nextOppHp <= 0
              ? role
              : role === 'host'
                ? 'guest'
                : 'host';
        client.send({
          type: 'FINISH',
          winner,
          score: playerScoreRef.current,
        });
        const outcome: 'win' | 'lose' | 'draw' =
          winner === 'draw' ? 'draw' : winner === role ? 'win' : 'lose';
        window.setTimeout(() => {
          concludeMatch(outcome, playerScoreRef.current, opponentScoreRef.current);
        }, 420);
        return;
      }

      roundAdvanceRef.current = window.setTimeout(() => {
        setQuestionIdx((i) => i + 1);
      }, 650);
    },
    [clearGuardTimers, role, client, concludeMatch],
  );

  // 後攻の2秒ガード猶予を開始
  const startGuardWindow = useCallback(
    (roundIdx: number, incomingDamage: number, ojama?: 'add_dummy' | 'shuffle') => {
      if (guardTimerRef.current !== null || finishedRef.current) return;
      const deadline = Date.now() + GUARD_WINDOW_MS;
      setGuardRemainingMs(GUARD_WINDOW_MS);
      sound.playOjama();
      pushPopup('相手が先攻！', 'rose', '2秒以内に完成させてガード！', 22);

      guardTickRef.current = window.setInterval(() => {
        const rem = Math.max(0, deadline - Date.now());
        setGuardRemainingMs(rem);
      }, 50);

      guardTimerRef.current = window.setTimeout(() => {
        clearGuardTimers();
        if (roundSettledRef.current === roundIdx || finishedRef.current) return;
        // ガード失敗：フルダメージ＆コンボリセット＆weakScore加算
        const nextMyHp = Math.max(0, playerHpRef.current - incomingDamage);
        setPlayerHp(nextMyHp);
        setCombo(0);
        triggerShake();
        sound.playMistake();
        pushPopup(`-${incomingDamage} HP`, 'rose', 'ガード失敗…', 20);
        if (ojama) setNextOjama(ojama);

        const q = getQuestionById(questionIds[roundIdx % questionIds.length]);
        resultsRef.current.push({
          questionId: q.id,
          kanji: q.kanji,
          solved: false,
          elapsedMs: Date.now() - questionStartRef.current,
          mistakes: mistakesThisQ,
          usedPenaltyHint,
          guardFailed: true,
        });

        scheduleNextRound(roundIdx, nextMyHp, opponentHpRef.current);
      }, GUARD_WINDOW_MS);
    },
    [
      clearGuardTimers,
      pushPopup,
      triggerShake,
      questionIds,
      mistakesThisQ,
      usedPenaltyHint,
      scheduleNextRound,
    ],
  );

  // P2P受信ハンドラ
  useEffect(() => {
    client.setCallbacks({
      onPhaseChange: (phase, detail) => {
        if (phase === 'disconnected' || phase === 'error') {
          setDisconnectedMsg(detail || 'あいてとの通信が切断されました');
        }
      },
      onMessage: (msg: P2PMessage) => {
        if (finishedRef.current) return;

        if (msg.type === 'PROGRESS') {
          setOpponentFilledSlots(msg.filledSlots);
          setOpponentTotalSlots(msg.totalSlots);
          return;
        }

        if (msg.type === 'MISTAKE') {
          setOpponentFilledSlots(0);
          return;
        }

        if (msg.type === 'SOLVED') {
          if (mode === 'score') {
            setOpponentScore(msg.score ?? opponentScoreRef.current + 120);
            return;
          }

          // HPバトル同期ラウンド処理
          if (msg.questionIndex !== questionIdxRef.current) return;
          oppSolveRef.current = {
            questionIndex: msg.questionIndex,
            elapsedMs: msg.elapsedMs,
            damage: msg.damage,
            ojama: msg.ojama,
          };

          // 同時正解レース判定
          if (mySolveRef.current?.questionIndex === msg.questionIndex) {
            const myElapsed = mySolveRef.current.elapsedMs;
            const oppElapsed = msg.elapsedMs;
            const hostElapsed = role === 'host' ? myElapsed : oppElapsed;
            const guestElapsed = role === 'host' ? oppElapsed : myElapsed;
            const resolved = resolveSimultaneousSolve(hostElapsed, guestElapsed);

            if (resolved.attacker === role) {
              // 自分が先攻！相手がガード成功
              const reduced = calculateGuardedDamage(mySolveRef.current.damage);
              const nextOppHp = Math.max(0, opponentHpRef.current - reduced);
              setOpponentHp(nextOppHp);
              pushPopup(`GUARDED! -${reduced}`, 'cyan', '相手がガードに成功', 22);
              scheduleNextRound(msg.questionIndex, playerHpRef.current, nextOppHp);
            } else {
              // 相手が先攻！自分がガード成功
              const reduced = calculateGuardedDamage(msg.damage);
              const nextMyHp = Math.max(0, playerHpRef.current - reduced);
              setPlayerHp(nextMyHp);
              sound.playGuard();
              pushPopup('GUARD!', 'emerald', `ダメージ半減 -${reduced}`, 22);
              if (msg.ojama) setNextOjama(msg.ojama);
              scheduleNextRound(msg.questionIndex, nextMyHp, opponentHpRef.current);
            }
            return;
          }

          // 相手が先に解いた → 2秒ガード猶予へ
          startGuardWindow(msg.questionIndex, msg.damage, msg.ojama);
          return;
        }

        if (msg.type === 'GUARDED') {
          if (mode !== 'hp' || msg.questionIndex !== questionIdxRef.current) return;
          clearGuardTimers();
          const nextOppHp = Math.max(0, opponentHpRef.current - msg.reducedDamage);
          setOpponentHp(nextOppHp);
          pushPopup(
            `相手がガード！ -${msg.reducedDamage}`,
            'cyan',
            'ダメージ半減',
            22,
          );
          scheduleNextRound(msg.questionIndex, playerHpRef.current, nextOppHp);
          return;
        }

        if (msg.type === 'FINISH') {
          const outcome: 'win' | 'lose' | 'draw' =
            msg.winner === 'draw' ? 'draw' : msg.winner === role ? 'win' : 'lose';
          concludeMatch(outcome, playerScoreRef.current, msg.score);
        }
      },
    });
  }, [
    client,
    mode,
    role,
    pushPopup,
    scheduleNextRound,
    startGuardWindow,
    clearGuardTimers,
    concludeMatch,
  ]);

  // 90秒スコアアタックタイマー
  useEffect(() => {
    if (mode !== 'score' || finished) return;
    const timer = window.setInterval(() => {
      setTimeRemainingSec((sec) => {
        if (sec <= 1) {
          window.clearInterval(timer);
          const myS = playerScoreRef.current;
          const oppS = opponentScoreRef.current;
          const outcome: 'win' | 'lose' | 'draw' =
            myS > oppS ? 'win' : myS < oppS ? 'lose' : 'draw';
          const winner: 'host' | 'guest' | 'draw' =
            outcome === 'draw'
              ? 'draw'
              : outcome === 'win'
                ? role
                : role === 'host'
                  ? 'guest'
                  : 'host';
          client.send({ type: 'FINISH', winner, score: myS });
          concludeMatch(outcome, myS, oppS);
          return 0;
        }
        return sec - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [mode, finished, role, client, concludeMatch]);

  const handleSolved = useCallback(() => {
    const elapsedMs = Date.now() - questionStartRef.current;
    const nextCombo = comboRef.current + 1;
    const nextMaxCombo = Math.max(maxComboRef.current, nextCombo);
    const dmg = calculateP2PDamage(nextCombo);
    const gainedScore = Math.round(120 * (1 + 0.1 * nextCombo));
    const nextScore = playerScoreRef.current + gainedScore;

    setCombo(nextCombo);
    setMaxCombo(nextMaxCombo);
    setSkillCharge((c) => Math.min(5, c + 1));
    setPlayerScore(nextScore);

    resultsRef.current.push({
      questionId: currentQuestion.id,
      kanji: currentQuestion.kanji,
      solved: true,
      elapsedMs,
      mistakes: mistakesThisQ,
      usedPenaltyHint,
    });

    sound.playCombineSuccess(nextCombo);
    setSlashTrigger((v) => v + 1);
    setShockwaveTrigger((v) => v + 1);
    triggerShake();

    if (mode === 'score') {
      client.send({
        type: 'SOLVED',
        questionIndex: questionIdx,
        elapsedMs,
        combo: nextCombo,
        damage: dmg,
        score: nextScore,
      });
      pushPopup(`+${gainedScore} pts`, 'gold', `${nextCombo}コンボ！`, 24);
      setQuestionIdx((i) => i + 1);
      return;
    }

    // HPバトル：相手が先に解いていた場合はガード成功！
    if (oppSolveRef.current?.questionIndex === questionIdx) {
      clearGuardTimers();
      const reduced = calculateGuardedDamage(oppSolveRef.current.damage);
      const nextMyHp = Math.max(0, playerHpRef.current - reduced);
      setPlayerHp(nextMyHp);
      sound.playGuard();
      client.send({
        type: 'GUARDED',
        questionIndex: questionIdx,
        reducedDamage: reduced,
      });
      pushPopup('GUARD! ダメージ半減', 'emerald', `-${reduced} HP / コンボ維持`, 22);
      if (oppSolveRef.current.ojama) {
        setNextOjama(oppSolveRef.current.ojama);
      }
      scheduleNextRound(questionIdx, nextMyHp, opponentHpRef.current);
      return;
    }

    // 自分が先攻！おじゃまを送って相手の2秒ガード判定待ち
    const ojama: 'add_dummy' | 'shuffle' =
      Math.random() < 0.5 ? 'add_dummy' : 'shuffle';
    mySolveRef.current = {
      questionIndex: questionIdx,
      elapsedMs,
      damage: dmg,
      ojama,
    };
    setWaitingOpponent(true);

    client.send({
      type: 'SOLVED',
      questionIndex: questionIdx,
      elapsedMs,
      combo: nextCombo,
      damage: dmg,
      ojama,
      score: nextScore,
    });
    pushPopup(
      '先攻！',
      'gold',
      `おじゃま送信(${ojama === 'add_dummy' ? 'ダミー+1' : 'シャッフル'})`,
      22,
    );

    // 相手が2.35秒以内に GUARDED を返さなければローカルでもフルダメージ確定
    guardTimerRef.current = window.setTimeout(() => {
      if (roundSettledRef.current === questionIdx || finishedRef.current) return;
      const nextOppHp = Math.max(0, opponentHpRef.current - dmg);
      setOpponentHp(nextOppHp);
      pushPopup(`HIT! -${dmg} HP`, 'gold', '相手ガード失敗！', 22);
      scheduleNextRound(questionIdx, playerHpRef.current, nextOppHp);
    }, GUARD_WINDOW_MS + 350);
  }, [
    currentQuestion,
    mistakesThisQ,
    usedPenaltyHint,
    mode,
    questionIdx,
    client,
    pushPopup,
    triggerShake,
    clearGuardTimers,
    scheduleNextRound,
  ]);

  const handleMistake = useCallback(() => {
    setCombo(0);
    setMistakesThisQ((m) => m + 1);
    triggerShake();
    client.send({ type: 'MISTAKE', questionIndex: questionIdx });
    pushPopup('ミス！', 'rose', 'コンボリセット', 26);
  }, [client, questionIdx, triggerShake, pushPopup]);

  const handleSlotsChange = useCallback(
    (filled: number, total: number) => {
      client.send({
        type: 'PROGRESS',
        questionIndex: questionIdxRef.current,
        filledSlots: filled,
        totalSlots: total,
      });
    },
    [client],
  );

  const handleRequestPenaltyHint = useCallback(() => {
    if (hintShown) return;
    sound.playSelect();
    setHintShown(true);
    setHintIsFree(false);
    setUsedPenaltyHint(true);
  }, [hintShown]);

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
    pushPopup('必殺！ダミー消去', 'gold', '2つ消去！', 34);
  }, [skillCharge, pushPopup]);

  const handleUseSkillFreeHint = useCallback(() => {
    if (skillCharge < 5 || hintShown) return;
    sound.playSkill();
    setSkillCharge(0);
    setHintShown(true);
    setHintIsFree(true);
    pushPopup('必殺！無料ヒント', 'gold', 'ノーペナルティ！', 34);
  }, [skillCharge, hintShown, pushPopup]);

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
          slashStyle={save.equippedSlash}
        />

        <BattleHud
          mode={mode === 'hp' ? 'p2p-hp' : 'p2p-score'}
          questionIndex={questionIdx}
          playerHp={playerHp}
          playerMaxHp={playerMaxHp}
          combo={combo}
          muted={save.muted}
          onToggleMute={onToggleMute}
          onExit={onExit}
          opponentName={opponentName}
          opponentHp={opponentHp}
          opponentMaxHp={opponentMaxHp}
          opponentFilledSlots={opponentFilledSlots}
          opponentTotalSlots={opponentTotalSlots}
          opponentScore={opponentScore}
          playerScore={playerScore}
          timeRemainingSec={mode === 'score' ? timeRemainingSec : undefined}
          guardRemainingMs={guardRemainingMs}
          waitingOpponent={waitingOpponent}
        />

        <PuzzleBoard
          question={currentQuestion}
          trayPieces={trayPieces}
          combo={combo}
          skillCharge={skillCharge}
          hintShown={hintShown}
          hintIsFree={hintIsFree}
          disabled={waitingOpponent || finished || Boolean(disconnectedMsg)}
          onRequestPenaltyHint={handleRequestPenaltyHint}
          onUseSkillEliminateDummies={handleUseSkillEliminateDummies}
          onUseSkillFreeHint={handleUseSkillFreeHint}
          onSolved={handleSolved}
          onMistake={handleMistake}
          onSlotsChange={handleSlotsChange}
        />

        {disconnectedMsg && (
          <div className="absolute inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-5">
            <div className="rounded-2xl bg-[#181e30] border-2 border-rose-400 p-5 text-center max-w-xs w-full">
              <WifiOff className="w-10 h-10 text-rose-400 mx-auto mb-2" />
              <div className="font-black text-base text-white mb-1">
                通信が切断されました
              </div>
              <p className="text-xs text-slate-300 mb-4">{disconnectedMsg}</p>
              <button
                type="button"
                onClick={onExit}
                className="w-full py-2.5 rounded-xl bg-amber-500 text-slate-950 font-black text-sm"
              >
                ホームへもどる
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
