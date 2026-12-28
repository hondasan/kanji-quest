import React, { useState } from 'react';
import {
  BookOpen,
  Check,
  Coins,
  Crown,
  Dumbbell,
  Flame,
  Infinity as InfinityIcon,
  Lock,
  Sparkles,
  Star,
  Swords,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BADGES } from '../data/badges';
import { KANJI_QUESTIONS } from '../data/kanjiQuestions';
import { getLevelInfo, SLASH_STYLES } from '../data/progression';
import { STAGE_PARTS, STAGES } from '../data/stages';
import type { PlayerSaveData, SlashStyleId } from '../types/game';
import { getWeakKanjiCount } from '../utils/storage';

interface HomeScreenProps {
  save: PlayerSaveData;
  onStartSolo: (stageId: string) => void;
  onStartDojo: () => void;
  onStartEndless: () => void;
  onOpenP2PLobby: () => void;
  onOpenEncyclopedia: () => void;
  onToggleMute: () => void;
  onClaimMission: (missionId: string) => void;
  onSelectSlash: (slashId: SlashStyleId) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  save,
  onStartSolo,
  onStartDojo,
  onStartEndless,
  onOpenP2PLobby,
  onOpenEncyclopedia,
  onToggleMute,
  onClaimMission,
  onSelectSlash,
}) => {
  const [selectedPart, setSelectedPart] = useState<1 | 2 | 3>(1);
  const [showSlashPicker, setShowSlashPicker] = useState(false);

  const totalKanji = KANJI_QUESTIONS.length;
  const collectedCount = KANJI_QUESTIONS.filter(
    (q) => (save.kanjiProgress[q.id]?.solvedCount ?? 0) >= 1,
  ).length;
  const weakCount = getWeakKanjiCount(save);
  const clearedStagesCount = STAGES.filter((s) => save.stages[s.id]?.cleared).length;
  const levelInfo = getLevelInfo(save.exp);
  const partStages = STAGES.filter((s) => s.part === selectedPart);

  const claimableMissionCount = save.dailyMissions.missions.filter(
    (m) => !m.claimed && m.progress >= m.target,
  ).length;

  return (
    <div className="min-h-[100dvh] bg-washi-dark overflow-y-auto scroll-subtle">
      <div className="max-w-lg mx-auto px-4 pt-4 pb-8 flex flex-col gap-3">
        {/* ヘッダー */}
        <header className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/45 text-[10px] font-black text-amber-200 mb-1">
              <span>漢検5級 完全対応</span>
              <span className="opacity-50">|</span>
              <span>全{totalKanji}字・小5/6完全網羅</span>
            </div>
            <h1 className="font-brush text-[26px] sm:text-4xl text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-100 to-rose-300 tracking-wide leading-tight drop-shadow whitespace-nowrap">
              漢字部品パズルバトル
            </h1>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            className="p-2.5 rounded-xl bg-slate-800/90 border border-slate-700 hover:bg-slate-700 text-slate-200 shrink-0 transition"
            aria-label={save.muted ? '効果音オン' : '効果音をオフ'}
          >
            {save.muted ? (
              <VolumeX className="w-5 h-5 text-slate-400" />
            ) : (
              <Volume2 className="w-5 h-5 text-amber-300" />
            )}
          </button>
        </header>

        {/* 剣士プロフィールカード（Lv / 段位 / EXPバー / 小判 / ストリーク🔥 / 斬撃着せ替え） */}
        <div className="rounded-2xl bg-[#181e30]/95 border border-amber-400/40 p-3 shadow-lg">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <div className="flex items-center gap-2 min-w-0">
              <span className="px-2 py-0.5 rounded-lg bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 text-xs font-black shrink-0">
                Lv.{levelInfo.level}
              </span>
              <span
                className={`text-xs font-black text-transparent bg-clip-text bg-gradient-to-r ${levelInfo.rank.badgeColor} truncate`}
              >
                {levelInfo.rank.title}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0 text-[11px] font-black">
              <span className="inline-flex items-center gap-0.5 text-yellow-300">
                <Coins className="w-3.5 h-3.5" />
                {save.koban}
              </span>
              <span className="inline-flex items-center gap-0.5 text-orange-300">
                <Flame className="w-3.5 h-3.5" />
                {save.streakDays}日
              </span>
            </div>
          </div>

          {/* EXPバー */}
          <div className="flex items-center gap-2 mb-2">
            <div className="flex-1 h-2 rounded-full bg-slate-800 overflow-hidden border border-slate-700">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 via-amber-300 to-rose-400 transition-all duration-500"
                style={{ width: `${levelInfo.progressPct}%` }}
              />
            </div>
            <span className="text-[10px] font-bold text-slate-300 shrink-0">
              {levelInfo.currentLevelExp}/{levelInfo.nextLevelExp}
            </span>
          </div>

          {/* ミニ統計 + 斬撃着せ替えトグル */}
          <div className="flex items-center justify-between gap-2 text-[10px] font-bold text-slate-300">
            <div className="flex items-center gap-2.5">
              <span>図鑑 <strong className="text-amber-300">{collectedCount}</strong>/{totalKanji}</span>
              <span>巻 <strong className="text-emerald-300">{clearedStagesCount}</strong>/{STAGES.length}</span>
              <span>称号 <strong className="text-cyan-300">{save.unlockedBadges.length}</strong>/{BADGES.length}</span>
            </div>

            <button
              type="button"
              onClick={() => setShowSlashPicker((v) => !v)}
              className="px-2 py-0.5 rounded-lg bg-slate-800 border border-amber-400/40 text-amber-200 inline-flex items-center gap-1 hover:bg-slate-700 transition"
            >
              <Sparkles className="w-3 h-3" />
              <span>
                斬撃：{SLASH_STYLES.find((s) => s.id === save.equippedSlash)?.name}
              </span>
            </button>
          </div>

          {/* 斬撃エフェクト5種ワンタップ着せ替えパネル */}
          {showSlashPicker && (
            <div className="mt-2.5 pt-2.5 border-t border-slate-700/80 grid grid-cols-5 gap-1.5">
              {SLASH_STYLES.map((st) => {
                const unlocked = save.unlockedSlashes.includes(st.id);
                const equipped = save.equippedSlash === st.id;
                const canBuy = !unlocked && save.koban >= st.costKoban;

                return (
                  <button
                    key={st.id}
                    type="button"
                    disabled={!unlocked && !canBuy}
                    onClick={() => onSelectSlash(st.id)}
                    className={`rounded-xl p-1.5 border flex flex-col items-center gap-1 transition active:scale-95 ${
                      equipped
                        ? 'bg-amber-400/20 border-amber-300 shadow'
                        : unlocked
                          ? 'bg-slate-900/80 border-slate-600 hover:border-amber-300/60'
                          : canBuy
                            ? 'bg-slate-900/80 border-yellow-400/60 hover:bg-yellow-500/15'
                            : 'bg-slate-900/40 border-slate-800 opacity-50'
                    }`}
                  >
                    <div
                      className={`w-full h-2.5 rounded-full bg-gradient-to-r ${st.previewGradient}`}
                    />
                    <span className="text-[10px] font-black text-white leading-none">
                      {st.name}
                    </span>
                    <span className="text-[9px] font-bold leading-none text-slate-300">
                      {equipped ? (
                        <Check className="w-3 h-3 text-amber-300 inline" />
                      ) : unlocked ? (
                        '装着'
                      ) : (
                        <span className={canBuy ? 'text-yellow-300' : 'text-slate-500'}>
                          <Lock className="w-2.5 h-2.5 inline mr-0.5" />
                          {st.costKoban}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* きょうの任務（毎日3つ） */}
        <section className="rounded-2xl bg-[#181e30]/90 border border-cyan-500/35 p-3">
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-black text-xs text-cyan-200 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              きょうの任務（毎日リセット）
            </h2>
            {claimableMissionCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[9px] font-black animate-pulse">
                受取可 {claimableMissionCount}件!
              </span>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            {save.dailyMissions.missions.map((m) => {
              const done = m.progress >= m.target;
              const pct = Math.min(100, Math.round((m.progress / m.target) * 100));

              return (
                <div
                  key={m.id}
                  className={`rounded-xl px-2.5 py-2 border flex items-center gap-2.5 ${
                    m.claimed
                      ? 'bg-slate-900/40 border-slate-800 opacity-60'
                      : done
                        ? 'bg-amber-950/45 border-amber-400/70'
                        : 'bg-slate-900/70 border-slate-700/70'
                  }`}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                      <span className="text-white truncate">{m.title}</span>
                      <span className="text-[10px] text-slate-300 shrink-0">
                        {m.progress}/{m.target}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden mt-1">
                      <div
                        className={`h-full transition-all duration-500 ${
                          done ? 'bg-amber-400' : 'bg-cyan-400'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  {m.claimed ? (
                    <span className="px-2 py-1 rounded-lg bg-slate-800 text-slate-400 text-[10px] font-black shrink-0">
                      済
                    </span>
                  ) : done ? (
                    <button
                      type="button"
                      onClick={() => onClaimMission(m.id)}
                      className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 text-[10px] font-black shrink-0 shadow animate-pulse active:scale-95 transition"
                    >
                      受け取る
                    </button>
                  ) : (
                    <span className="text-[9px] font-bold text-amber-200/90 text-right leading-tight shrink-0">
                      +{m.rewardKoban}小判
                      <br />+{m.rewardExp}EXP
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* メインサブモード（P2P / エンドレス / にがて / 図鑑） */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onOpenP2PLobby}
            className="rounded-2xl p-3 bg-gradient-to-br from-rose-600/90 to-amber-500/90 border border-amber-200/70 shadow-lg text-left hover:brightness-110 active:scale-[0.98] transition"
          >
            <div className="flex items-center justify-between mb-1">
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
            <div className="flex items-center justify-between mb-1">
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
            <div className="w-8 h-8 rounded-lg bg-violet-500/25 flex items-center justify-center mb-1">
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
            <div className="w-8 h-8 rounded-lg bg-cyan-500/25 flex items-center justify-center mb-1">
              <BookOpen className="w-4.5 h-4.5 text-cyan-300" />
            </div>
            <div className="font-black text-sm text-white">部首図鑑 {KANJI_QUESTIONS.length}字</div>
            <div className="text-[10px] text-cyan-200/80">小5全193・小6全191</div>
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
