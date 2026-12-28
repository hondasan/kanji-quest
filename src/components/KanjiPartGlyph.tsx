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
 * インラインSVGで美しく補完するコンポーネント。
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
            <line x1="50" y1="8" x2="50" y2="20" strokeWidth="8" />
            <line x1="16" y1="22" x2="86" y2="22" strokeWidth="8" />
            <path d="M 20 22 L 20 56 Q 20 82 10 92" strokeWidth="8" />
          </>
        )}
        {part === '厂' && (
          <>
            <line x1="16" y1="18" x2="86" y2="18" strokeWidth="8" />
            <path d="M 20 18 L 20 54 Q 20 82 10 92" strokeWidth="8" />
          </>
        )}
        {part === '疒' && (
          <>
            <line x1="52" y1="8" x2="52" y2="20" strokeWidth="7.5" />
            <line x1="20" y1="22" x2="88" y2="22" strokeWidth="7.5" />
            <path d="M 24 22 L 24 58 Q 24 82 12 92" strokeWidth="7.5" />
            <line x1="10" y1="36" x2="21" y2="48" strokeWidth="6.5" />
            <path d="M 8 68 Q 16 62 23 56" strokeWidth="6.5" />
          </>
        )}
        {part === '尸' && (
          <>
            <path d="M 18 14 L 82 14 L 82 32 L 22 32" strokeWidth="7.5" />
            <path d="M 20 14 L 20 56 Q 20 82 10 92" strokeWidth="7.5" />
          </>
        )}
        {!['广', '厂', '疒', '尸'].includes(part) && (
          <text
            x="24"
            y="42"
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
            <path d="M 14 14 Q 24 22 28 30" strokeWidth="7.5" />
            <path d="M 8 46 L 26 46 L 14 66 Q 28 70 26 84" strokeWidth="7.5" />
            <path d="M 8 88 Q 18 80 30 84 Q 54 92 92 90" strokeWidth="8.5" />
          </>
        )}
        {part === '廴' && (
          <>
            <path d="M 10 22 L 28 22 L 15 48 L 28 48 Q 28 74 10 88" strokeWidth="7" />
            <path d="M 10 72 Q 22 86 50 90 L 92 90" strokeWidth="8" />
          </>
        )}
        {part === '走' && (
          <>
            <line x1="10" y1="22" x2="30" y2="22" strokeWidth="6" />
            <line x1="20" y1="10" x2="20" y2="42" strokeWidth="6" />
            <line x1="6" y1="42" x2="32" y2="42" strokeWidth="6" />
            <line x1="20" y1="42" x2="20" y2="74" strokeWidth="6" />
            <line x1="20" y1="58" x2="32" y2="58" strokeWidth="5.5" />
            <path d="M 14 54 Q 12 76 6 90" strokeWidth="6" />
            <path d="M 14 70 Q 34 88 92 90" strokeWidth="7.5" />
          </>
        )}
        {!['辶', '廴', '走'].includes(part) && (
          <text
            x="16"
            y="84"
            fontSize="38"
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
            {/* 左扉 */}
            <rect x="8" y="8" width="32" height="32" rx="2" strokeWidth="6.5" />
            <line x1="8" y1="24" x2="40" y2="24" strokeWidth="5.5" />
            <line x1="8" y1="8" x2="8" y2="92" strokeWidth="7" />
            {/* 右扉 */}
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

  // トレイ＆通常スロット用: 崩れやすいパーツを美しいインラインSVGで描画
  if (part === '制左') {
    return (
      <svg
        viewBox="0 0 100 100"
        className={`w-[0.95em] h-[0.95em] inline-block ${className}`}
        fill="none"
        stroke={strokeColor}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M 28 16 Q 23 30 16 40" strokeWidth="7.5" />
        <line x1="25" y1="28" x2="82" y2="28" strokeWidth="7.5" />
        <line x1="12" y1="48" x2="88" y2="48" strokeWidth="7.5" />
        <path d="M 24 62 L 24 84 M 24 64 L 78 64 L 78 82 Q 78 86 68 84" strokeWidth="7" />
        <line x1="51" y1="10" x2="51" y2="92" strokeWidth="8" />
      </svg>
    );
  }

  if (part === '杂') {
    return (
      <svg
        viewBox="0 0 100 100"
        className={`w-[0.95em] h-[0.95em] inline-block ${className}`}
        fill="none"
        stroke={strokeColor}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* 上：九 */}
        <path d="M 42 10 Q 40 36 16 46" strokeWidth="7.5" />
        <path d="M 18 24 L 66 24 L 60 40 Q 60 44 76 44 L 84 44 L 84 36" strokeWidth="7" />
        {/* 下：木 */}
        <line x1="14" y1="60" x2="86" y2="60" strokeWidth="7.5" />
        <line x1="50" y1="48" x2="50" y2="92" strokeWidth="7.5" />
        <path d="M 48 62 Q 34 78 16 88" strokeWidth="6.5" />
        <path d="M 52 62 Q 68 78 84 86" strokeWidth="6.5" />
      </svg>
    );
  }

  if (part === '辶') {
    return (
      <svg
        viewBox="0 0 100 100"
        className={`w-[0.95em] h-[0.95em] inline-block ${className}`}
        fill="none"
        stroke={strokeColor}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M 24 16 Q 36 24 42 32" strokeWidth="8" />
        <path d="M 16 48 L 40 48 L 24 68 Q 42 70 40 82" strokeWidth="8" />
        <path d="M 14 86 Q 28 76 42 82 Q 64 90 90 88" strokeWidth="8.5" />
      </svg>
    );
  }

  if (part === '廴') {
    return (
      <svg
        viewBox="0 0 100 100"
        className={`w-[0.95em] h-[0.95em] inline-block ${className}`}
        fill="none"
        stroke={strokeColor}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M 16 24 L 44 24 L 24 50 L 42 50 Q 42 74 18 88" strokeWidth="8" />
        <path d="M 18 68 Q 36 86 64 88 L 90 88" strokeWidth="8.5" />
      </svg>
    );
  }

  if (part === '广') {
    return (
      <svg
        viewBox="0 0 100 100"
        className={`w-[0.95em] h-[0.95em] inline-block ${className}`}
        fill="none"
        stroke={strokeColor}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <line x1="54" y1="10" x2="54" y2="24" strokeWidth="8.5" />
        <line x1="20" y1="26" x2="86" y2="26" strokeWidth="8.5" />
        <path d="M 24 26 L 24 58 Q 24 80 12 90" strokeWidth="8.5" />
      </svg>
    );
  }

  if (part === '厂') {
    return (
      <svg
        viewBox="0 0 100 100"
        className={`w-[0.95em] h-[0.95em] inline-block ${className}`}
        fill="none"
        stroke={strokeColor}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <line x1="20" y1="22" x2="86" y2="22" strokeWidth="8.5" />
        <path d="M 24 22 L 24 56 Q 24 80 12 90" strokeWidth="8.5" />
      </svg>
    );
  }

  if (part === '疒') {
    return (
      <svg
        viewBox="0 0 100 100"
        className={`w-[0.95em] h-[0.95em] inline-block ${className}`}
        fill="none"
        stroke={strokeColor}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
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
      <svg
        viewBox="0 0 100 100"
        className={`w-[0.95em] h-[0.95em] inline-block ${className}`}
        fill="none"
        stroke={strokeColor}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="16" y="14" width="68" height="72" rx="4" strokeWidth="8.5" />
      </svg>
    );
  }

  if (part === '氵') {
    return (
      <svg
        viewBox="0 0 100 100"
        className={`w-[0.95em] h-[0.95em] inline-block ${className}`}
        fill="none"
        stroke={strokeColor}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M 38 16 L 56 26" strokeWidth="9.5" />
        <path d="M 28 40 L 48 50" strokeWidth="9.5" />
        <path d="M 32 84 L 54 62" strokeWidth="9.5" />
      </svg>
    );
  }

  if (part === '冫') {
    return (
      <svg
        viewBox="0 0 100 100"
        className={`w-[0.95em] h-[0.95em] inline-block ${className}`}
        fill="none"
        stroke={strokeColor}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M 36 24 L 58 38" strokeWidth="10" />
        <path d="M 30 78 L 62 56" strokeWidth="10" />
      </svg>
    );
  }

  if (part === '灬') {
    return (
      <svg
        viewBox="0 0 100 100"
        className={`w-[0.95em] h-[0.95em] inline-block ${className}`}
        fill="none"
        stroke={strokeColor}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M 20 42 L 14 66" strokeWidth="9.5" />
        <path d="M 40 42 L 42 64" strokeWidth="9.5" />
        <path d="M 60 42 L 64 64" strokeWidth="9.5" />
        <path d="M 80 42 L 88 66" strokeWidth="9.5" />
      </svg>
    );
  }

  // 標準フォント描画（高視認性 Noto Sans JP）
  return (
    <span
      className={`font-kanji font-black leading-none select-none ${className}`}
    >
      {part}
    </span>
  );
};
