import React from 'react';
import { ArrowLeft, Flame, Infinity as InfinityIcon, Shield, Timer, Volume2, VolumeX } from 'lucide-react';
import type { MonsterKind } from '../types/game';
import { getComboMultiplier } from '../utils/gameLogic';
import { MonsterAvatar, type MonsterState } from './MonsterAvatar';

interface BattleHudProps {
  mode: 'solo' | 'endless' | 'p2p-hp' | 'p2p-score';
  questionIndex: number;
  totalQuestions?: number;
  playerHp: number;
  playerMaxHp: number;
  combo: number;
  muted: boolean;
  onToggleMute: () => void;
  onExit: () => void;

  // ソロ / エンドレス用
  enemyName?: string;
  enemyMonster?: MonsterKind;
  enemyState?: MonsterState;
  enemyHp?: number;
  enemyMaxHp?: number;
  enemyAttackRatio?: number;
  isBoss?: boolean;
  isRevenge?: boolean;
  stageLabel?: string;
  endlessCleared?: number;

  // P2P用
  opponentName?: string;
  opponentHp?: number;
  opponentMaxHp?: number;
  opponentFilledSlots?: number;
  opponentTotalSlots?: number;
  opponentScore?: number;
  playerScore?: number;
  timeRemainingSec?: number;
  guardRemainingMs?: number;
  waitingOpponent?: boolean;
}

/**
 * 最上段コンパクト統合バトルバー（高さ約18%）
 * お題カードは PuzzleBoard 側へインライン統合し、問題と選択肢を1視界に収める。
 */
export const BattleHud: React.FC<BattleHudProps> = ({
  mode,
  questionIndex,
  totalQuestions,
  playerHp,
  playerMaxHp,
  combo,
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
  endlessCleared = 0,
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

  return (
    <div className="shrink-0 px-2.5 pt-1.5 pb-1.5 bg-gradient-to-b from-[#161c30]/95 to-[#0f1320]/85 border-b border-amber-400/20 relative z-20 flex flex-col gap-1.5">
      {/* 1行目：戻る / ステージ名orタイマー / 音 */}
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-800/90 border border-slate-700 text-slate-200 hover:bg-slate-700 active:scale-95 transition shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>もどる</span>
        </button>

        <div className="flex items-center gap-1.5 font-bold text-amber-200 min-w-0">
          {stageLabel && <span className="truncate text-[11px]">{stageLabel}</span>}
          {mode === 'solo' && totalQuestions && (
            <span className="px-2 py-0.5 rounded-full bg-slate-800 text-amber-300 border border-amber-400/30 shrink-0 text-[10px]">
              {questionIndex + 1}/{totalQuestions}
            </span>
          )}
          {mode === 'endless' && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-violet-600/30 text-violet-200 border border-violet-400/50 shrink-0 text-[10px] font-black">
              <InfinityIcon className="w-3 h-3" />
              {endlessCleared}連勝
            </span>
          )}
          {mode === 'p2p-hp' && (
            <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-200 border border-rose-400/40 shrink-0 text-[10px]">
              第{questionIndex + 1}問
            </span>
          )}
          {mode === 'p2p-score' && timeRemainingSec !== undefined && (
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border shrink-0 font-black text-[10px] ${
                timeRemainingSec <= 15
                  ? 'bg-rose-500/30 border-rose-400 text-rose-200 animate-pulse'
                  : 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
              }`}
            >
              <Timer className="w-3 h-3" />
              {timeRemainingSec}秒
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          className="p-1 rounded-lg bg-slate-800/90 border border-slate-700 text-slate-200 hover:bg-slate-700 transition shrink-0"
          aria-label={muted ? '効果音をオン' : '効果音をオフ'}
        >
          {muted ? (
            <VolumeX className="w-3.5 h-3.5 text-slate-400" />
          ) : (
            <Volume2 className="w-3.5 h-3.5 text-amber-300" />
          )}
        </button>
      </div>

      {/* 2行目：自分HP＆コンボ VS 敵（または対戦相手）1段圧縮バー */}
      {mode === 'solo' || mode === 'endless' ? (
        <div className="flex items-center gap-2 bg-slate-900/70 rounded-xl border border-slate-700/75 px-2 py-1.5">
          {/* 左：自分HP + コンボ */}
          <div className="w-[38%] shrink-0 flex flex-col gap-1">
            <div className="flex items-center justify-between text-[10px] font-black">
              <span className="text-emerald-300">自分</span>
              <span className="text-white">
                {Math.max(0, playerHp)}/{playerMaxHp}
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-800 overflow-hidden border border-slate-700">
              <div
                className={`h-full transition-all duration-300 ${
                  playerHpPct > 35
                    ? 'bg-gradient-to-r from-emerald-500 to-cyan-400'
                    : 'bg-gradient-to-r from-rose-600 to-orange-400'
                }`}
                style={{ width: `${playerHpPct}%` }}
              />
            </div>
            <div
              className={`inline-flex items-center justify-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-black border ${
                combo >= 10
                  ? 'bg-cyan-500/30 border-yellow-200 text-yellow-200'
                  : combo >= 5
                    ? 'bg-orange-500/30 border-orange-300 text-amber-100'
                    : combo >= 1
                      ? 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                      : 'bg-slate-800/80 border-slate-700 text-slate-400'
              }`}
            >
              <Flame className={`w-3 h-3 ${combo >= 1 ? 'text-amber-300' : 'text-slate-500'}`} />
              <span>{combo}連</span>
              <span className="opacity-85">×{comboMult.toFixed(1)}</span>
            </div>
          </div>

          {/* 区切り */}
          <div className="w-px h-11 bg-slate-700/80 shrink-0" />

          {/* 右：敵キャラ + 敵HP + 攻撃50%CRITゲージ */}
          <div className="flex-1 min-w-0 flex items-center gap-1.5">
            <div className="relative shrink-0">
              <MonsterAvatar kind={enemyMonster} state={enemyState} size={46} />
              {isRevenge && (
                <span className="absolute -top-1 -left-1 px-1 rounded bg-violet-600 text-[8px] font-black text-white border border-violet-300">
                  復讐
                </span>
              )}
              {isBoss && (
                <span className="absolute -top-1 -right-1 px-1 rounded bg-amber-400 text-[8px] font-black text-slate-950 border border-yellow-200">
                  BOSS
                </span>
              )}
            </div>

            <div className="flex-1 min-w-0 flex flex-col gap-0.5">
              <div className="flex items-baseline justify-between gap-1 text-[10px]">
                <span className="font-black text-white truncate">{enemyName}</span>
                <span className="font-bold text-rose-300 shrink-0">
                  {Math.max(0, enemyHp)}
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-800 overflow-hidden border border-slate-700">
                <div
                  className="h-full bg-gradient-to-r from-rose-600 via-rose-500 to-amber-400 transition-all duration-300"
                  style={{ width: `${enemyHpPct}%` }}
                />
              </div>
              <div className="flex items-center gap-1 mt-0.5">
                <div className="relative flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden border border-slate-700">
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
                  <div className="absolute top-0 bottom-0 w-0.5 bg-white" style={{ left: '50%' }} />
                </div>
                <span
                  className={`text-[8px] font-black shrink-0 ${
                    atkPct < 50 ? 'text-cyan-300' : 'text-rose-400'
                  }`}
                >
                  {atkPct < 50 ? 'CRIT' : '注意'}
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-slate-900/75 rounded-xl border border-cyan-500/35 px-2.5 py-1.5 flex flex-col gap-1">
          <div className="flex items-center gap-2">
            {/* 自分HP */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between text-[10px] font-black mb-0.5">
                <span className="text-emerald-300">自分 ({combo}連)</span>
                <span className="text-white">
                  {mode === 'p2p-hp' ? `${Math.max(0, playerHp)}/${playerMaxHp}` : `${playerScore}pt`}
                </span>
              </div>
              {mode === 'p2p-hp' && (
                <div className="h-2 rounded-full bg-slate-800 overflow-hidden border border-slate-700">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-300"
                    style={{ width: `${playerHpPct}%` }}
                  />
                </div>
              )}
            </div>

            <span className="text-[10px] font-black text-slate-500">VS</span>

            {/* 相手HP / 進捗スロット */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between text-[10px] font-black mb-0.5 gap-1">
                <span className="text-rose-300 truncate">{opponentName}</span>
                {mode === 'p2p-hp' ? (
                  <div className="flex items-center gap-0.5 shrink-0">
                    {Array.from({ length: opponentTotalSlots }).map((_, idx) => (
                      <span
                        key={idx}
                        className={`w-2.5 h-2.5 rounded-sm border ${
                          idx < opponentFilledSlots
                            ? 'bg-cyan-400 border-white shadow-[0_0_5px_rgba(34,211,238,0.9)]'
                            : 'bg-slate-800 border-slate-600'
                        }`}
                      />
                    ))}
                    <span className="ml-1 text-white">{Math.max(0, opponentHp)}</span>
                  </div>
                ) : (
                  <span className="text-rose-200">{opponentScore}pt</span>
                )}
              </div>
              {mode === 'p2p-hp' && (
                <div className="h-2 rounded-full bg-slate-800 overflow-hidden border border-slate-700">
                  <div
                    className="h-full bg-gradient-to-r from-rose-600 to-orange-400 transition-all duration-300"
                    style={{ width: `${oppHpPct}%` }}
                  />
                </div>
              )}
            </div>
          </div>

          {guardRemainingMs > 0 && (
            <div className="flex items-center gap-1.5">
              <Shield className="w-3 h-3 text-amber-300 animate-pulse shrink-0" />
              <span className="text-[10px] font-black text-amber-300 shrink-0">
                ガード猶予 {(guardRemainingMs / 1000).toFixed(1)}s
              </span>
              <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden border border-amber-400/60">
                <div
                  className="h-full bg-gradient-to-r from-amber-300 to-rose-500 transition-all duration-75"
                  style={{ width: `${Math.min(100, (guardRemainingMs / 2000) * 100)}%` }}
                />
              </div>
            </div>
          )}

          {waitingOpponent && guardRemainingMs === 0 && (
            <div className="text-center text-[10px] font-black text-cyan-300 animate-pulse">
              先攻クリア！あいてのガード判定待ち…
            </div>
          )}
        </div>
      )}
    </div>
  );
};
