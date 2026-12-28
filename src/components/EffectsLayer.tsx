import React from 'react';

export interface EffectPopup {
  id: number;
  text: string;
  subtext?: string;
  tone: 'gold' | 'cyan' | 'rose' | 'emerald' | 'purple';
  topPercent?: number;
}

interface EffectsLayerProps {
  slashTrigger: number;
  shockwaveTrigger: number;
  popups: EffectPopup[];
}

const TONE_CLASS: Record<EffectPopup['tone'], string> = {
  gold: 'text-amber-300 drop-shadow-[0_0_12px_rgba(245,158,11,0.9)]',
  cyan: 'text-cyan-300 drop-shadow-[0_0_12px_rgba(34,211,238,0.9)]',
  rose: 'text-rose-400 drop-shadow-[0_0_12px_rgba(244,63,94,0.9)]',
  emerald: 'text-emerald-300 drop-shadow-[0_0_12px_rgba(52,211,153,0.9)]',
  purple: 'text-violet-300 drop-shadow-[0_0_12px_rgba(167,139,250,0.9)]',
};

/**
 * 斬撃・衝撃波・フローティングダメージ／イベントテキストの演出オーバーレイ
 */
export const EffectsLayer: React.FC<EffectsLayerProps> = ({
  slashTrigger,
  shockwaveTrigger,
  popups,
}) => {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden z-40">
      {/* 斬撃スラッシュ */}
      {slashTrigger > 0 && (
        <div
          key={`slash-${slashTrigger}`}
          className="absolute inset-0 flex items-center justify-center"
        >
          <div className="relative w-72 h-24 -translate-y-28 animate-slash">
            <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-3 rounded-full bg-gradient-to-r from-transparent via-amber-200 to-transparent shadow-[0_0_24px_#fcd34d]" />
            <div className="absolute inset-x-6 top-1/2 -translate-y-1/2 h-1 rounded-full bg-white" />
          </div>
        </div>
      )}

      {/* 衝撃波リング */}
      {shockwaveTrigger > 0 && (
        <div
          key={`wave-${shockwaveTrigger}`}
          className="absolute left-1/2 top-[18%] -translate-x-1/2 -translate-y-1/2"
        >
          <div className="w-24 h-24 rounded-full border-4 border-amber-300 animate-shockwave shadow-[0_0_24px_rgba(245,158,11,0.8)]" />
        </div>
      )}

      {/* フローティング通知 */}
      {popups.map((popup) => (
        <div
          key={popup.id}
          className="absolute left-1/2 animate-float-pop text-center whitespace-nowrap"
          style={{ top: `${popup.topPercent ?? 34}%` }}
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
            <div className="text-xs font-bold text-amber-100 bg-slate-900/80 px-2.5 py-0.5 rounded-full inline-block mt-0.5 border border-amber-400/40">
              {popup.subtext}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};
