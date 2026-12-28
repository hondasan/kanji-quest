import React from 'react';
import { SLASH_STYLE_MAP } from '../data/progression';
import type { MonsterKind, SlashStyleId } from '../types/game';
import { MonsterAvatar } from './MonsterAvatar';

export interface EffectPopup {
  id: number;
  text: string;
  subtext?: string;
  tone: 'gold' | 'cyan' | 'rose' | 'emerald' | 'purple';
  topPercent?: number;
}

export interface BossCutinData {
  name: string;
  subtitle: string;
  monster: MonsterKind;
}

interface EffectsLayerProps {
  slashTrigger: number;
  shockwaveTrigger: number;
  popups: EffectPopup[];
  combo?: number;
  slashStyle?: SlashStyleId;
  feverRemainingSec?: number;
  bossCutin?: BossCutinData | null;
}

const TONE_CLASS: Record<EffectPopup['tone'], string> = {
  gold: 'text-amber-300 drop-shadow-[0_0_12px_rgba(245,158,11,0.9)]',
  cyan: 'text-cyan-300 drop-shadow-[0_0_12px_rgba(34,211,238,0.9)]',
  rose: 'text-rose-400 drop-shadow-[0_0_12px_rgba(244,63,94,0.9)]',
  emerald: 'text-emerald-300 drop-shadow-[0_0_12px_rgba(52,211,153,0.9)]',
  purple: 'text-violet-300 drop-shadow-[0_0_12px_rgba(167,139,250,0.9)]',
};

/**
 * 斬撃（5種スタイル対応）・衝撃波・コンボ段階オーラ・FEVER TIMEバナー・ボス登場カットイン・ポップアップ
 */
export const EffectsLayer: React.FC<EffectsLayerProps> = ({
  slashTrigger,
  shockwaveTrigger,
  popups,
  combo = 0,
  slashStyle = 'white',
  feverRemainingSec = 0,
  bossCutin = null,
}) => {
  const styleDef = SLASH_STYLE_MAP[slashStyle] ?? SLASH_STYLE_MAP.white;
  const isFever = feverRemainingSec > 0;
  const auraClass =
    combo >= 10 || isFever ? (combo >= 10 ? 'aura-thunder' : 'aura-fire') : combo >= 5 ? 'aura-fire' : '';

  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden z-40 ${auraClass}`}>
      {/* FEVER TIME バナー（5コンボ達成で15秒間） */}
      {isFever && (
        <div className="absolute top-[108px] left-1/2 -translate-x-1/2 z-40 px-3 py-0.5 rounded-full bg-gradient-to-r from-amber-400 via-yellow-200 to-rose-400 text-slate-950 text-[10px] font-black tracking-wider whitespace-nowrap border border-white animate-fever-banner">
          🔥 FEVER! スコア＆EXP 2倍 ({feverRemainingSec}s)
        </div>
      )}

      {/* 10コンボ雷神モードバッジ */}
      {combo >= 10 && !isFever && (
        <div className="absolute top-12 right-2 px-2 py-0.5 rounded-full text-[9px] font-black border shadow bg-cyan-500/30 border-yellow-200 text-yellow-200">
          ⚡ 雷神モード
        </div>
      )}

      {/* 斬撃スラッシュ（装備スタイル反映） */}
      {slashTrigger > 0 && (
        <div
          key={`slash-${slashTrigger}`}
          className="absolute inset-x-0 top-[6%] flex items-center justify-center"
        >
          <div className="relative w-72 h-20 animate-slash">
            <div
              className={`absolute inset-x-0 top-1/2 -translate-y-1/2 h-3.5 rounded-full bg-gradient-to-r ${styleDef.slashClass}`}
              style={{ boxShadow: styleDef.glowShadow }}
            />
            <div
              className={`absolute inset-x-6 top-1/2 -translate-y-1/2 h-1 rounded-full ${styleDef.coreClass}`}
            />
          </div>
        </div>
      )}

      {/* 衝撃波リング（装備スタイル反映） */}
      {shockwaveTrigger > 0 && (
        <div
          key={`wave-${shockwaveTrigger}`}
          className="absolute right-[18%] top-[10%] -translate-y-1/2"
        >
          <div
            className="w-16 h-16 rounded-full border-4 animate-shockwave"
            style={{
              borderColor: styleDef.ringColor,
              boxShadow: styleDef.glowShadow,
            }}
          />
        </div>
      )}

      {/* フローティング通知 */}
      {popups.map((popup) => (
        <div
          key={popup.id}
          className="absolute left-1/2 animate-float-pop text-center whitespace-nowrap"
          style={{ top: `${popup.topPercent ?? 13}%` }}
        >
          <div
            className={`font-ui font-black text-xl tracking-wide ${TONE_CLASS[popup.tone]}`}
            style={{
              WebkitTextStroke: '1px rgba(15, 19, 32, 0.85)',
            }}
          >
            {popup.text}
          </div>
          {popup.subtext && (
            <div className="text-[11px] font-bold text-amber-100 bg-slate-900/85 px-2.5 py-0.5 rounded-full inline-block mt-0.5 border border-amber-400/40">
              {popup.subtext}
            </div>
          )}
        </div>
      ))}

      {/* ボス登場カットイン */}
      {bossCutin && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/55">
          <div className="w-full py-5 bg-gradient-to-r from-rose-950/95 via-rose-800/95 to-amber-900/95 border-y-4 border-amber-300 shadow-[0_0_40px_rgba(244,63,94,0.8)] animate-boss-cutin-bar flex items-center justify-center gap-4 px-4">
            <div className="shrink-0">
              <MonsterAvatar kind={bossCutin.monster} state="charging" size={76} />
            </div>
            <div className="animate-boss-cutin-text text-left">
              <div className="text-xs font-black tracking-[0.22em] text-amber-300">
                WARNING! ボス出現
              </div>
              <div className="font-brush text-3xl text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]">
                {bossCutin.name}
              </div>
              <div className="text-[11px] font-bold text-amber-100/90 mt-0.5">
                {bossCutin.subtitle}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
