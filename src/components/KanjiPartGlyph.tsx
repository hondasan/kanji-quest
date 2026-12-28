import React from 'react';

export type GlyphVariant =
  | 'tile'
  | 'slot-normal'
  | 'slot-tare'
  | 'slot-nyo'
  | 'slot-kamae';

interface KanjiPartGlyphProps {
  part: string;
  variant?: GlyphVariant;
  className?: string;
}

/**
 * 変形部首・外枠パーツ（たれ・にょう・かまえ）や単体フォントで崩れやすい部品を
 * 高精度インラインSVGで補完するコンポーネント。
 */
export const KanjiPartGlyph: React.FC<KanjiPartGlyphProps> = ({
  part,
  variant = 'tile',
  className = '',
}) => {
  const strokeColor = 'currentColor';

  // 外枠スロット専用SVG描画（内側スロットを綺麗に包み込む）
  if (variant === 'slot-tare') {
    return (
      <svg
        viewBox="0 0 100 100"
        className={`w-full h-full ${className}`}
        fill="none"
        stroke={strokeColor}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {part === '广' && (
          <>
            <line x1="50" y1="6" x2="50" y2="18" strokeWidth="8" />
            <line x1="14" y1="19" x2="88" y2="19" strokeWidth="8" />
            <path d="M 18 19 L 18 58 Q 18 82 8 92" strokeWidth="8" />
          </>
        )}
        {part === '厂' && (
          <>
            <line x1="14" y1="16" x2="88" y2="16" strokeWidth="8" />
            <path d="M 18 16 L 18 56 Q 18 82 8 92" strokeWidth="8" />
          </>
        )}
        {part === '疒' && (
          <>
            <line x1="52" y1="6" x2="52" y2="18" strokeWidth="7.5" />
            <line x1="18" y1="19" x2="88" y2="19" strokeWidth="7.5" />
            <path d="M 22 19 L 22 58 Q 22 82 10 92" strokeWidth="7.5" />
            <line x1="8" y1="34" x2="19" y2="46" strokeWidth="6.5" />
            <path d="M 6 68 Q 14 62 21 56" strokeWidth="6.5" />
          </>
        )}
        {part === '尸' && (
          <>
            <path d="M 16 12 L 84 12 L 84 26 L 20 26" strokeWidth="7" />
            <path d="M 18 12 L 18 58 Q 18 82 8 92" strokeWidth="7.5" />
          </>
        )}
        {!['广', '厂', '疒', '尸'].includes(part) && (
          <text
            x="22"
            y="40"
            fontSize="34"
            fontWeight="900"
            fill="currentColor"
            stroke="none"
            className="font-kanji"
          >
            {part}
          </text>
        )}
      </svg>
    );
  }

  if (variant === 'slot-nyo') {
    return (
      <svg
        viewBox="0 0 100 100"
        className={`w-full h-full ${className}`}
        fill="none"
        stroke={strokeColor}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {part === '辶' && (
          <>
            <path d="M 12 14 Q 22 22 26 30" strokeWidth="7.5" />
            <path d="M 7 46 L 24 46 L 12 66 Q 26 70 24 84" strokeWidth="7.5" />
            <path d="M 7 88 Q 18 80 30 85 Q 54 92 93 90" strokeWidth="8.5" />
          </>
        )}
        {part === '廴' && (
          <>
            <path d="M 8 22 L 26 22 L 13 48 L 26 48 Q 26 74 8 88" strokeWidth="7" />
            <path d="M 8 72 Q 20 86 50 90 L 93 90" strokeWidth="8" />
          </>
        )}
        {part === '走' && (
          <>
            <line x1="8" y1="22" x2="28" y2="22" strokeWidth="5.8" />
            <line x1="18" y1="10" x2="18" y2="42" strokeWidth="5.8" />
            <line x1="5" y1="42" x2="29" y2="42" strokeWidth="5.8" />
            <line x1="18" y1="42" x2="18" y2="74" strokeWidth="5.8" />
            <line x1="18" y1="58" x2="29" y2="58" strokeWidth="5.2" />
            <path d="M 12 54 Q 10 76 5 90" strokeWidth="5.8" />
            <path d="M 12 72 Q 34 89 93 90" strokeWidth="7.5" />
          </>
        )}
        {part === '是' && (
          <>
            <rect x="8" y="10" width="22" height="22" rx="2" strokeWidth="4.5" />
            <line x1="8" y1="21" x2="30" y2="21" strokeWidth="4" />
            <line x1="5" y1="42" x2="33" y2="42" strokeWidth="5" />
            <line x1="19" y1="42" x2="19" y2="74" strokeWidth="5" />
            <line x1="19" y1="58" x2="30" y2="58" strokeWidth="4.5" />
            <path d="M 12 56 Q 10 76 6 90" strokeWidth="5" />
            <path d="M 12 74 Q 34 89 93 90" strokeWidth="7" />
          </>
        )}
        {!['辶', '廴', '走', '是'].includes(part) && (
          <text
            x="16"
            y="84"
            fontSize="36"
            fontWeight="900"
            fill="currentColor"
            stroke="none"
            className="font-kanji"
          >
            {part}
          </text>
        )}
      </svg>
    );
  }

  if (variant === 'slot-kamae') {
    return (
      <svg
        viewBox="0 0 100 100"
        className={`w-full h-full ${className}`}
        fill="none"
        stroke={strokeColor}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {part === '囗' && (
          <rect x="8" y="8" width="84" height="84" rx="4" strokeWidth="8" />
        )}
        {part === '門' && (
          <>
            <rect x="8" y="8" width="32" height="32" rx="2" strokeWidth="6.5" />
            <line x1="8" y1="24" x2="40" y2="24" strokeWidth="5.5" />
            <line x1="8" y1="8" x2="8" y2="92" strokeWidth="7" />
            <rect x="60" y="8" width="32" height="32" rx="2" strokeWidth="6.5" />
            <line x1="60" y1="24" x2="92" y2="24" strokeWidth="5.5" />
            <path d="M 92 8 L 92 88 Q 92 93 82 91" strokeWidth="7" />
          </>
        )}
        {!['囗', '門'].includes(part) && (
          <text
            x="50"
            y="24"
            textAnchor="middle"
            fontSize="24"
            fontWeight="900"
            fill="currentColor"
            stroke="none"
            className="font-kanji"
          >
            {part}
          </text>
        )}
      </svg>
    );
  }

  // トレイ＆通常スロット用 SVG 補完（単体文字で崩れやすい変形部首）
  if (part === '辶') {
    return (
      <svg viewBox="0 0 100 100" className={`w-[0.95em] h-[0.95em] inline-block ${className}`} fill="none" stroke={strokeColor} strokeLinecap="round" strokeLinejoin="round">
        <path d="M 24 16 Q 36 24 42 32" strokeWidth="8" />
        <path d="M 16 48 L 40 48 L 24 68 Q 42 70 40 82" strokeWidth="8" />
        <path d="M 14 86 Q 28 76 42 82 Q 64 90 90 88" strokeWidth="8.5" />
      </svg>
    );
  }

  if (part === '廴') {
    return (
      <svg viewBox="0 0 100 100" className={`w-[0.95em] h-[0.95em] inline-block ${className}`} fill="none" stroke={strokeColor} strokeLinecap="round" strokeLinejoin="round">
        <path d="M 16 24 L 44 24 L 24 50 L 42 50 Q 42 74 18 88" strokeWidth="8" />
        <path d="M 18 68 Q 36 86 64 88 L 90 88" strokeWidth="8.5" />
      </svg>
    );
  }

  if (part === '广') {
    return (
      <svg viewBox="0 0 100 100" className={`w-[0.95em] h-[0.95em] inline-block ${className}`} fill="none" stroke={strokeColor} strokeLinecap="round" strokeLinejoin="round">
        <line x1="54" y1="10" x2="54" y2="24" strokeWidth="8.5" />
        <line x1="20" y1="26" x2="86" y2="26" strokeWidth="8.5" />
        <path d="M 24 26 L 24 58 Q 24 80 12 90" strokeWidth="8.5" />
      </svg>
    );
  }

  if (part === '厂') {
    return (
      <svg viewBox="0 0 100 100" className={`w-[0.95em] h-[0.95em] inline-block ${className}`} fill="none" stroke={strokeColor} strokeLinecap="round" strokeLinejoin="round">
        <line x1="20" y1="22" x2="86" y2="22" strokeWidth="8.5" />
        <path d="M 24 22 L 24 56 Q 24 80 12 90" strokeWidth="8.5" />
      </svg>
    );
  }

  if (part === '疒') {
    return (
      <svg viewBox="0 0 100 100" className={`w-[0.95em] h-[0.95em] inline-block ${className}`} fill="none" stroke={strokeColor} strokeLinecap="round" strokeLinejoin="round">
        <line x1="56" y1="10" x2="56" y2="24" strokeWidth="8" />
        <line x1="26" y1="26" x2="88" y2="26" strokeWidth="8" />
        <path d="M 30 26 L 30 58 Q 30 80 16 90" strokeWidth="8" />
        <line x1="12" y1="38" x2="26" y2="50" strokeWidth="7" />
        <path d="M 10 70 Q 19 64 28 56" strokeWidth="7" />
      </svg>
    );
  }

  if (part === '囗') {
    return (
      <svg viewBox="0 0 100 100" className={`w-[0.95em] h-[0.95em] inline-block ${className}`} fill="none" stroke={strokeColor} strokeLinecap="round" strokeLinejoin="round">
        <rect x="16" y="14" width="68" height="72" rx="4" strokeWidth="8.5" />
      </svg>
    );
  }

  if (part === '氵') {
    return (
      <svg viewBox="0 0 100 100" className={`w-[0.95em] h-[0.95em] inline-block ${className}`} fill="none" stroke={strokeColor} strokeLinecap="round" strokeLinejoin="round">
        <path d="M 38 16 L 56 26" strokeWidth="9.5" />
        <path d="M 28 40 L 48 50" strokeWidth="9.5" />
        <path d="M 32 84 L 54 62" strokeWidth="9.5" />
      </svg>
    );
  }

  if (part === '冫') {
    return (
      <svg viewBox="0 0 100 100" className={`w-[0.95em] h-[0.95em] inline-block ${className}`} fill="none" stroke={strokeColor} strokeLinecap="round" strokeLinejoin="round">
        <path d="M 36 24 L 58 38" strokeWidth="10" />
        <path d="M 30 78 L 62 56" strokeWidth="10" />
      </svg>
    );
  }

  if (part === '灬') {
    return (
      <svg viewBox="0 0 100 100" className={`w-[0.95em] h-[0.95em] inline-block ${className}`} fill="none" stroke={strokeColor} strokeLinecap="round" strokeLinejoin="round">
        <path d="M 20 42 L 14 66" strokeWidth="9.5" />
        <path d="M 40 42 L 42 64" strokeWidth="9.5" />
        <path d="M 60 42 L 64 64" strokeWidth="9.5" />
        <path d="M 80 42 L 88 66" strokeWidth="9.5" />
      </svg>
    );
  }

  if (part === '艹') {
    return (
      <svg viewBox="0 0 100 100" className={`w-[0.95em] h-[0.95em] inline-block ${className}`} fill="none" stroke={strokeColor} strokeLinecap="round" strokeLinejoin="round">
        <line x1="12" y1="48" x2="88" y2="48" strokeWidth="9" />
        <line x1="34" y1="24" x2="34" y2="68" strokeWidth="9" />
        <line x1="66" y1="24" x2="66" y2="68" strokeWidth="9" />
      </svg>
    );
  }

  if (part === '⺮') {
    return (
      <svg viewBox="0 0 100 100" className={`w-[0.95em] h-[0.95em] inline-block ${className}`} fill="none" stroke={strokeColor} strokeLinecap="round" strokeLinejoin="round">
        <path d="M 28 20 Q 22 44 12 62" strokeWidth="8" />
        <line x1="23" y1="36" x2="46" y2="36" strokeWidth="8" />
        <line x1="32" y1="36" x2="38" y2="56" strokeWidth="7.5" />
        <path d="M 64 20 Q 58 44 50 62" strokeWidth="8" />
        <line x1="60" y1="36" x2="88" y2="36" strokeWidth="8" />
        <line x1="70" y1="36" x2="76" y2="56" strokeWidth="7.5" />
      </svg>
    );
  }

  if (part === '宀') {
    return (
      <svg viewBox="0 0 100 100" className={`w-[0.95em] h-[0.95em] inline-block ${className}`} fill="none" stroke={strokeColor} strokeLinecap="round" strokeLinejoin="round">
        <line x1="50" y1="22" x2="50" y2="38" strokeWidth="9" />
        <path d="M 16 58 L 16 40 L 84 40 L 84 58" strokeWidth="9" />
      </svg>
    );
  }

  if (part === '罒') {
    return (
      <svg viewBox="0 0 100 100" className={`w-[0.95em] h-[0.95em] inline-block ${className}`} fill="none" stroke={strokeColor} strokeLinecap="round" strokeLinejoin="round">
        <rect x="12" y="28" width="76" height="36" rx="2" strokeWidth="8" />
        <line x1="37" y1="28" x2="37" y2="64" strokeWidth="7.5" />
        <line x1="63" y1="28" x2="63" y2="64" strokeWidth="7.5" />
      </svg>
    );
  }

  if (part === '扌') {
    return (
      <svg viewBox="0 0 100 100" className={`w-[0.95em] h-[0.95em] inline-block ${className}`} fill="none" stroke={strokeColor} strokeLinecap="round" strokeLinejoin="round">
        <line x1="28" y1="30" x2="72" y2="30" strokeWidth="8.5" />
        <path d="M 52 12 L 52 84 Q 52 92 40 88" strokeWidth="8.5" />
        <path d="M 24 64 L 74 46" strokeWidth="8.5" />
      </svg>
    );
  }

  if (part === '亻') {
    return (
      <svg viewBox="0 0 100 100" className={`w-[0.95em] h-[0.95em] inline-block ${className}`} fill="none" stroke={strokeColor} strokeLinecap="round" strokeLinejoin="round">
        <path d="M 64 12 Q 48 42 26 62" strokeWidth="8.5" />
        <line x1="54" y1="34" x2="54" y2="90" strokeWidth="8.5" />
      </svg>
    );
  }

  if (part === '彳') {
    return (
      <svg viewBox="0 0 100 100" className={`w-[0.95em] h-[0.95em] inline-block ${className}`} fill="none" stroke={strokeColor} strokeLinecap="round" strokeLinejoin="round">
        <path d="M 64 12 Q 50 28 30 40" strokeWidth="8.5" />
        <path d="M 68 34 Q 50 56 26 70" strokeWidth="8.5" />
        <line x1="54" y1="52" x2="54" y2="90" strokeWidth="8.5" />
      </svg>
    );
  }

  if (part === '刂') {
    return (
      <svg viewBox="0 0 100 100" className={`w-[0.95em] h-[0.95em] inline-block ${className}`} fill="none" stroke={strokeColor} strokeLinecap="round" strokeLinejoin="round">
        <line x1="36" y1="24" x2="36" y2="64" strokeWidth="8.5" />
        <path d="M 64 12 L 64 82 Q 64 92 50 86" strokeWidth="8.5" />
      </svg>
    );
  }

  return (
    <span className={`font-kanji font-black leading-none select-none ${className}`}>
      {part}
    </span>
  );
};
