import React from 'react';
import { BookOpen, AlertTriangle, Sparkles, X } from 'lucide-react';
import type { KanjiProgress, KanjiQuestion } from '../types/game';
import { getKanjiRarity, LAYOUT_LABEL } from '../utils/gameLogic';
import { KanjiPartGlyph } from './KanjiPartGlyph';

interface KanjiDetailModalProps {
  question: KanjiQuestion;
  progress?: KanjiProgress;
  onClose: () => void;
}

const RARITY_LABELS = {
  none: { label: '未登録', badge: 'bg-slate-700 text-slate-300' },
  bronze: { label: '銅', badge: 'bg-amber-800/80 text-amber-200 border border-amber-500/60' },
  silver: { label: '銀', badge: 'bg-slate-500/80 text-white border border-slate-300/80' },
  gold: { label: '金', badge: 'bg-amber-500/90 text-slate-950 border border-yellow-200' },
  rainbow: { label: '虹ホロ', badge: 'bg-gradient-to-r from-rose-400 via-amber-300 to-cyan-400 text-slate-950 font-black' },
};

export const KanjiDetailModal: React.FC<KanjiDetailModalProps> = ({
  question,
  progress,
  onClose,
}) => {
  const rarity = getKanjiRarity(progress);
  const rarityInfo = RARITY_LABELS[rarity];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`relative w-full max-w-md rounded-2xl bg-[#161c2e] border border-amber-400/40 shadow-2xl overflow-hidden ${
          rarity === 'rainbow' ? 'rainbow-holo' : ''
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative z-10 p-5 max-h-[88dvh] overflow-y-auto scroll-subtle">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 p-2 rounded-full bg-slate-800/90 hover:bg-slate-700 text-slate-200 transition"
            aria-label="閉じる"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-4 mb-4">
            <div className="washi-tile w-24 h-24 rounded-2xl flex items-center justify-center shrink-0">
              <span className="font-brush text-6xl text-slate-900 leading-none">
                {question.kanji}
              </span>
            </div>
            <div className="min-w-0 pr-6">
              <div className="flex flex-wrap items-center gap-1.5 mb-1">
                <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${rarityInfo.badge}`}>
                  {rarityInfo.label}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-indigo-500/25 text-indigo-200 border border-indigo-400/40">
                  小{question.grade} / 漢検5級
                </span>
              </div>
              <div className="text-lg font-black text-amber-300 tracking-wide">
                {question.reading}
              </div>
              <div className="text-xs text-slate-300 mt-1">
                {question.prompt.replace('［ ］', `［${question.kanji}］`)}
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-slate-900/70 border border-slate-700/80 p-3 mb-3">
            <div className="text-[11px] font-bold text-slate-400 mb-2 flex items-center justify-between">
              <span>
                {question.layout === 'single' ? '見きわめポイント（類字比較）' : '部品のくみあわせ'}
              </span>
              <span className="text-cyan-300">{LAYOUT_LABEL[question.layout]}</span>
            </div>
            {question.layout === 'single' ? (
              <div className="flex items-center justify-center gap-2 flex-wrap">
                <div className="flex flex-col items-center gap-0.5">
                  <div className="w-12 h-12 rounded-xl bg-amber-500/20 border-2 border-amber-400 flex items-center justify-center font-brush text-3xl text-amber-200">
                    {question.kanji}
                  </div>
                  <span className="text-[9px] font-black text-amber-300">正解</span>
                </div>
                <span className="text-slate-500 font-black text-sm">vs</span>
                {question.dummies.slice(0, 3).map((d) => (
                  <div key={d} className="flex flex-col items-center gap-0.5">
                    <div className="w-12 h-12 rounded-xl bg-slate-800 border border-slate-600 flex items-center justify-center font-kanji text-2xl font-bold text-slate-300">
                      {d}
                    </div>
                    <span className="text-[9px] font-bold text-slate-500">注意</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center justify-center gap-2 flex-wrap">
                {question.slots.map((slot, idx) => (
                  <React.Fragment key={`${slot}-${idx}`}>
                    {idx > 0 && (
                      <span className="text-amber-400 font-black text-lg">+</span>
                    )}
                    <div className="washi-tile w-12 h-12 rounded-xl flex items-center justify-center text-2xl">
                      <KanjiPartGlyph part={slot} />
                    </div>
                  </React.Fragment>
                ))}
                <span className="text-amber-400 font-black text-lg">=</span>
                <div className="w-12 h-12 rounded-xl bg-amber-500/20 border-2 border-amber-400 flex items-center justify-center font-brush text-3xl text-amber-200">
                  {question.kanji}
                </div>
              </div>
            )}
          </div>

          <div className="rounded-xl bg-cyan-950/40 border border-cyan-500/35 p-3 mb-3">
            <div className="flex items-center gap-1.5 text-cyan-300 font-bold text-xs mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>部首：{question.radical.name}</span>
              <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-200">
                {question.radical.group}
              </span>
            </div>
            <p className="text-sm text-cyan-50 font-medium leading-relaxed">
              {question.radical.meaning}
            </p>
          </div>

          <div className="rounded-xl bg-slate-900/70 border border-slate-700/80 p-3 mb-3">
            <div className="flex items-center gap-1.5 text-amber-300 font-bold text-xs mb-1">
              <BookOpen className="w-3.5 h-3.5" />
              <span>成り立ち</span>
            </div>
            <p className="text-sm text-slate-100 leading-relaxed">
              {question.etymology}
            </p>
          </div>

          {question.confusable && (
            <div className="rounded-xl bg-rose-950/40 border border-rose-500/40 p-3 mb-3">
              <div className="flex items-center gap-1.5 text-rose-300 font-bold text-xs mb-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>まちがえ注意・同音異義語</span>
              </div>
              <p className="text-sm text-rose-100 leading-relaxed">
                {question.confusable}
              </p>
            </div>
          )}

          <div className="grid grid-cols-3 gap-2 text-center mt-3">
            <div className="rounded-xl bg-slate-800/80 py-2 px-1">
              <div className="text-[10px] text-slate-400">クリア回数</div>
              <div className="text-lg font-black text-amber-300">
                {progress?.solvedCount ?? 0}
              </div>
            </div>
            <div className="rounded-xl bg-slate-800/80 py-2 px-1">
              <div className="text-[10px] text-slate-400">ノーミス</div>
              <div className="text-lg font-black text-emerald-300">
                {progress?.noMissCount ?? 0}
              </div>
            </div>
            <div className="rounded-xl bg-slate-800/80 py-2 px-1">
              <div className="text-[10px] text-slate-400">にがて度</div>
              <div
                className={`text-lg font-black ${
                  (progress?.weakScore ?? 0) > 0
                    ? 'text-rose-400'
                    : 'text-slate-300'
                }`}
              >
                {progress?.weakScore ?? 0}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
