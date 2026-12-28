import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Eye, Lightbulb, Sparkles, Trash2 } from 'lucide-react';
import type { KanjiQuestion, TrayPiece } from '../types/game';
import { sound } from '../utils/sound';
import { KanjiPartGlyph } from './KanjiPartGlyph';

interface PuzzleBoardProps {
  question: KanjiQuestion;
  trayPieces: TrayPiece[];
  combo: number;
  skillCharge: number; // 0..5（5で必殺満タン）
  hintShown: boolean;
  disabled?: boolean;
  onRequestPenaltyHint: () => void;
  onUseSkillEliminateDummies: () => void;
  onUseSkillFreeHint: () => void;
  onSolved: () => void;
  onMistake: () => void;
  onSlotsChange?: (filledCount: number, totalSlots: number) => void;
}

interface DragState {
  pieceId: string;
  pieceText: string;
  fromSlotIndex: number | null;
  pointerId: number;
  pointerType: string;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  isDragging: boolean;
}

const LAYOUT_BADGE: Record<KanjiQuestion['layout'], string> = {
  lr: '左右',
  tb: '上下',
  lcr: '左中右',
  tare: 'たれ',
  nyo: 'にょう',
  kamae: 'かまえ',
};

/**
 * 漢字パズル盤面（中段35%）＋部品トレイ（下段35%）
 * Pointer Events によるドラッグ＆ドロップ（タッチ時-40pxオフセット＆マグネット吸着）と
 * タップ最速入力を完全両立する。
 */
export const PuzzleBoard: React.FC<PuzzleBoardProps> = ({
  question,
  trayPieces,
  skillCharge,
  hintShown,
  disabled = false,
  onRequestPenaltyHint,
  onUseSkillEliminateDummies,
  onUseSkillFreeHint,
  onSolved,
  onMistake,
  onSlotsChange,
}) => {
  const slotCount = question.slots.length;
  const [placed, setPlaced] = useState<(TrayPiece | null)[]>(() =>
    Array(slotCount).fill(null),
  );
  const [phase, setPhase] = useState<'playing' | 'converging' | 'wrong'>('playing');
  const [hoverSlot, setHoverSlot] = useState<number | null>(null);
  const [drag, setDrag] = useState<DragState | null>(null);

  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const timersRef = useRef<number[]>([]);
  const dragRef = useRef<DragState | null>(null);
  const placedRef = useRef<(TrayPiece | null)[]>(placed);

  placedRef.current = placed;

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  // 問題切替時に盤面リセット
  useEffect(() => {
    clearTimers();
    const fresh = Array<TrayPiece | null>(question.slots.length).fill(null);
    setPlaced(fresh);
    placedRef.current = fresh;
    setPhase('playing');
    setHoverSlot(null);
    setDrag(null);
    dragRef.current = null;
    onSlotsChange?.(0, question.slots.length);
  }, [question.id, question.slots.length, clearTimers, onSlotsChange]);

  // 消去スキルでトレイ上のダミーが消されたら、誤って装着済みでも除去
  useEffect(() => {
    const eliminatedIds = new Set(
      trayPieces.filter((p) => p.eliminated).map((p) => p.id),
    );
    if (eliminatedIds.size === 0) return;
    setPlaced((prev) =>
      prev.map((p) => (p && eliminatedIds.has(p.id) ? null : p)),
    );
  }, [trayPieces]);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const evaluateIfFull = useCallback(
    (nextPlaced: (TrayPiece | null)[]) => {
      if (nextPlaced.some((s) => s === null)) return;
      const isCorrect = nextPlaced.every(
        (piece, idx) => piece?.text === question.slots[idx],
      );

      if (isCorrect) {
        setPhase('converging');
        const t = window.setTimeout(() => {
          onSolved();
        }, 680);
        timersRef.current.push(t);
      } else {
        setPhase('wrong');
        sound.playMistake();
        onMistake();
        const t = window.setTimeout(() => {
          const cleared = Array<TrayPiece | null>(question.slots.length).fill(null);
          setPlaced(cleared);
          placedRef.current = cleared;
          setPhase('playing');
          onSlotsChange?.(0, question.slots.length);
        }, 500);
        timersRef.current.push(t);
      }
    },
    [question.slots, onSolved, onMistake, onSlotsChange],
  );

  const placeIntoSlot = useCallback(
    (piece: TrayPiece, targetSlotIndex: number, fromSlotIndex: number | null) => {
      if (disabled || phase !== 'playing') return;
      const prev = placedRef.current;
      const next = [...prev];

      // 元スロットから抜く
      if (fromSlotIndex !== null) {
        next[fromSlotIndex] = null;
      } else {
        // 既に別の枠に入っていたら重複させない
        const existingIdx = next.findIndex((p) => p?.id === piece.id);
        if (existingIdx !== -1) next[existingIdx] = null;
      }

      // 移動先にすでに別の部品が入っていれば入れ替え
      const displaced = next[targetSlotIndex];
      next[targetSlotIndex] = piece;
      if (displaced && fromSlotIndex !== null) {
        next[fromSlotIndex] = displaced;
      }

      setPlaced(next);
      placedRef.current = next;
      sound.playSnap();
      const filled = next.filter(Boolean).length;
      onSlotsChange?.(filled, question.slots.length);
      evaluateIfFull(next);
    },
    [disabled, phase, question.slots.length, onSlotsChange, evaluateIfFull],
  );

  const returnSlotToTray = useCallback(
    (slotIndex: number) => {
      if (disabled || phase !== 'playing') return;
      const prev = placedRef.current;
      if (!prev[slotIndex]) return;
      const next = [...prev];
      next[slotIndex] = null;
      setPlaced(next);
      placedRef.current = next;
      sound.playReturn();
      const filled = next.filter(Boolean).length;
      onSlotsChange?.(filled, question.slots.length);
    },
    [disabled, phase, onSlotsChange],
  );

  const tapTrayPiece = useCallback(
    (piece: TrayPiece) => {
      if (disabled || phase !== 'playing' || piece.eliminated) return;
      const current = placedRef.current;
      if (current.some((p) => p?.id === piece.id)) return;
      const firstEmpty = current.findIndex((p) => p === null);
      if (firstEmpty === -1) return;
      placeIntoSlot(piece, firstEmpty, null);
    },
    [disabled, phase, placeIntoSlot],
  );

  /**
   * 座標から吸着先の空き枠を判定する
   * 重なり構造（tare / nyo / kamae）では内側スロット（index 1）を必ず優先する
   */
  const findTargetSlot = useCallback(
    (x: number, y: number): number | null => {
      const isOverlapLayout =
        question.layout === 'tare' ||
        question.layout === 'nyo' ||
        question.layout === 'kamae';

      if (isOverlapLayout) {
        const innerEl = slotRefs.current[1];
        if (innerEl) {
          const r = innerEl.getBoundingClientRect();
          const pad = 8;
          if (
            x >= r.left - pad &&
            x <= r.right + pad &&
            y >= r.top - pad &&
            y <= r.bottom + pad
          ) {
            return 1;
          }
        }
        const outerEl = slotRefs.current[0];
        if (outerEl) {
          const r = outerEl.getBoundingClientRect();
          const pad = 22;
          if (
            x >= r.left - pad &&
            x <= r.right + pad &&
            y >= r.top - pad &&
            y <= r.bottom + pad
          ) {
            return 0;
          }
        }
        return null;
      }

      // 通常レイアウト（lr / tb / lcr）：矩形内または近傍で最も近い枠
      let bestIdx: number | null = null;
      let bestDist = Infinity;
      const maxMagnetDist = 96;

      slotRefs.current.forEach((el, idx) => {
        if (!el) return;
        const r = el.getBoundingClientRect();
        if (x >= r.left - 8 && x <= r.right + 8 && y >= r.top - 8 && y <= r.bottom + 8) {
          bestIdx = idx;
          bestDist = 0;
          return;
        }
        const cx = (r.left + r.right) / 2;
        const cy = (r.top + r.bottom) / 2;
        const dist = Math.hypot(x - cx, y - cy);
        if (dist < maxMagnetDist && dist < bestDist) {
          bestDist = dist;
          bestIdx = idx;
        }
      });

      return bestIdx;
    },
    [question.layout],
  );

  // Pointer Events 統一ハンドラ
  const startPointer = (
    e: React.PointerEvent,
    piece: TrayPiece,
    fromSlotIndex: number | null,
  ) => {
    if (disabled || phase !== 'playing' || piece.eliminated) return;
    e.stopPropagation();
    e.preventDefault();
    sound.playSelect();

    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    const state: DragState = {
      pieceId: piece.id,
      pieceText: piece.text,
      fromSlotIndex,
      pointerId: e.pointerId,
      pointerType: e.pointerType,
      startX: e.clientX,
      startY: e.clientY,
      currentX: e.clientX,
      currentY: e.clientY,
      isDragging: false,
    };
    dragRef.current = state;
    setDrag(state);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const cur = dragRef.current;
    if (!cur || cur.pointerId !== e.pointerId) return;
    e.preventDefault();

    const moved = Math.hypot(e.clientX - cur.startX, e.clientY - cur.startY);
    const isDragging = cur.isDragging || moved >= 8;
    const offsetY = e.pointerType === 'touch' ? -40 : 0;
    const hitX = e.clientX;
    const hitY = e.clientY + offsetY;

    const updated: DragState = {
      ...cur,
      currentX: e.clientX,
      currentY: e.clientY,
      isDragging,
    };
    dragRef.current = updated;
    setDrag(updated);

    if (isDragging) {
      setHoverSlot(findTargetSlot(hitX, hitY));
    }
  };

  const handlePointerEnd = (e: React.PointerEvent, piece: TrayPiece) => {
    const cur = dragRef.current;
    if (!cur || cur.pointerId !== e.pointerId) return;
    e.preventDefault();

    dragRef.current = null;
    setDrag(null);
    setHoverSlot(null);

    if (cur.isDragging) {
      const offsetY = cur.pointerType === 'touch' ? -40 : 0;
      const target = findTargetSlot(e.clientX, e.clientY + offsetY);
      if (target !== null) {
        placeIntoSlot(piece, target, cur.fromSlotIndex);
      } else if (cur.fromSlotIndex !== null) {
        returnSlotToTray(cur.fromSlotIndex);
      }
      return;
    }

    // タップ入力扱い（移動距離 < 8px）
    if (cur.fromSlotIndex !== null) {
      returnSlotToTray(cur.fromSlotIndex);
    } else {
      tapTrayPiece(piece);
    }
  };

  const handlePointerCancel = () => {
    dragRef.current = null;
    setDrag(null);
    setHoverSlot(null);
  };

  const usedIds = new Set(placed.filter(Boolean).map((p) => p!.id));
  const skillReady = skillCharge >= 5;
  const skillPct = Math.min(100, (skillCharge / 5) * 100);
  const canEliminate =
    skillReady &&
    trayPieces.some((p) => p.isDummy && !p.eliminated && !usedIds.has(p.id));

  // スロット枠のレンダリングヘルパー
  const renderSlotBox = (
    idx: number,
    className: string,
    variant: 'slot-normal' | 'slot-tare' | 'slot-nyo' | 'slot-kamae',
    placeholderLabel: string,
    textClass: string,
  ) => {
    const piece = placed[idx];
    const isHovered = hoverSlot === idx && phase === 'playing';
    const isWrong = phase === 'wrong';
    const isConverging = phase === 'converging';

    return (
      <div
        key={`slot-${idx}`}
        ref={(el) => {
          slotRefs.current[idx] = el;
        }}
        onPointerDown={(e) => {
          if (piece) startPointer(e, piece, idx);
        }}
        onPointerMove={handlePointerMove}
        onPointerUp={(e) => {
          if (piece) handlePointerEnd(e, piece);
        }}
        onPointerCancel={handlePointerCancel}
        data-slot-index={idx}
        className={`flex items-center justify-center rounded-xl transition-all cursor-pointer select-none touch-none ${className} ${
          isWrong
            ? 'border-2 border-rose-500 bg-rose-500/25 shadow-[0_0_16px_rgba(244,63,94,0.65)]'
            : isConverging
              ? 'border-2 border-amber-300 bg-amber-300/25 shadow-[0_0_24px_rgba(252,211,77,0.85)]'
              : isHovered
                ? 'border-2 border-amber-300 bg-amber-300/25 scale-[1.03] shadow-[0_0_18px_rgba(245,158,11,0.75)]'
                : piece
                  ? variant === 'slot-normal'
                    ? 'border-2 border-amber-400/90 bg-[#faf6ee] text-slate-900 shadow-lg'
                    : 'text-[#faf6ee]'
                  : 'border-2 border-dashed border-amber-300/45 bg-slate-900/45 text-amber-200/50'
        }`}
      >
        {piece ? (
          variant === 'slot-normal' ? (
            <div className={`animate-slot-pop flex items-center justify-center w-full h-full ${textClass}`}>
              <KanjiPartGlyph part={piece.text} variant="slot-normal" />
            </div>
          ) : (
            <div className="w-full h-full p-0.5 animate-slot-pop text-[#faf6ee] drop-shadow-[0_2px_8px_rgba(252,211,77,0.45)]">
              <KanjiPartGlyph part={piece.text} variant={variant} />
            </div>
          )
        ) : (
          <span className="text-[11px] font-bold pointer-events-none select-none">
            {placeholderLabel}
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      {/* =================================================================
          中段（約35%）：漢字パズル枠 + ヒント + 必殺スキル2ミニボタン
      ================================================================= */}
      <div className="h-[50%] min-h-0 px-3 py-2 flex items-center justify-center gap-2.5">
        {/* 左：構造ガイド付きパズル枠 */}
        <div className="relative flex-1 max-w-[235px] h-full max-h-[215px] aspect-square flex flex-col">
          <div className="absolute -top-1.5 left-2 z-20 px-2 py-0.5 rounded-full bg-slate-900/95 border border-amber-400/45 text-[10px] font-black text-amber-200">
            {LAYOUT_BADGE[question.layout]}
          </div>

          <div
            className={`relative w-full h-full rounded-2xl bg-[#1a2238]/90 border-2 border-amber-400/40 p-2.5 shadow-[inset_0_0_24px_rgba(0,0,0,0.45)] ${
              phase === 'converging'
                ? 'animate-converge'
                : phase === 'wrong'
                  ? 'animate-wrong-bounce'
                  : ''
            }`}
          >
            {/* 筆文字の完成漢字スタンプ演出 */}
            {phase === 'converging' && (
              <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
                <div className="w-full h-full rounded-2xl bg-amber-300/20 flex items-center justify-center">
                  <span
                    className="font-brush text-[108px] leading-none text-amber-200 animate-brush-stamp drop-shadow-[0_0_22px_rgba(245,158,11,0.95)]"
                    style={{ WebkitTextStroke: '2px rgba(15, 19, 32, 0.7)' }}
                  >
                    {question.kanji}
                  </span>
                </div>
              </div>
            )}

            {/* 6種レイアウトテンプレート */}
            {question.layout === 'lr' && (
              <div className="w-full h-full grid grid-cols-[44%_1fr] gap-2">
                {renderSlotBox(0, 'h-full', 'slot-normal', '左', 'text-5xl')}
                {renderSlotBox(1, 'h-full', 'slot-normal', '右', 'text-5xl')}
              </div>
            )}

            {question.layout === 'tb' && (
              <div className="w-full h-full grid grid-rows-[46%_1fr] gap-2">
                {renderSlotBox(0, 'w-full', 'slot-normal', '上', 'text-4xl')}
                {renderSlotBox(1, 'w-full', 'slot-normal', '下', 'text-4xl')}
              </div>
            )}

            {question.layout === 'lcr' && (
              <div className="w-full h-full grid grid-cols-[29%_1fr_29%] gap-1.5">
                {renderSlotBox(0, 'h-full', 'slot-normal', '左', 'text-4xl')}
                {renderSlotBox(1, 'h-full', 'slot-normal', '中', 'text-4xl')}
                {renderSlotBox(2, 'h-full', 'slot-normal', '右', 'text-4xl')}
              </div>
            )}

            {question.layout === 'tare' && (
              <div className="relative w-full h-full">
                {/* 外側（左上覆い）slot 0 */}
                {renderSlotBox(
                  0,
                  'absolute inset-0 z-10',
                  'slot-tare',
                  '',
                  'text-5xl',
                )}
                {!placed[0] && (
                  <span className="pointer-events-none absolute top-1.5 left-2.5 z-10 text-[10px] font-bold text-amber-200/60">
                    たれ（外）
                  </span>
                )}
                {/* 内側（右下）slot 1 */}
                {renderSlotBox(
                  1,
                  'absolute top-[30%] left-[32%] right-[5%] bottom-[5%] z-20',
                  'slot-normal',
                  '内側',
                  'text-4xl',
                )}
              </div>
            )}

            {question.layout === 'nyo' && (
              <div className="relative w-full h-full">
                {/* 外側（左下支え）slot 0 */}
                {renderSlotBox(
                  0,
                  'absolute inset-0 z-10',
                  'slot-nyo',
                  '',
                  'text-5xl',
                )}
                {!placed[0] && (
                  <span className="pointer-events-none absolute bottom-1.5 left-2.5 z-10 text-[10px] font-bold text-amber-200/60">
                    にょう（外）
                  </span>
                )}
                {/* 内側（右上）slot 1 */}
                {renderSlotBox(
                  1,
                  'absolute top-[5%] left-[33%] right-[6%] bottom-[28%] z-20',
                  'slot-normal',
                  '内側',
                  'text-4xl',
                )}
              </div>
            )}

            {question.layout === 'kamae' && (
              <div className="relative w-full h-full">
                {/* 外側（囲い）slot 0 */}
                {renderSlotBox(
                  0,
                  'absolute inset-0 z-10',
                  'slot-kamae',
                  '',
                  'text-5xl',
                )}
                {!placed[0] && (
                  <span className="pointer-events-none absolute top-1 left-1/2 -translate-x-1/2 z-10 text-[10px] font-bold text-amber-200/60 whitespace-nowrap">
                    かまえ（外）
                  </span>
                )}
                {/* 内側（中央）slot 1 */}
                {renderSlotBox(
                  1,
                  'absolute inset-[21%] z-20',
                  'slot-normal',
                  '中',
                  'text-4xl',
                )}
              </div>
            )}
          </div>
        </div>

        {/* 右：ヒント & 必殺スキル2ミニボタン */}
        <div className="w-[104px] shrink-0 h-full max-h-[210px] flex flex-col justify-center gap-2">
          {/* 通常ヒント */}
          <button
            type="button"
            disabled={disabled || hintShown || phase !== 'playing'}
            onClick={onRequestPenaltyHint}
            className={`w-full py-2 px-2 rounded-xl border text-xs font-black flex flex-col items-center gap-0.5 transition active:scale-95 ${
              hintShown
                ? 'bg-cyan-950/50 border-cyan-500/30 text-cyan-300/60'
                : 'bg-gradient-to-b from-cyan-500/25 to-slate-900 border-cyan-400/60 text-cyan-200 hover:bg-cyan-500/35'
            }`}
          >
            <Lightbulb className="w-4 h-4" />
            <span>{hintShown ? '表示中' : 'ヒント'}</span>
          </button>

          {/* 必殺スキルゲージ & 2ミニボタン */}
          <div
            className={`rounded-xl border p-2 flex flex-col gap-1.5 transition ${
              skillReady
                ? 'bg-amber-950/50 border-amber-300 animate-skill-glow'
                : 'bg-slate-900/70 border-slate-700'
            }`}
          >
            <div className="flex items-center justify-between text-[10px] font-black">
              <span className={skillReady ? 'text-amber-300 flex items-center gap-0.5' : 'text-slate-400'}>
                <Sparkles className="w-3 h-3" />
                必殺
              </span>
              <span className={skillReady ? 'text-yellow-200' : 'text-slate-400'}>
                {skillReady ? 'MAX!' : `${Math.min(5, skillCharge)}/5`}
              </span>
            </div>

            <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  skillReady
                    ? 'bg-gradient-to-r from-amber-300 via-yellow-200 to-rose-400'
                    : 'bg-amber-500/80'
                }`}
                style={{ width: `${skillPct}%` }}
              />
            </div>

            <button
              type="button"
              disabled={disabled || !canEliminate || phase !== 'playing'}
              onClick={onUseSkillEliminateDummies}
              className={`w-full py-1.5 px-1.5 rounded-lg text-[10px] font-black flex items-center justify-center gap-1 border transition active:scale-95 ${
                canEliminate && phase === 'playing'
                  ? 'bg-gradient-to-r from-rose-500 to-amber-500 border-yellow-200 text-white shadow'
                  : 'bg-slate-800/80 border-slate-700 text-slate-500'
              }`}
            >
              <Trash2 className="w-3 h-3 shrink-0" />
              <span>ダミー消去</span>
            </button>

            <button
              type="button"
              disabled={disabled || !skillReady || hintShown || phase !== 'playing'}
              onClick={onUseSkillFreeHint}
              className={`w-full py-1.5 px-1.5 rounded-lg text-[10px] font-black flex items-center justify-center gap-1 border transition active:scale-95 ${
                skillReady && !hintShown && phase === 'playing'
                  ? 'bg-gradient-to-r from-amber-400 to-yellow-300 border-white text-slate-950 shadow'
                  : 'bg-slate-800/80 border-slate-700 text-slate-500'
              }`}
            >
              <Eye className="w-3 h-3 shrink-0" />
              <span>無料ヒント</span>
            </button>
          </div>
        </div>
      </div>

      {/* =================================================================
          下段（約35%）：部品トレイ（2行×3列・大きめタップ領域）
      ================================================================= */}
      <div className="h-[50%] min-h-0 px-3 pt-1.5 pb-3 bg-gradient-to-t from-[#1a2238]/95 to-[#121728]/80 border-t border-amber-400/25 flex flex-col">
        <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 mb-1.5 px-0.5 shrink-0">
          <span>部品をタップ or ドラッグして枠へ</span>
          <span>装着済み枠タップでもどる</span>
        </div>

        <div
          className={`flex-1 min-h-0 grid gap-2.5 ${
            trayPieces.length <= 4
              ? 'grid-cols-2 grid-rows-2'
              : trayPieces.length <= 6
                ? 'grid-cols-3 grid-rows-2'
                : 'grid-cols-4 grid-rows-2'
          }`}
        >
          {trayPieces.map((piece) => {
            const isPlaced = usedIds.has(piece.id);
            const isBeingDragged = drag?.isDragging && drag.pieceId === piece.id;

            if (piece.eliminated) {
              return (
                <div
                  key={piece.id}
                  className="rounded-2xl border border-dashed border-slate-700/60 bg-slate-900/30 flex items-center justify-center text-[10px] font-bold text-slate-600"
                >
                  消去済
                </div>
              );
            }

            return (
              <button
                key={piece.id}
                type="button"
                disabled={disabled || isPlaced || phase !== 'playing'}
                onPointerDown={(e) => startPointer(e, piece, null)}
                onPointerMove={handlePointerMove}
                onPointerUp={(e) => handlePointerEnd(e, piece)}
                onPointerCancel={handlePointerCancel}
                data-piece-id={piece.id}
                className={`rounded-2xl flex items-center justify-center text-4xl sm:text-5xl transition-all touch-none select-none ${
                  isPlaced
                    ? 'border-2 border-dashed border-slate-700/80 bg-slate-900/40 text-slate-600 opacity-40'
                    : isBeingDragged
                      ? 'washi-tile opacity-25 scale-95'
                      : 'washi-tile hover:brightness-105 active:translate-y-0.5 cursor-grab'
                }`}
              >
                <KanjiPartGlyph part={piece.text} variant="tile" />
              </button>
            );
          })}
        </div>
      </div>

      {/* ドラッグ中のフローティングゴースト（タッチ時は-40px上へオフセット） */}
      {drag?.isDragging && (
        <div
          className="pointer-events-none fixed z-50 w-20 h-20 -ml-10 -mt-10 rounded-2xl washi-tile-dragging flex items-center justify-center text-5xl"
          style={{
            left: drag.currentX,
            top: drag.currentY + (drag.pointerType === 'touch' ? -40 : 0),
          }}
        >
          <KanjiPartGlyph part={drag.pieceText} variant="tile" />
        </div>
      )}
    </div>
  );
};
