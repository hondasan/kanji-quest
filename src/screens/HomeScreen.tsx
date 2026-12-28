import React, { useState } from 'react';
import {
  BookOpen,
  Crown,
  Dumbbell,
  Infinity as InfinityIcon,
  Star,
  Swords,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BADGES } from '../data/badges';
import { KANJI_QUESTIONS } from '../data/kanjiQuestions';
import { STAGE_PARTS, STAGES } from '../data/stages';
import type { PlayerSaveData } from '../types/game';
import { getWeakKanjiCount } from '../utils/storage';

interface HomeScreenProps {
  save: PlayerSaveData;
  onStartSolo: (stageId: string) => void;
  onStartDojo: () => void;
  onStartEndless: () => void;
  onOpenP2PLobby: () => void;
  onOpenEncyclopedia: () => void;
  onToggleMute: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  save,
  onStartSolo,
  onStartDojo,
  onStartEndless,
  onOpenP2PLobby,
  onOpenEncyclopedia,
  onToggleMute,
}) => {
  const [selectedPart, setSelectedPart] = useState<1 | 2 | 3>(1);

  const totalKanji = KANJI_QUESTIONS.length;
  const collectedCount = KANJI_QUESTIONS.filter(
    (q) => (save.kanjiProgress[q.id]?.solvedCount ?? 0) >= 1,
  ).length;
  const completionPct = Math.round((collectedCount / totalKanji) * 100);
  const weakCount = getWeakKanjiCount(save);
  const clearedStagesCount = STAGES.filter((s) => save.stages[s.id]?.cleared).length;

  const partStages = STAGES.filter((s) => s.part === selectedPart);

  return (
    <div className="min-h-[100dvh] bg-washi-dark overflow-y-auto scroll-subtle">
      <div className="max-w-lg mx-auto px-4 pt-4 pb-8 flex flex-col gap-3.5">
        {/* ヘッダー */}
        <header className="flex items-start justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/45 text-[11px] font-black text-amber-200 mb-1">
              <span>漢検5級 完全対応</span>
              <span className="opacity-50">|</span>
              <span>全{totalKanji}字・10構造</span>
            </div>
            <h1 className="font-brush text-[26px] sm:text-4xl text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-100 to-rose-300 tracking-wide leading-tight drop-shadow whitespace-nowrap">
              漢字部品パズルバトル
            </h1>
            <p className="text-xs font-bold text-slate-300 mt-0.5">
              空欄のなかで部品を合体させて敵を斬れ！
            </p>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            className="p-2.5 rounded-xl bg-slate-800/90 border border-slate-700 hover:bg-slate-700 text-slate-200 shrink-0 transition"
            aria-label={save.muted ? '効果音オン' : '効果音オフ'}
          >
            {save.muted ? (
              <VolumeX className="w-5 h-5 text-slate-400" />
            ) : (
              <Volume2 className="w-5 h-5 text-amber-300" />
            )}
          </button>
        </header>

        {/* サマリーバー */}
        <div className="rounded-2xl bg-[#181e30]/90 border border-amber-400/30 p-3 shadow-lg">
          <div className="grid grid-cols-3 gap-2 text-center mb-2">
            <div className="rounded-xl bg-slate-900/70 py-1.5 px-1 border border-slate-700/70">
              <div className="text-[10px] font-bold text-slate-400">図鑑登録</div>
              <div className="text-lg font-black text-amber-300">
                {collectedCount}
                <span className="text-xs text-slate-400">/{totalKanji}</span>
              </div>
            </div>
            <div className="rounded-xl bg-slate-900/70 py-1.5 px-1 border border-slate-700/70">
              <div className="text-[10px] font-bold text-slate-400">ステージ</div>
              <div className="text-lg font-black text-emerald-300">
                {clearedStagesCount}
                <span className="text-xs text-slate-400">/{STAGES.length}</span>
              </div>
            </div>
            <div className="rounded-xl bg-slate-900/70 py-1.5 px-1 border border-slate-700/70">
              <div className="text-[10px] font-bold text-slate-400 flex items-center justify-center gap-0.5">
                <Trophy className="w-3 h-3 text-amber-300" />
                称号
              </div>
              <div className="text-lg font-black text-cyan-300">
                {save.unlockedBadges.length}
                <span className="text-xs text-slate-400">/{BADGES.length}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex-1 h-2 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-400 via-rose-500 to-cyan-400 transition-all duration-500"
                style={{ width: `${completionPct}%` }}
              />
            </div>
            <span className="text-[11px] font-black text-amber-200 shrink-0">
              達成率 {completionPct}%
            </span>
          </div>
        </div>

        {/* メインサブモード（P2P / エンドレス / にがて / 図鑑） */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onOpenP2PLobby}
            className="rounded-2xl p-3 bg-gradient-to-br from-rose-600/90 to-amber-500/90 border border-amber-200/70 shadow-lg text-left hover:brightness-110 active:scale-[0.98] transition"
          >
            <div className="flex items-center justify-between mb-1.5">
              <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
                <Users className="w-4.5 h-4.5 text-white" />
              </div>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/25 font-bold text-amber-100">
                {save.p2pStats.wins}勝{save.p2pStats.losses}敗
              </span>
            </div>
            <div className="font-black text-sm text-white">P2P ふたり対戦</div>
            <div className="text-[10px] text-amber-50/90">リアルタイム早押し！</div>
          </button>

          <button
            type="button"
            onClick={onStartEndless}
            className="rounded-2xl p-3 bg-gradient-to-br from-violet-600/90 to-fuchsia-600/90 border border-fuchsia-200/60 shadow-lg text-left hover:brightness-110 active:scale-[0.98] transition"
          >
            <div className="flex items-center justify-between mb-1.5">
              <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
                <InfinityIcon className="w-4.5 h-4.5 text-white" />
              </div>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/25 font-bold text-fuchsia-100">
                最高 {save.endlessBestCleared}連
              </span>
            </div>
            <div className="font-black text-sm text-white">エンドレス</div>
            <div className="text-[10px] text-fuchsia-50/90">300問連続サバイバル</div>
          </button>

          <button
            type="button"
            onClick={onStartDojo}
            className="rounded-2xl p-3 bg-gradient-to-br from-indigo-900/90 to-[#181e30] border border-violet-400/50 text-left hover:border-violet-300 active:scale-[0.98] transition relative"
          >
            {weakCount > 0 && (
              <span className="absolute -top-2 -right-1.5 px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black shadow border border-rose-200">
                にがて {weakCount}
              </span>
            )}
            <div className="w-8 h-8 rounded-lg bg-violet-500/25 flex items-center justify-center mb-1.5">
              <Dumbbell className="w-4.5 h-4.5 text-violet-300" />
            </div>
            <div className="font-black text-sm text-white">にがて道場</div>
            <div className="text-[10px] text-violet-200/80">
              {weakCount > 0 ? '弱点を集中特訓！' : 'ランダム復習もOK'}
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenEncyclopedia}
            className="rounded-2xl p-3 bg-gradient-to-br from-cyan-900/85 to-[#181e30] border border-cyan-400/50 text-left hover:border-cyan-300 active:scale-[0.98] transition"
          >
            <div className="w-8 h-8 rounded-lg bg-cyan-500/25 flex items-center justify-center mb-1.5">
              <BookOpen className="w-4.5 h-4.5 text-cyan-300" />
            </div>
            <div className="font-black text-sm text-white">部首図鑑 300字</div>
            <div className="text-[10px] text-cyan-200/80">検索・学年進捗・解説</div>
          </button>
        </div>

        {/* ソロバトル：3部構成・全12ステージ */}
        <section className="mt-1">
          <div className="flex items-center justify-between mb-2 px-0.5">
            <h2 className="font-black text-sm text-amber-200 flex items-center gap-1.5">
              <Swords className="w-4 h-4 text-rose-400" />
              ソロバトル（全12巻・いつでも挑戦可）
            </h2>
          </div>

          {/* 3部タブ */}
          <div className="grid grid-cols-3 gap-1.5 mb-2.5 bg-slate-900/80 p-1 rounded-xl border border-slate-700/70">
            {STAGE_PARTS.map((p) => {
              const pCleared = STAGES.filter(
                (s) => s.part === p.part && save.stages[s.id]?.cleared,
              ).length;
              return (
                <button
                  key={p.part}
                  type="button"
                  onClick={() => setSelectedPart(p.part)}
                  className={`py-1.5 px-1 rounded-lg text-center transition ${
                    selectedPart === p.part
                      ? 'bg-gradient-to-r from-amber-500 to-rose-500 text-white shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <div className="text-[11px] font-black leading-tight">
                    第{p.part}部
                  </div>
                  <div className="text-[9px] font-bold opacity-85">
                    {p.part === 1 ? '基礎' : p.part === 2 ? '小5' : '小6'} ({pCleared}/4)
                  </div>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-2">
            {partStages.map((stage) => {
              const record = save.stages[stage.id];
              const stars = record?.stars ?? 0;

              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => onStartSolo(stage.id)}
                  className="w-full rounded-2xl bg-[#181e30]/95 border border-slate-700/90 hover:border-amber-400/70 p-3 flex items-center gap-3 text-left transition active:scale-[0.98] shadow-md"
                >
                  <div
                    className={`w-12 h-12 rounded-xl bg-gradient-to-br ${stage.themeColor} flex items-center justify-center shrink-0 shadow relative`}
                  >
                    <span className="font-brush text-xl text-white drop-shadow leading-none">
                      {stage.numeral}
                    </span>
                    {record?.cleared && (
                      <Crown className="w-4 h-4 text-yellow-200 fill-yellow-300 absolute -top-2 -right-2 drop-shadow" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="font-black text-sm text-white truncate">
                      {stage.numeral}ノ巻：{stage.title}
                    </div>
                    <div className="text-[11px] text-slate-300 truncate mt-0.5">
                      {stage.subtitle}
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3].map((n) => (
                        <Star
                          key={n}
                          className={`w-3.5 h-3.5 ${
                            n <= stars
                              ? 'text-amber-300 fill-amber-300'
                              : 'text-slate-600'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-[10px] font-bold text-slate-400">
                      プール{stage.questionPool.length}字
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
