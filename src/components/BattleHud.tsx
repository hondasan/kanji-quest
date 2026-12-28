import React from 'react';
import { ArrowLeft, Flame, Shield, Sparkles, Timer, Volume2, VolumeX } from 'lucide-react';
import type { KanjiQuestion, MonsterKind } from '../types/game';
import { getComboMultiplier } from '../utils/gameLogic';
import { MonsterAvatar, type MonsterState } from './MonsterAvatar';

interface BattleHudProps {
  mode: 'solo' | 'p2p-hp' | 'p2p-score';
  question: KanjiQuestion;
  questionIndex: number;
  totalQuestions?: number;
  playerHp: number;
  playerMaxHp: number;
  combo: number;
  hintText?: string | null;
  hintIsFree?: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onExit: () => void;

  // ソロ用
  enemyName?: string;
  enemyMonster?: MonsterKind;
  enemyState?: MonsterState;
  enemyHp?: number;
  enemyMaxHp?: number;
  enemyAttackRatio?: number; // 0..1
  isBoss?: boolean;
  isRevenge?: boolean;
  stageLabel?: string;

  // P2P用
  opponentName?: string;
  opponentHp?: number;
  opponentMaxHp?: number;
  opponentFilledSlots?: number;
  opponentTotalSlots?: number;
  opponentScore?: number;
  playerScore?: number;
  timeRemainingSec?: number;
  guardRemainingMs?: number; // > 0 でガード猶予中
  waitingOpponent?: boolean;
}

export const BattleHud: React.FC<BattleHudProps> = ({
  mode,
  question,
  questionIndex,
  totalQuestions,
  playerHp,
  playerMaxHp,
  combo,
  hintText,
  hintIsFree,
  muted,
  onToggleMute,
  onExit,
  enemyName = '敵',
  enemyMonster = 'lantern',
  enemyState = 'idle',
  enemyHp = 100,
  enemyMaxHp = 100,
  enemyAttackRatio = 0,
  isBoss = false,
  isRevenge = false,
  stageLabel,
  opponentName = 'あいて',
  opponentHp = 100,
  opponentMaxHp = 100,
  opponentFilledSlots = 0,
  opponentTotalSlots = 2,
  opponentScore = 0,
  playerScore = 0,
  timeRemainingSec,
  guardRemainingMs = 0,
  waitingOpponent = false,
}) => {
  const playerHpPct = Math.max(0, Math.min(100, (playerHp / Math.max(1, playerMaxHp)) * 100));
  const enemyHpPct = Math.max(0, Math.min(100, (enemyHp / Math.max(1, enemyMaxHp)) * 100));
  const oppHpPct = Math.max(0, Math.min(100, (opponentHp / Math.max(1, opponentMaxHp)) * 100));
  const atkPct = Math.max(0, Math.min(100, enemyAttackRatio * 100));
  const comboMult = getComboMultiplier(combo);

  const typeLabel =
    question.type === 'context'
      ? '同音異義'
      : question.type === 'idiom'
        ? '熟語穴埋'
        : '部首ヒント';

  return (
    <div className="h-[30%] min-h-[205px] max-h-[260px] px-3 pt-2 pb-1.5 flex flex-col justify-between gap-1.5 bg-gradient-to-b from-[#161c30]/95 to-[#0f1320]/80 border-b border-amber-400/20 relative z-20">
      {/* 上部バー：戻る / ステージ名orタイマー / 音 */}
      <div className="flex items-center justify-between gap-2 text-[11px] shrink-0">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800/90 border border-slate-700 text-slate-200 hover:bg-slate-700 active:scale-95 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>もどる</span>
        </button>

        <div className="flex items-center gap-2 font-bold text-amber-200 truncate">
          {stageLabel && <span className="truncate">{stageLabel}</span>}
          {mode === 'solo' && totalQuestions && (
            <span className="px-2 py-0.5 rounded-full bg-slate-800 text-amber-300 border border-amber-400/30 shrink-0">
              {questionIndex + 1}/{totalQuestions}問
            </span>
          )}
          {mode === 'p2p-hp' && (
            <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-200 border border-rose-400/40 shrink-0">
              第{questionIndex + 1}問
            </span>
          )}
          {mode === 'p2p-score' && timeRemainingSec !== undefined && (
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border shrink-0 font-black ${
                timeRemainingSec <= 15
                  ? 'bg-rose-500/30 border-rose-400 text-rose-200 animate-pulse'
                  : 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
              }`}
            >
              <Timer className="w-3.5 h-3.5" />
              {timeRemainingSec}秒
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          className="p-1.5 rounded-lg bg-slate-800/90 border border-slate-700 text-slate-200 hover:bg-slate-700 transition"
          aria-label={muted ? '効果音をオン' : '効果音をオフ'}
        >
          {muted ? <VolumeX className="w-3.5 h-3.5 text-slate-400" /> : <Volume2 className="w-3.5 h-3.5 text-amber-300" />}
        </button>
      </div>

      {/* 敵／相手ステータスエリア */}
      {mode === 'solo' ? (
        <div className="flex items-center gap-2.5 bg-slate-900/65 rounded-xl border border-slate-700/70 px-2.5 py-1.5 shrink-0">
          <div className="relative shrink-0">
            <MonsterAvatar kind={enemyMonster} state={enemyState} size={56} />
            {isRevenge && (
              <span className="absolute -top-1 -left-1 px-1.5 py-0.2 rounded-full bg-violet-600 text-[9px] font-black text-white border border-violet-300 shadow">
                復讐
              </span>
            )}
            {isBoss && (
              <span className="absolute -top-1 -right-1 px-1.5 py-0.2 rounded-full bg-amber-500 text-[9px] font-black text-slate-950 border border-yellow-200 shadow">
                BOSS
              </span>
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-baseline justify-between gap-1 mb-0.5">
              <span className="font-black text-sm text-white truncate">{enemyName}</span>
              <span className="text-[11px] font-bold text-rose-300 shrink-0">
                HP {Math.max(0, enemyHp)}/{enemyMaxHp}
              </span>
            </div>
            {/* 敵HPバー */}
            <div className="h-2.5 rounded-full bg-slate-800 overflow-hidden border border-slate-700 mb-1.5">
              <div
                className="h-full bg-gradient-to-r from-rose-600 via-rose-500 to-amber-400 transition-all duration-300"
                style={{ width: `${enemyHpPct}%` }}
              />
            </div>
            {/* 敵攻撃カウントゲージ（50%にクリティカルライン） */}
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-bold text-slate-400 shrink-0">敵攻撃</span>
              <div className="relative flex-1 h-2 rounded-full bg-slate-800 overflow-hidden border border-slate-700">
                <div
                  className={`h-full transition-all duration-75 ${
                    atkPct < 50
                      ? 'bg-gradient-to-r from-cyan-400 to-emerald-400'
                      : atkPct < 80
                        ? 'bg-gradient-to-r from-amber-400 to-orange-500'
                        : 'bg-gradient-to-r from-rose-500 to-red-600'
                  }`}
                  style={{ width: `${atkPct}%` }}
                />
                {/* 50%スピードクリティカル目安マーカー */}
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-white/90"
                  style={{ left: '50%' }}
                  title="ここまででクリティカル！"
                />
              </div>
              <span
                className={`text-[9px] font-black shrink-0 ${
                  atkPct < 50 ? 'text-cyan-300' : 'text-slate-500'
                }`}
              >
                {atkPct < 50 ? 'CRIT!' : '危険'}
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-slate-900/70 rounded-xl border border-cyan-500/35 px-2.5 py-1.5 shrink-0">
          <div className="flex items-center justify-between gap-2 mb-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="px-1.5 py-0.5 rounded bg-rose-500/25 border border-rose-400/50 text-[10px] font-black text-rose-200 shrink-0">
                相手
              </span>
              <span className="font-black text-xs text-white truncate">{opponentName}</span>
            </div>

            {mode === 'p2p-hp' ? (
              <div className="flex items-center gap-2 shrink-0">
                {/* 相手の進捗スロット */}
                <div className="flex items-center gap-1" title="あいての装着状況">
                  {Array.from({ length: opponentTotalSlots }).map((_, idx) => (
                    <span
                      key={idx}
                      className={`w-3.5 h-3.5 rounded border transition-all ${
                        idx < opponentFilledSlots
                          ? 'bg-cyan-400 border-white shadow-[0_0_6px_rgba(34,211,238,0.9)]'
                          : 'bg-slate-800 border-slate-600'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-[11px] font-bold text-rose-300">
                  HP {Math.max(0, opponentHp)}/{opponentMaxHp}
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs font-black">
                <span className="text-cyan-300">あなた {playerScore}</span>
                <span className="text-slate-500">vs</span>
                <span className="text-rose-300">{opponentScore}</span>
              </div>
            )}
          </div>

          {mode === 'p2p-hp' ? (
            <div className="h-2.5 rounded-full bg-slate-800 overflow-hidden border border-slate-700">
              <div
                className="h-full bg-gradient-to-r from-rose-600 to-orange-400 transition-all duration-300"
                style={{ width: `${oppHpPct}%` }}
              />
            </div>
          ) : (
            <div className="h-2 rounded-full bg-slate-800 overflow-hidden border border-slate-700 flex">
              <div
                className="h-full bg-cyan-400 transition-all duration-300"
                style={{
                  width: `${
                    playerScore + opponentScore === 0
                      ? 50
                      : (playerScore / (playerScore + opponentScore)) * 100
                  }%`,
                }}
              />
              <div className="h-full flex-1 bg-rose-500" />
            </div>
          )}

          {/* 2秒ガード猶予バー */}
          {guardRemainingMs > 0 && (
            <div className="mt-1 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-amber-300 animate-pulse shrink-0" />
              <span className="text-[10px] font-black text-amber-300 shrink-0">
                ガード猶予 {(guardRemainingMs / 1000).toFixed(1)}s
              </span>
              <div className="flex-1 h-2 rounded-full bg-slate-800 overflow-hidden border border-amber-400/60">
                <div
                  className="h-full bg-gradient-to-r from-amber-300 to-rose-500 transition-all duration-75"
                  style={{ width: `${Math.min(100, (guardRemainingMs / 2000) * 100)}%` }}
                />
              </div>
            </div>
          )}

          {waitingOpponent && guardRemainingMs === 0 && (
            <div className="mt-1 text-center text-[10px] font-black text-cyan-300 animate-pulse">
              先攻クリア！あいてのガード判定待ち…
            </div>
          )}
        </div>
      )}

      {/* お題カード（読み + 例文穴埋め + ヒント1行） */}
      <div className="flex-1 min-h-0 rounded-xl bg-gradient-to-br from-[#faf6ee] to-[#efe5d0] text-slate-900 border-2 border-[#d7c4a0] px-3 py-1.5 shadow-inner flex flex-col justify-center">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[9px] font-black shrink-0">
              {typeLabel}
            </span>
            <span className="font-black text-base text-rose-700 tracking-wider truncate">
              {question.reading}
            </span>
          </div>
          <span className="text-[10px] font-bold text-slate-500 shrink-0">
            小{question.grade}
          </span>
        </div>
        <div className="text-sm font-bold text-slate-900 leading-tight mt-0.5 truncate">
          {question.prompt}
        </div>
        {hintText && (
          <div
            className={`mt-0.5 text-[11px] font-bold flex items-center gap-1 truncate ${
              hintIsFree ? 'text-amber-700' : 'text-cyan-800'
            }`}
          >
            <Sparkles className="w-3 h-3 shrink-0" />
            <span className="truncate">{hintText}</span>
          </div>
        )}
      </div>

      {/* 自HP & コンボバー */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="flex items-center gap-1.5 flex-1 min-w-0">
          <span className="text-[10px] font-black text-emerald-300 shrink-0">自分</span>
          <div className="flex-1 h-2.5 rounded-full bg-slate-800 overflow-hidden border border-slate-700">
            <div
              className={`h-full transition-all duration-300 ${
                playerHpPct > 35
                  ? 'bg-gradient-to-r from-emerald-500 to-cyan-400'
                  : 'bg-gradient-to-r from-rose-600 to-orange-400'
              }`}
              style={{ width: `${playerHpPct}%` }}
            />
          </div>
          <span className="text-[11px] font-black text-white shrink-0">
            {Math.max(0, playerHp)}/{playerMaxHp}
          </span>
        </div>

        <div
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-black border shrink-0 transition-transform ${
            combo >= 5
              ? 'bg-amber-500/30 border-amber-300 text-amber-200 scale-105'
              : combo >= 1
                ? 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                : 'bg-slate-800/80 border-slate-700 text-slate-400'
          }`}
        >
          <Flame className={`w-3.5 h-3.5 ${combo >= 1 ? 'text-amber-300' : 'text-slate-500'}`} />
          <span>{combo}コンボ</span>
          <span className="text-[10px] opacity-80">×{comboMult.toFixed(1)}</span>
        </div>
      </div>
    </div>
  );
};
