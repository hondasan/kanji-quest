import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Coins,
  Gift,
  Home,
  RotateCcw,
  Sparkles,
  Star,
  Trophy,
} from 'lucide-react';
import { KanjiDetailModal } from '../components/KanjiDetailModal';
import { BADGES } from '../data/badges';
import { KANJI_QUESTION_MAP } from '../data/kanjiQuestions';
import { getLevelInfo, SLASH_STYLE_MAP } from '../data/progression';
import type {
  BattleSummary,
  ChestReward,
  KanjiQuestion,
  KanjiRarity,
  PlayerSaveData,
} from '../types/game';
import { sound } from '../utils/sound';

interface ResultScreenProps {
  summary: BattleSummary;
  save: PlayerSaveData;
  onClaimChest: (reward: ChestReward) => {
    leveledUp: boolean;
    newLevel: number;
  };
  onRetry: () => void;
  onHome: () => void;
  onOpenEncyclopedia: () => void;
  rematchStatus?: 'idle' | 'waiting' | 'requested';
}

const RARITY_JA: Record<KanjiRarity, string> = {
  none: '未登録',
  bronze: '銅',
  silver: '銀',
  gold: '金',
  rainbow: '虹ホロ',
};

const CHEST_STYLE = {
  wood: {
    box: 'from-amber-700 to-amber-900 border-amber-400',
    glow: 'shadow-[0_0_20px_rgba(217,119,6,0.45)]',
    emoji: '🎁',
  },
  gold: {
    box: 'from-yellow-400 via-amber-500 to-orange-600 border-yellow-100',
    glow: 'shadow-[0_0_28px_rgba(251,191,36,0.75)]',
    emoji: '✨',
  },
  rainbow: {
    box: 'from-rose-400 via-amber-300 via-emerald-300 to-cyan-400 border-white',
    glow: 'shadow-[0_0_32px_rgba(244,114,182,0.85)]',
    emoji: '👑',
  },
};

export const ResultScreen: React.FC<ResultScreenProps> = ({
  summary,
  save,
  onClaimChest,
  onRetry,
  onHome,
  onOpenEncyclopedia,
  rematchStatus = 'idle',
}) => {
  const [selectedQuestion, setSelectedQuestion] = useState<KanjiQuestion | null>(null);
  const [chestOpened, setChestOpened] = useState(false);
  const [chestLevelUp, setChestLevelUp] = useState<number | null>(null);

  const prevLevelInfo = getLevelInfo(summary.prevExp);
  const newLevelInfo = getLevelInfo(summary.newExp);
  const [barPct, setBarPct] = useState(prevLevelInfo.progressPct);

  const leveledUp = summary.newLevel > summary.prevLevel;

  useEffect(() => {
    const t = window.setTimeout(() => {
      setBarPct(newLevelInfo.progressPct);
    }, 180);

    if (leveledUp) {
      window.setTimeout(() => sound.playLevelUp(), 260);
    } else if (summary.evolvedCards.length > 0) {
      window.setTimeout(() => sound.playCardEvolve(), 280);
    }
    return () => window.clearTimeout(t);
  }, [newLevelInfo.progressPct, leveledUp, summary.evolvedCards.length]);

  const handleOpenChest = () => {
    if (!summary.chestReward || chestOpened) return;
    setChestOpened(true);
    sound.playChestOpen(summary.chestReward.tier);
    window.setTimeout(() => sound.playCoin(), 180);
    const res = onClaimChest(summary.chestReward);
    if (res.leveledUp) {
      setChestLevelUp(res.newLevel);
      window.setTimeout(() => sound.playLevelUp(), 320);
    }
  };

  const isWin = summary.outcome === 'win';
  const isDraw = summary.outcome === 'draw';
  const isP2P = summary.mode === 'p2p-hp' || summary.mode === 'p2p-score';

  const newBadgeItems = BADGES.filter((b) =>
    summary.newlyUnlockedBadges.includes(b.id),
  );

  const uniqueResults = Array.from(
    new Map(summary.results.map((r) => [r.questionId, r])).values(),
  );

  return (
    <div className="min-h-[100dvh] bg-washi-dark overflow-y-auto scroll-subtle">
      <div className="max-w-lg mx-auto px-4 pt-4 pb-10 flex flex-col gap-3.5">
        {/* 勝敗バナー */}
        <div
          className={`rounded-3xl p-4 text-center border-2 shadow-2xl ${
            isWin
              ? 'bg-gradient-to-b from-amber-500/25 via-rose-500/15 to-[#181e30] border-amber-300/70'
              : isDraw
                ? 'bg-gradient-to-b from-cyan-500/20 to-[#181e30] border-cyan-300/60'
                : 'bg-gradient-to-b from-slate-700/30 to-[#181e30] border-slate-600'
          }`}
        >
          <div className="text-xs font-bold text-slate-300 mb-0.5">
            {summary.title}
          </div>
          <h1
            className={`font-brush tracking-wider drop-shadow ${
              summary.mode === 'endless'
                ? 'text-3xl sm:text-5xl whitespace-nowrap'
                : 'text-5xl'
            } ${
              isWin
                ? 'text-amber-200'
                : isDraw
                  ? 'text-cyan-200'
                  : 'text-slate-300'
            }`}
          >
            {summary.mode === 'endless'
              ? `${summary.clearedCount ?? 0}問連続撃破！`
              : isWin
                ? '勝利！'
                : isDraw
                  ? '引分！'
                  : '敗北…'}
          </h1>

          {summary.mode === 'endless' && summary.isNewBest && (
            <div className="inline-block mt-1.5 px-3 py-0.5 rounded-full bg-amber-400 text-slate-950 text-xs font-black shadow">
              NEW BEST! 自己ベスト更新！
            </div>
          )}

          {summary.stars !== undefined && (
            <div className="flex items-center justify-center gap-2 mt-2">
              {[1, 2, 3].map((n) => (
                <Star
                  key={n}
                  className={`w-7 h-7 ${
                    n <= (summary.stars ?? 0)
                      ? 'text-amber-300 fill-amber-300 drop-shadow-[0_0_10px_rgba(252,211,77,0.8)]'
                      : 'text-slate-700'
                  }`}
                />
              ))}
            </div>
          )}

          <div className="grid grid-cols-3 gap-2 mt-3">
            <div className="rounded-xl bg-slate-900/70 border border-slate-700/80 py-2">
              <div className="text-[10px] font-bold text-slate-400">スコア</div>
              <div className="text-xl font-black text-amber-300">{summary.score}</div>
              {summary.opponentScore !== undefined && (
                <div className="text-[9px] font-bold text-rose-300">
                  {summary.opponentName ?? '相手'}: {summary.opponentScore}
                </div>
              )}
            </div>
            <div className="rounded-xl bg-slate-900/70 border border-slate-700/80 py-2">
              <div className="text-[10px] font-bold text-slate-400">最大コンボ</div>
              <div className="text-xl font-black text-cyan-300">{summary.maxCombo}</div>
            </div>
            <div className="rounded-xl bg-slate-900/70 border border-slate-700/80 py-2">
              <div className="text-[10px] font-bold text-slate-400">獲得小判</div>
              <div className="text-xl font-black text-yellow-300 inline-flex items-center gap-0.5">
                <Coins className="w-4 h-4" />+{summary.gainedKoban}
              </div>
            </div>
          </div>
        </div>

        {/* EXP ゲージ & レベルアップ祝福 */}
        <div
          className={`rounded-2xl p-3.5 border shadow-lg ${
            leveledUp
              ? 'bg-gradient-to-r from-amber-950/75 via-rose-950/60 to-[#181e30] border-amber-300'
              : 'bg-[#181e30]/95 border-slate-700/80'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-xs font-black">
                Lv.{newLevelInfo.level}
              </span>
              <span className="text-xs font-black text-amber-100">
                {newLevelInfo.rank.title}
              </span>
            </div>
            <span className="text-xs font-black text-cyan-300">
              +{summary.gainedExp} EXP
              {summary.feverTriggers > 0 && (
                <span className="ml-1 text-[10px] text-amber-300">
                  (FEVER {summary.feverTriggers}回!)
                </span>
              )}
            </span>
          </div>

          <div className="h-3 rounded-full bg-slate-800 overflow-hidden border border-slate-600">
            <div
              className="h-full bg-gradient-to-r from-cyan-400 via-amber-300 to-rose-400 transition-all duration-1000 ease-out"
              style={{ width: `${barPct}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] font-bold text-slate-400 mt-1">
            <span>
              {leveledUp ? `Lv.${summary.prevLevel} → Lv.${summary.newLevel} 昇格！` : '次のレベルまで'}
            </span>
            <span>
              {newLevelInfo.currentLevelExp} / {newLevelInfo.nextLevelExp}
            </span>
          </div>

          {leveledUp && (
            <div className="mt-2 rounded-xl bg-amber-400/20 border border-amber-300/70 px-3 py-1.5 text-center animate-chest-open">
              <div className="text-sm font-black text-amber-200 tracking-wide">
                🎉 LEVEL UP! 新段位・報酬チェック！
              </div>
              {summary.newlyUnlockedSlashes.length > 0 && (
                <div className="text-xs font-bold text-cyan-200 mt-0.5">
                  新斬撃「
                  {summary.newlyUnlockedSlashes
                    .map((id) => SLASH_STYLE_MAP[id]?.name ?? id)
                    .join('・')}
                  」を解放！ホームで着せ替えOK
                </div>
              )}
            </div>
          )}
        </div>

        {/* タップで開く和風宝箱 */}
        {summary.chestReward && (
          <div className="rounded-2xl bg-[#181e30]/95 border border-amber-400/50 p-3.5 text-center">
            {!chestOpened ? (
              <button
                type="button"
                onClick={handleOpenChest}
                className={`w-full rounded-2xl p-4 bg-gradient-to-r ${CHEST_STYLE[summary.chestReward.tier].box} border-2 ${CHEST_STYLE[summary.chestReward.tier].glow} text-white flex flex-col items-center gap-1 animate-chest-shake active:scale-95 transition`}
              >
                <div className="text-3xl">{CHEST_STYLE[summary.chestReward.tier].emoji}</div>
                <div className="font-black text-base flex items-center gap-1.5 drop-shadow">
                  <Gift className="w-5 h-5" />
                  <span>{summary.chestReward.label}が出現！</span>
                </div>
                <div className="text-xs font-bold text-white/95">
                  タップして開ける！
                </div>
              </button>
            ) : (
              <div className="rounded-2xl p-4 bg-gradient-to-br from-amber-500/25 to-slate-900 border-2 border-amber-300 animate-chest-open">
                <div className="text-xs font-black text-amber-300 mb-1">
                  {summary.chestReward.label} 開封！
                </div>
                <div className="flex items-center justify-center gap-4 text-lg font-black">
                  <span className="text-yellow-300 inline-flex items-center gap-1">
                    <Coins className="w-5 h-5" />+{summary.chestReward.koban} 小判
                  </span>
                  <span className="text-cyan-300">
                    +{summary.chestReward.bonusExp} EXP
                  </span>
                </div>
                {chestLevelUp && (
                  <div className="mt-1.5 text-xs font-black text-amber-200">
                    🎉 さらに Lv.{chestLevelUp} へレベルアップ！
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* 漢字カード進化お祝い */}
        {summary.evolvedCards.length > 0 && (
          <div className="rounded-2xl bg-gradient-to-r from-indigo-950/75 via-violet-950/70 to-amber-950/60 border border-amber-300/70 p-3">
            <div className="flex items-center gap-1.5 text-xs font-black text-amber-300 mb-2">
              <Sparkles className="w-4 h-4" />
              漢字カード進化！
            </div>
            <div className="flex flex-wrap gap-2">
              {summary.evolvedCards.map((evo) => (
                <div
                  key={evo.questionId}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-900/85 border border-amber-300/60"
                >
                  <span className="font-brush text-2xl text-amber-200 leading-none">
                    {evo.kanji}
                  </span>
                  <span className="text-[11px] font-black text-slate-300">
                    {RARITY_JA[evo.from]}
                  </span>
                  <span className="text-amber-300 font-black">→</span>
                  <span className="text-[11px] font-black text-yellow-300">
                    {RARITY_JA[evo.to]}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* リベンジ克服通知 */}
        {summary.revengeClearedKanji.length > 0 && (
          <div className="rounded-2xl bg-violet-950/60 border border-violet-400/50 p-3 flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-violet-300 shrink-0" />
            <div className="text-xs font-bold text-violet-100">
              にがて克服！{' '}
              <span className="font-black text-amber-200">
                {summary.revengeClearedKanji.join('・')}
              </span>{' '}
              をノーミス撃破！
            </div>
          </div>
        )}

        {/* 新規獲得称号 */}
        {newBadgeItems.length > 0 && (
          <div className="rounded-2xl bg-amber-950/45 border border-amber-400/60 p-3">
            <div className="flex items-center gap-1.5 text-xs font-black text-amber-300 mb-2">
              <Trophy className="w-4 h-4" />
              新しい称号をゲット！
            </div>
            <div className="flex flex-wrap gap-2">
              {newBadgeItems.map((b) => (
                <div
                  key={b.id}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r ${b.color} text-slate-950 text-xs font-black shadow`}
                >
                  <span>{b.icon}</span>
                  <span>{b.name}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 出題漢字のふりかえりカード一覧 */}
        <section className="rounded-2xl bg-[#181e30]/90 border border-slate-700/80 p-3.5">
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="font-black text-sm text-amber-200">
              出題された漢字ふりかえり
            </h2>
            <span className="text-[10px] font-bold text-slate-400">
              タップで解説表示
            </span>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {uniqueResults.map((res) => {
              const q = KANJI_QUESTION_MAP[res.questionId];
              if (!q) return null;
              const isWeak =
                !res.solved || res.mistakes > 0 || res.usedPenaltyHint || res.guardFailed;

              return (
                <button
                  key={res.questionId}
                  type="button"
                  onClick={() => setSelectedQuestion(q)}
                  className={`relative rounded-xl p-2 flex flex-col items-center transition active:scale-95 border ${
                    isWeak
                      ? 'bg-rose-950/50 border-rose-400/60 hover:border-rose-300'
                      : 'bg-slate-900/80 border-amber-400/30 hover:border-amber-300'
                  }`}
                >
                  {isWeak ? (
                    <AlertCircle className="w-3.5 h-3.5 text-rose-400 absolute top-1 right-1" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 absolute top-1 right-1" />
                  )}
                  <span className="font-brush text-3xl text-[#faf6ee] leading-tight">
                    {q.kanji}
                  </span>
                  <span className="text-[10px] font-bold text-amber-200 mt-0.5 truncate max-w-full">
                    {q.targetReading}
                  </span>
                  <span className="text-[9px] text-slate-400 truncate max-w-full">
                    {q.radical.name}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* アクションボタン */}
        <div className="flex flex-col gap-2.5 mt-1">
          <button
            type="button"
            onClick={onRetry}
            disabled={rematchStatus === 'waiting'}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 to-rose-500 border-2 border-amber-200/70 text-white font-black text-base flex items-center justify-center gap-2 shadow-lg hover:brightness-110 active:scale-[0.98] transition disabled:opacity-60"
          >
            <RotateCcw className="w-5 h-5" />
            <span>
              {isP2P
                ? rematchStatus === 'waiting'
                  ? 'あいての再戦待ち…'
                  : rematchStatus === 'requested'
                    ? 'あいてが再戦を希望！はじめる'
                    : 'もういちど対戦する'
                : 'もういちど挑戦する'}
            </span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onOpenEncyclopedia}
              className="py-3 rounded-2xl bg-cyan-900/70 border border-cyan-400/50 text-cyan-100 font-black text-sm hover:bg-cyan-800/80 transition"
            >
              図鑑を見る
            </button>
            <button
              type="button"
              onClick={onHome}
              className="py-3 rounded-2xl bg-slate-800 border border-slate-600 text-slate-100 font-black text-sm flex items-center justify-center gap-1.5 hover:bg-slate-700 transition"
            >
              <Home className="w-4 h-4" />
              <span>ホームへ</span>
            </button>
          </div>
        </div>
      </div>

      {selectedQuestion && (
        <KanjiDetailModal
          question={selectedQuestion}
          progress={save.kanjiProgress[selectedQuestion.id]}
          onClose={() => setSelectedQuestion(null)}
        />
      )}
    </div>
  );
};
