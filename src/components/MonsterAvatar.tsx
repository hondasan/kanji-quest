import React from 'react';
import type { MonsterKind } from '../types/game';

export type MonsterState = 'idle' | 'charging' | 'hit' | 'defeated';

interface MonsterAvatarProps {
  kind: MonsterKind;
  state?: MonsterState;
  size?: number;
  className?: string;
}

/**
 * オリジナル和風ポップ SVG モンスター
 */
export const MonsterAvatar: React.FC<MonsterAvatarProps> = ({
  kind,
  state = 'idle',
  size = 74,
  className = '',
}) => {
  const animClass =
    state === 'defeated'
      ? 'animate-monster-defeat'
      : state === 'hit'
        ? 'animate-monster-hit'
        : state === 'charging'
          ? 'animate-monster-charge'
          : 'animate-monster-idle';

  return (
    <div
      className={`inline-flex items-center justify-center ${animClass} ${className}`}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_6px_12px_rgba(0,0,0,0.5)]">
        {kind === 'lantern' && (
          <g>
            <rect x="34" y="10" width="32" height="10" rx="3" fill="#2b3048" stroke="#fcd34d" strokeWidth="2.5" />
            <ellipse cx="50" cy="54" rx="30" ry="34" fill="#e11d48" stroke="#fecdd3" strokeWidth="2.5" />
            <path d="M 22 40 Q 50 32 78 40 M 20 56 Q 50 48 80 56 M 24 72 Q 50 64 76 72" stroke="#881337" strokeWidth="2.5" fill="none" />
            <ellipse cx="38" cy="48" rx="6" ry="7" fill="#fef3c7" />
            <circle cx="39" cy="49" r="3" fill="#171a26" />
            <ellipse cx="62" cy="48" rx="6" ry="7" fill="#fef3c7" />
            <circle cx="61" cy="49" r="3" fill="#171a26" />
            <path d="M 38 66 Q 50 76 62 66" stroke="#171a26" strokeWidth="4" fill="none" strokeLinecap="round" />
            <path d="M 46 69 Q 52 84 58 70" fill="#fb7185" stroke="#171a26" strokeWidth="1.5" />
            <rect x="34" y="84" width="32" height="8" rx="3" fill="#2b3048" stroke="#fcd34d" strokeWidth="2" />
          </g>
        )}

        {kind === 'fox' && (
          <g>
            <polygon points="22,42 14,10 42,28" fill="#faf6ee" stroke="#f43f5e" strokeWidth="2.5" />
            <polygon points="78,42 86,10 58,28" fill="#faf6ee" stroke="#f43f5e" strokeWidth="2.5" />
            <polygon points="24,38 19,17 37,29" fill="#f43f5e" />
            <polygon points="76,38 81,17 63,29" fill="#f43f5e" />
            <path d="M 18 48 Q 50 18 82 48 Q 84 78 50 88 Q 16 78 18 48 Z" fill="#faf6ee" stroke="#334155" strokeWidth="3" />
            <path d="M 28 42 Q 38 48 44 42 M 72 42 Q 62 48 56 42" stroke="#f43f5e" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            <path d="M 30 56 Q 38 50 44 58" stroke="#171a26" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            <path d="M 70 56 Q 62 50 56 58" stroke="#171a26" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            <polygon points="46,66 54,66 50,72" fill="#f43f5e" />
            <path d="M 40 76 Q 50 82 60 76" stroke="#171a26" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <circle cx="50" cy="34" r="5" fill="#f59e0b" />
          </g>
        )}

        {kind === 'samurai' && (
          <g>
            <path d="M 18 32 Q 50 4 82 32" stroke="#f59e0b" strokeWidth="5" fill="none" strokeLinecap="round" />
            <polygon points="50,6 58,24 42,24" fill="#fcd34d" />
            <path d="M 20 34 Q 50 20 80 34 L 84 62 L 16 62 Z" fill="#1e293b" stroke="#f59e0b" strokeWidth="2.5" />
            <rect x="26" y="42" width="48" height="38" rx="14" fill="#334155" stroke="#94a3b8" strokeWidth="2.5" />
            <polygon points="32,54 46,58 34,62" fill="#22d3ee" />
            <polygon points="68,54 54,58 66,62" fill="#22d3ee" />
            <path d="M 36 72 L 50 68 L 64 72" stroke="#f43f5e" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            <path d="M 16 64 L 28 84 L 72 84 L 84 64" fill="#0f172a" stroke="#f59e0b" strokeWidth="2.5" />
          </g>
        )}

        {kind === 'golem' && (
          <g>
            <rect x="18" y="20" width="64" height="68" rx="10" fill="#475569" stroke="#cbd5e1" strokeWidth="3" />
            <rect x="28" y="10" width="44" height="16" rx="4" fill="#d6c5a3" stroke="#78350f" strokeWidth="2.5" />
            <line x1="36" y1="18" x2="64" y2="18" stroke="#78350f" strokeWidth="2" />
            <circle cx="38" cy="48" r="7" fill="#34d399" />
            <circle cx="62" cy="48" r="7" fill="#34d399" />
            <circle cx="38" cy="48" r="3" fill="#064e3b" />
            <circle cx="62" cy="48" r="3" fill="#064e3b" />
            <rect x="34" y="64" width="32" height="10" rx="2" fill="#1e293b" stroke="#94a3b8" strokeWidth="2" />
            <path d="M 42 64 V 74 M 50 64 V 74 M 58 64 V 74" stroke="#94a3b8" strokeWidth="2" />
            <path d="M 22 36 L 32 40 M 78 60 L 66 56" stroke="#34d399" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        )}

        {kind === 'oni' && (
          <g>
            <polygon points="30,28 24,8 42,22" fill="#fcd34d" stroke="#78350f" strokeWidth="2" />
            <polygon points="70,28 76,8 58,22" fill="#fcd34d" stroke="#78350f" strokeWidth="2" />
            <path d="M 18 46 Q 18 18 50 18 Q 82 18 82 46 Q 86 80 50 88 Q 14 80 18 46 Z" fill="#dc2626" stroke="#fca5a5" strokeWidth="2.5" />
            <path d="M 24 38 L 46 46 M 76 38 L 54 46" stroke="#171a26" strokeWidth="5" strokeLinecap="round" />
            <circle cx="38" cy="52" r="6" fill="#fef08a" stroke="#171a26" strokeWidth="2" />
            <circle cx="62" cy="52" r="6" fill="#fef08a" stroke="#171a26" strokeWidth="2" />
            <circle cx="39" cy="52" r="2.5" fill="#171a26" />
            <circle cx="61" cy="52" r="2.5" fill="#171a26" />
            <path d="M 32 70 Q 50 82 68 70" stroke="#171a26" strokeWidth="5" fill="#7f1d1d" />
            <polygon points="36,70 40,78 44,72" fill="#faf6ee" />
            <polygon points="64,70 60,78 56,72" fill="#faf6ee" />
          </g>
        )}

        {kind === 'hannya' && (
          <g>
            <path d="M 26 30 Q 16 10 34 6 Q 36 18 42 26" fill="#e2e8f0" stroke="#475569" strokeWidth="2" />
            <path d="M 74 30 Q 84 10 66 6 Q 64 18 58 26" fill="#e2e8f0" stroke="#475569" strokeWidth="2" />
            <path d="M 22 44 Q 22 22 50 22 Q 78 22 78 44 Q 76 82 50 90 Q 24 82 22 44 Z" fill="#faf6ee" stroke="#a78bfa" strokeWidth="3" />
            <path d="M 28 38 Q 38 48 46 38 M 72 38 Q 62 48 54 38" stroke="#7c3aed" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            <polygon points="32,50 45,56 34,62" fill="#f59e0b" stroke="#171a26" strokeWidth="1.5" />
            <polygon points="68,50 55,56 66,62" fill="#f59e0b" stroke="#171a26" strokeWidth="1.5" />
            <path d="M 30 72 Q 50 86 70 72 Q 50 66 30 72 Z" fill="#4c1d95" stroke="#171a26" strokeWidth="2" />
            <polygon points="38,71 42,80 46,72" fill="#fff" />
            <polygon points="62,71 58,80 54,72" fill="#fff" />
          </g>
        )}

        {kind === 'revenge' && (
          <g>
            <path d="M 50 6 Q 68 22 74 38 Q 88 54 78 74 Q 68 92 50 90 Q 32 92 22 74 Q 12 54 26 38 Q 32 22 50 6 Z" fill="#7c3aed" stroke="#c4b5fd" strokeWidth="2.5" />
            <path d="M 50 18 Q 64 32 66 48 Q 70 70 50 80 Q 30 70 34 48 Q 36 32 50 18 Z" fill="#4c1d95" />
            <polygon points="34,48 46,54 36,60" fill="#fde047" />
            <polygon points="66,48 54,54 64,60" fill="#fde047" />
            <path d="M 38 69 Q 50 63 62 69" stroke="#f43f5e" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            <circle cx="24" cy="30" r="4" fill="#c4b5fd" />
            <circle cx="78" cy="28" r="3" fill="#fde047" />
          </g>
        )}

        {kind === 'shogun' && (
          <g>
            <path d="M 10 34 Q 50 -2 90 34" stroke="#fcd34d" strokeWidth="6" fill="none" strokeLinecap="round" />
            <circle cx="50" cy="18" r="10" fill="#f43f5e" stroke="#fcd34d" strokeWidth="3" />
            <path d="M 16 36 Q 50 18 84 36 L 90 66 L 10 66 Z" fill="#0f172a" stroke="#fcd34d" strokeWidth="3" />
            <path d="M 24 44 L 76 44 L 72 82 L 50 92 L 28 82 Z" fill="#1e1b4b" stroke="#f59e0b" strokeWidth="3" />
            <polygon points="30,54 46,60 32,64" fill="#f43f5e" />
            <polygon points="70,54 54,60 68,64" fill="#f43f5e" />
            <path d="M 34 74 Q 50 68 66 74" stroke="#fcd34d" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            <circle cx="38" cy="59" r="2.2" fill="#fef08a" />
            <circle cx="62" cy="59" r="2.2" fill="#fef08a" />
          </g>
        )}
      </svg>
    </div>
  );
};
