import React, { useMemo, useState } from 'react';
import { ArrowLeft, Info, Lock, Search, Trophy, X } from 'lucide-react';
import { KanjiDetailModal } from '../components/KanjiDetailModal';
import { BADGES } from '../data/badges';
import {
  KANJI_QUESTIONS,
  RADICAL_GROUP_INFO,
  RADICAL_GROUPS,
} from '../data/kanjiQuestions';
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

type StatusFilter = 'ALL' | 'UNLOCKED' | 'LOCKED' | 'WEAK';

export const EncyclopediaScreen: React.FC<EncyclopediaScreenProps> = ({
  save,
  onBack,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [groupFilter, setGroupFilter] = useState<string>('ALL');
  const [gradeFilter, setGradeFilter] = useState<'ALL' | 2 | 3 | 4 | 5 | 6>('ALL');
  const [selectedQuestion, setSelectedQuestion] = useState<KanjiQuestion | null>(null);

  const collectedCount = KANJI_QUESTIONS.filter(
    (q) => (save.kanjiProgress[q.id]?.solvedCount ?? 0) >= 1,
  ).length;

  // 学年別達成率
  const gradeStats = useMemo(() => {
    const grades: Array<2 | 3 | 4 | 5 | 6> = [2, 3, 4, 5, 6];
    return grades.map((g) => {
      const members = KANJI_QUESTIONS.filter((q) => q.grade === g);
      const solved = members.filter(
        (q) => (save.kanjiProgress[q.id]?.solvedCount ?? 0) >= 1,
      ).length;
      const pct = members.length > 0 ? Math.round((solved / members.length) * 100) : 0;
      return { grade: g, solved, total: members.length, pct };
    });
  }, [save.kanjiProgress]);

  const filtered = useMemo(() => {
    const qLower = searchQuery.trim().toLowerCase();
    return KANJI_QUESTIONS.filter((q) => {
      if (groupFilter !== 'ALL' && q.radical.group !== groupFilter) return false;
      if (gradeFilter !== 'ALL' && q.grade !== gradeFilter) return false;

      const progress = save.kanjiProgress[q.id];
      const isUnlocked = (progress?.solvedCount ?? 0) >= 1;
      const isWeak = (progress?.weakScore ?? 0) > 0;
      if (statusFilter === 'UNLOCKED' && !isUnlocked) return false;
      if (statusFilter === 'LOCKED' && isUnlocked) return false;
      if (statusFilter === 'WEAK' && !isWeak) return false;

      if (qLower) {
        const hit =
          q.kanji.includes(qLower) ||
          q.reading.toLowerCase().includes(qLower) ||
          q.radical.name.toLowerCase().includes(qLower) ||
          q.radical.group.toLowerCase().includes(qLower);
        if (!hit) return false;
      }
      return true;
    });
  }, [groupFilter, gradeFilter, statusFilter, searchQuery, save.kanjiProgress]);

  const activeGroupInfo =
    groupFilter !== 'ALL' ? RADICAL_GROUP_INFO[groupFilter] : undefined;

  return (
    <div className="min-h-[100dvh] bg-washi-dark overflow-y-auto scroll-subtle">
      <div className="max-w-lg mx-auto px-4 pt-4 pb-10 flex flex-col gap-3">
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

        {/* 学年別達成率メーター */}
        <div className="rounded-2xl bg-[#181e30]/90 border border-slate-700/80 p-3">
          <div className="text-[10px] font-black text-slate-400 mb-2">
            学年別達成率（タップで絞り込み）
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {gradeStats.map((st) => (
              <button
                key={st.grade}
                type="button"
                onClick={() =>
                  setGradeFilter((prev) => (prev === st.grade ? 'ALL' : st.grade))
                }
                className={`rounded-xl p-1.5 border text-center transition ${
                  gradeFilter === st.grade
                    ? 'bg-amber-400/20 border-amber-300'
                    : 'bg-slate-900/70 border-slate-700/70 hover:border-slate-500'
                }`}
              >
                <div className="text-[10px] font-black text-white">小{st.grade}</div>
                <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden my-1">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-400 to-amber-300"
                    style={{ width: `${st.pct}%` }}
                  />
                </div>
                <div className="text-[9px] font-bold text-slate-300">
                  {st.solved}/{st.total}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* 検索バー */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="漢字・よみ・部首で検索（例：歴 / れきし）"
            className="w-full rounded-xl bg-slate-900/90 border border-slate-700 focus:border-amber-400 pl-9 pr-9 py-2 text-xs font-bold text-white outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              aria-label="検索をクリア"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* 状態フィルタ */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {(
            [
              ['ALL', 'すべて'],
              ['UNLOCKED', '登録済'],
              ['LOCKED', '未登録'],
              ['WEAK', 'にがて'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setStatusFilter(key)}
              className={`px-3 py-1 rounded-full text-[11px] font-black shrink-0 border transition ${
                statusFilter === key
                  ? key === 'WEAK'
                    ? 'bg-rose-500 text-white border-rose-200'
                    : 'bg-amber-400 text-slate-950 border-yellow-200'
                  : 'bg-slate-800/80 text-slate-300 border-slate-700'
              }`}
            >
              {label}
            </button>
          ))}
          <span className="ml-auto text-[11px] font-bold text-slate-400 shrink-0">
            {filtered.length}件
          </span>
        </div>

        {/* 部首ファミリーグループフィルタ（横スクロール） */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setGroupFilter('ALL')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border shrink-0 transition ${
              groupFilter === 'ALL'
                ? 'bg-cyan-400/25 border-cyan-300 text-cyan-200'
                : 'bg-slate-900/70 border-slate-700 text-slate-400 hover:text-slate-200'
            }`}
          >
            全部首
          </button>
          {RADICAL_GROUPS.map((group) => (
            <button
              key={group}
              type="button"
              onClick={() => setGroupFilter(group)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border shrink-0 transition ${
                groupFilter === group
                  ? 'bg-cyan-400/25 border-cyan-300 text-cyan-200'
                  : 'bg-slate-900/70 border-slate-700 text-slate-400 hover:text-slate-200'
              }`}
            >
              {group}
            </button>
          ))}
        </div>

        {/* 選択中の部首グループ解説バナー */}
        {activeGroupInfo && (
          <div className="rounded-xl bg-cyan-950/55 border border-cyan-400/45 p-3 flex items-start gap-2">
            <Info className="w-4 h-4 text-cyan-300 shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-black text-cyan-200">
                {activeGroupInfo.title}
              </div>
              <p className="text-[11px] text-cyan-50/90 leading-relaxed mt-0.5">
                {activeGroupInfo.tip}
              </p>
            </div>
          </div>
        )}

        {/* カードグリッド */}
        {filtered.length === 0 ? (
          <div className="rounded-2xl bg-slate-900/60 border border-slate-700/70 p-8 text-center text-xs font-bold text-slate-400">
            条件に合う漢字が見つかりませんでした。フィルタをゆるめてみてね！
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-2">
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
                  className={`relative rounded-xl p-1.5 aspect-square flex flex-col items-center justify-center transition active:scale-95 ${RARITY_CARD_STYLE[rarity]}`}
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
                      <Lock className="w-4 h-4 text-slate-600 mb-0.5" />
                      <span className="text-[10px] font-bold text-slate-400 truncate max-w-full">
                        {q.reading}
                      </span>
                    </>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* 称号バッジ一覧（18種） */}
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
