import React, { useMemo, useState } from 'react';
import { ArrowLeft, Lock, Trophy } from 'lucide-react';
import { KanjiDetailModal } from '../components/KanjiDetailModal';
import { BADGES } from '../data/badges';
import { KANJI_QUESTIONS, RADICAL_GROUPS } from '../data/kanjiQuestions';
import type { KanjiQuestion, KanjiRarity, PlayerSaveData } from '../types/game';
import { getKanjiRarity } from '../utils/gameLogic';

interface EncyclopediaScreenProps {
  save: PlayerSaveData;
  onBack: () => void;
}

const RARITY_CARD_STYLE: Record<KanjiRarity, string> = {
  none: 'bg-slate-900/50 border-slate-700/70 text-slate-600',
  bronze:
    'bg-gradient-to-b from-amber-950/60 to-slate-900 border-2 border-amber-600/80 text-amber-100',
  silver:
    'bg-gradient-to-b from-slate-700/60 to-slate-900 border-2 border-slate-300/80 text-white shadow-[0_0_10px_rgba(203,213,225,0.2)]',
  gold:
    'bg-gradient-to-b from-amber-600/35 to-slate-900 border-2 border-amber-300 text-amber-100 shadow-[0_0_14px_rgba(245,158,11,0.35)]',
  rainbow: 'rainbow-holo text-white shadow-[0_0_16px_rgba(167,139,250,0.45)]',
};

const RARITY_BADGE_TEXT: Record<KanjiRarity, string> = {
  none: '',
  bronze: '銅',
  silver: '銀',
  gold: '金',
  rainbow: '虹',
};

export const EncyclopediaScreen: React.FC<EncyclopediaScreenProps> = ({
  save,
  onBack,
}) => {
  const [groupFilter, setGroupFilter] = useState<string>('ALL');
  const [gradeFilter, setGradeFilter] = useState<'ALL' | 3 | 4 | 5 | 6>('ALL');
  const [selectedQuestion, setSelectedQuestion] = useState<KanjiQuestion | null>(null);

  const collectedCount = KANJI_QUESTIONS.filter(
    (q) => (save.kanjiProgress[q.id]?.solvedCount ?? 0) >= 1,
  ).length;

  const filtered = useMemo(() => {
    return KANJI_QUESTIONS.filter((q) => {
      if (groupFilter !== 'ALL' && q.radical.group !== groupFilter) return false;
      if (gradeFilter !== 'ALL' && q.grade !== gradeFilter) return false;
      return true;
    });
  }, [groupFilter, gradeFilter]);

  return (
    <div className="min-h-[100dvh] bg-washi-dark overflow-y-auto scroll-subtle">
      <div className="max-w-lg mx-auto px-4 pt-4 pb-10 flex flex-col gap-4">
        {/* ヘッダー */}
        <header className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold hover:bg-slate-700 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>ホーム</span>
          </button>
          <div className="text-right">
            <h1 className="font-brush text-2xl text-amber-200 leading-tight">
              部首ファミリー図鑑
            </h1>
            <div className="text-[11px] font-bold text-cyan-300">
              登録 {collectedCount} / {KANJI_QUESTIONS.length} 字（
              {Math.round((collectedCount / KANJI_QUESTIONS.length) * 100)}%）
            </div>
          </div>
        </header>

        {/* レアリティ凡例 */}
        <div className="rounded-xl bg-[#181e30]/90 border border-slate-700/80 px-3 py-2 flex items-center justify-between gap-2 text-[10px] font-bold text-slate-300">
          <span>進化ランク：</span>
          <span className="text-amber-500">銅(1回)</span>
          <span className="text-slate-200">銀(3回)</span>
          <span className="text-amber-300">金(5回)</span>
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-rose-400 via-amber-300 to-cyan-400 font-black">
            虹ホロ(10回+無傷)
          </span>
        </div>

        {/* 学年フィルタ */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {(['ALL', 3, 4, 5, 6] as const).map((g) => (
            <button
              key={String(g)}
              type="button"
              onClick={() => setGradeFilter(g)}
              className={`px-3 py-1 rounded-full text-xs font-black shrink-0 border transition ${
                gradeFilter === g
                  ? 'bg-amber-400 text-slate-950 border-yellow-200'
                  : 'bg-slate-800/80 text-slate-300 border-slate-700 hover:border-slate-500'
              }`}
            >
              {g === 'ALL' ? '全学年' : `小${g}`}
            </button>
          ))}
        </div>

        {/* 部首ファミリーグループフィルタ */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setGroupFilter('ALL')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
              groupFilter === 'ALL'
                ? 'bg-cyan-400/25 border-cyan-300 text-cyan-200'
                : 'bg-slate-900/70 border-slate-700 text-slate-400 hover:text-slate-200'
            }`}
          >
            すべて
          </button>
          {RADICAL_GROUPS.map((group) => (
            <button
              key={group}
              type="button"
              onClick={() => setGroupFilter(group)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                groupFilter === group
                  ? 'bg-cyan-400/25 border-cyan-300 text-cyan-200'
                  : 'bg-slate-900/70 border-slate-700 text-slate-400 hover:text-slate-200'
              }`}
            >
              {group}
            </button>
          ))}
        </div>

        {/* カードグリッド */}
        <div className="grid grid-cols-4 gap-2.5">
          {filtered.map((q) => {
            const progress = save.kanjiProgress[q.id];
            const rarity = getKanjiRarity(progress);
            const isUnlocked = rarity !== 'none';
            const isWeak = (progress?.weakScore ?? 0) > 0;

            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setSelectedQuestion(q)}
                className={`relative rounded-xl p-2 aspect-square flex flex-col items-center justify-center transition active:scale-95 ${RARITY_CARD_STYLE[rarity]}`}
              >
                {isUnlocked && (
                  <span
                    className={`absolute top-1 left-1 z-10 text-[9px] font-black px-1 rounded ${
                      rarity === 'rainbow'
                        ? 'bg-white/90 text-slate-950'
                        : rarity === 'gold'
                          ? 'bg-amber-300 text-slate-950'
                          : rarity === 'silver'
                            ? 'bg-slate-200 text-slate-900'
                            : 'bg-amber-700 text-amber-100'
                    }`}
                  >
                    {RARITY_BADGE_TEXT[rarity]}
                  </span>
                )}

                {isWeak && (
                  <span
                    className="absolute top-1 right-1 z-10 w-2 h-2 rounded-full bg-rose-500 shadow-[0_0_6px_#f43f5e]"
                    title="にがて"
                  />
                )}

                {isUnlocked ? (
                  <>
                    <span className="font-brush text-4xl leading-none relative z-10">
                      {q.kanji}
                    </span>
                    <span className="text-[9px] font-bold text-slate-300 mt-1 truncate max-w-full relative z-10">
                      {q.reading}
                    </span>
                  </>
                ) : (
                  <>
                    <Lock className="w-5 h-5 text-slate-600 mb-0.5" />
                    <span className="text-[10px] font-bold text-slate-500 truncate max-w-full">
                      {q.reading}
                    </span>
                  </>
                )}
              </button>
            );
          })}
        </div>

        {/* 称号バッジ一覧 */}
        <section className="mt-2 rounded-2xl bg-[#181e30]/90 border border-amber-400/30 p-3.5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-black text-sm text-amber-200 flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-amber-300" />
              称号バッジ（{save.unlockedBadges.length}/{BADGES.length}）
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {BADGES.map((badge) => {
              const unlocked = save.unlockedBadges.includes(badge.id);
              return (
                <div
                  key={badge.id}
                  className={`rounded-xl p-2.5 border flex items-center gap-2 ${
                    unlocked
                      ? 'bg-slate-800/90 border-amber-400/60'
                      : 'bg-slate-900/50 border-slate-800 opacity-55'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center text-lg shrink-0 ${
                      unlocked
                        ? `bg-gradient-to-br ${badge.color} shadow`
                        : 'bg-slate-800'
                    }`}
                  >
                    {unlocked ? badge.icon : '🔒'}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-black text-white truncate">
                      {badge.name}
                    </div>
                    <div className="text-[10px] text-slate-400 leading-tight mt-0.5">
                      {badge.description}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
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
