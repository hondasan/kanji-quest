import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Eye, Lightbulb, Sparkles, Trash2 } from 'lucide-react';
import type { KanjiQuestion, TrayPiece } from '../types/game';
import { LAYOUT_LABEL } from '../utils/gameLogic';
import { sound } from '../utils/sound';
import { KanjiPartGlyph } from './KanjiPartGlyph';

interface PuzzleBoardProps {
  question: KanjiQuestion;
  trayPieces: TrayPiece[];
  combo: number;
  skillCharge: number; // 0..5（5で必殺満タン）
  hintShown: boolean;
  hintIsFree?: boolean;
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

// 墨しぶきパーティクル12粒の放射方向ベクトル
const INK_PARTICLES: Array<{ tx: string; ty: string; rot: string; size: number; color: string }> = [
  { tx: '-74px', ty: '-58px', rot: '-40deg', size: 10, color: '#171a26' },
  { tx: '72px', ty: '-62px', rot: '50deg', size: 11, color: '#171a26' },
  { tx: '-82px', ty: '48px', rot: '-80deg', size: 9, color: '#171a26' },
  { tx: '84px', ty: '52px', rot: '75deg', size: 10, color: '#171a26' },
  { tx: '0px', ty: '-86px', rot: '20deg', size: 8, color: '#f59e0b' },
  { tx: '0px', ty: '82px', rot: '-30deg', size: 8, color: '#f43f5e' },
  { tx: '-96px', ty: '-4px', rot: '110deg', size: 7, color: '#f59e0b' },
  { tx: '96px', ty: '-6px', rot: '-95deg', size: 7, color: '#22d3ee' },
  { tx: '-48px', ty: '-78px', rot: '-15deg', size: 6, color: '#f43f5e' },
  { tx: '50px', ty: '-76px', rot: '35deg', size: 6, color: '#fcd34d' },
  { tx: '-56px', ty: '72px', rot: '60deg', size: 7, color: '#171a26' },
  { tx: '58px', ty: '70px', rot: '-55deg', size: 7, color: '#171a26' },
];

/**
 * お題インラインパズルカード（例文中の空欄そのものがパズル枠）＋直下の部品トレイ
 * 全10種レイアウト・アクティブ枠ガイド・墨しぶきパーティクル・ハイブリッド操作対応。
 */
export const PuzzleBoard: React.FC<PuzzleBoardProps> = ({
  question,
  trayPieces,
  skillCharge,
  hintShown,
  hintIsFree = false,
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
        }, 700);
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

      if (fromSlotIndex !== null) {
        next[fromSlotIndex] = null;
      } else {
        const existingIdx = next.findIndex((p) => p?.id === piece.id);
        if (existingIdx !== -1) next[existingIdx] = null;
      }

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
   * 座標から吸着先スロットを判定
   * 重なり構造（tare, tare_tb, nyo, kamae）では内側スロットを必ず優先する
   */
  const findTargetSlot = useCallback(
    (x: number, y: number): number | null => {
      const isOverlapLayout =
        question.layout === 'tare' ||
        question.layout === 'tare_tb' ||
        question.layout === 'nyo' ||
        question.layout === 'kamae';

      if (isOverlapLayout) {
        const innerIndices = question.layout === 'tare_tb' ? [1, 2] : [1];
        for (const innerIdx of innerIndices) {
          const innerEl = slotRefs.current[innerIdx];
          if (!innerEl) continue;
          const r = innerEl.getBoundingClientRect();
          const pad = 6;
          if (
            x >= r.left - pad &&
            x <= r.right + pad &&
            y >= r.top - pad &&
            y <= r.bottom + pad
          ) {
            return innerIdx;
          }
        }
        const outerEl = slotRefs.current[0];
        if (outerEl) {
          const r = outerEl.getBoundingClientRect();
          const pad = 20;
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

      let bestIdx: number | null = null;
      let bestDist = Infinity;
      const maxMagnetDist = 86;

      slotRefs.current.forEach((el, idx) => {
        if (!el) return;
        const r = el.getBoundingClientRect();
        if (x >= r.left - 6 && x <= r.right + 6 && y >= r.top - 6 && y <= r.bottom + 6) {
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

    const updated: DragState = {
      ...cur,
      currentX: e.clientX,
      currentY: e.clientY,
      isDragging,
    };
    dragRef.current = updated;
    setDrag(updated);

    if (isDragging) {
      setHoverSlot(findTargetSlot(e.clientX, e.clientY + offsetY));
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
  const activeSlotIdx = placed.findIndex((p) => p === null);
  const skillReady = skillCharge >= 5;
  const skillPct = Math.min(100, (skillCharge / 5) * 100);
  const canEliminate =
    skillReady &&
    trayPieces.some((p) => p.isDummy && !p.eliminated && !usedIds.has(p.id));

  const typeLabel =
    question.type === 'context'
      ? '同音異義'
      : question.type === 'idiom'
        ? '熟語穴埋'
        : '部首ヒント';

  const [beforeText = '', afterText = ''] = question.prompt.split('［ ］');

  const renderSlotBox = (
    idx: number,
    className: string,
    variant: 'slot-normal' | 'slot-tare' | 'slot-nyo' | 'slot-kamae',
    placeholderLabel: string,
    textClass: string,
  ) => {
    const piece = placed[idx];
    const isHovered = hoverSlot === idx && phase === 'playing';
    const isActiveGuide =
      !piece && activeSlotIdx === idx && !isHovered && phase === 'playing' && !disabled;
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
            ? 'border-2 border-rose-500 bg-rose-500/25 shadow-[0_0_14px_rgba(244,63,94,0.65)]'
            : isConverging
              ? 'border-2 border-amber-300 bg-amber-300/25 shadow-[0_0_20px_rgba(252,211,77,0.85)]'
              : isHovered
                ? 'border-2 border-amber-300 bg-amber-300/25 scale-[1.03] shadow-[0_0_16px_rgba(245,158,11,0.75)]'
                : piece
                  ? variant === 'slot-normal'
                    ? 'border-2 border-amber-400/90 bg-[#faf6ee] text-slate-900 shadow-md'
                    : 'text-[#faf6ee]'
                  : isActiveGuide
                    ? 'border-2 border-dashed bg-cyan-400/12 text-cyan-200 slot-active-guide'
                    : 'border-2 border-dashed border-amber-300/40 bg-slate-900/45 text-amber-200/50'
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
          <span className="text-[10px] font-black pointer-events-none select-none">
            {placeholderLabel}
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      {/* =================================================================
          中段（お題インラインパズルカード）：問題文の空欄＝パズル枠
      ================================================================= */}
      <div className="flex-[53] min-h-0 px-2.5 pt-2 pb-1.5 flex flex-col">
        <div className="flex-1 min-h-0 rounded-2xl bg-gradient-to-br from-[#faf6ee] to-[#efe4cc] border-2 border-[#d5c199] shadow-[0_6px_22px_rgba(0,0,0,0.4)] px-3 py-2 flex flex-col justify-between text-slate-900 overflow-hidden">
          {/* 上端：出題タイプ・学年・レイアウト */}
          <div className="flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-1.5">
              <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black">
                {typeLabel}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-slate-800 text-amber-200 text-[10px] font-black">
                {question.layout === 'single'
                  ? '見きわめ（4択）'
                  : `${LAYOUT_LABEL[question.layout]}（${slotCount}部品）`}
              </span>
            </div>
            <span className="text-[10px] font-black text-slate-500">
              小{question.grade}
            </span>
          </div>

          {/* 中央：直結1文字読みバッジ ＋ 例文インラインパズル枠 */}
          <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-0.5 py-0.5">
            {question.reading !== question.targetReading && (
              <div className="text-[11px] font-bold text-slate-600 leading-none mb-0.5">
                熟語よみ：
                <span className="text-slate-900 font-black tracking-wide">
                  {question.reading}
                </span>
              </div>
            )}

            <div className="w-full flex items-center justify-center gap-1.5 flex-nowrap px-0.5">
              {beforeText && (
                <span className="text-sm sm:text-base font-black text-slate-800 leading-snug text-right max-w-[29%] break-words pt-6">
                  {beforeText}
                </span>
              )}

              {/* 直結1文字読みバッジ（枠の真上）＋ インラインパズル枠 */}
              <div className="flex flex-col items-center shrink-0">
                <div className="flex flex-col items-center mb-0.5">
                  <div className="px-3.5 py-0.5 rounded-full bg-rose-600 text-white font-black text-lg sm:text-xl leading-tight tracking-wider shadow-[0_3px_10px_rgba(225,29,72,0.45)] border-2 border-rose-200 whitespace-nowrap">
                    {question.targetReading}
                  </div>
                  <div
                    className="w-0 h-0 -mt-[1px]"
                    style={{
                      borderLeft: '7px solid transparent',
                      borderRight: '7px solid transparent',
                      borderTop: '7px solid #e11d48',
                    }}
                  />
                </div>

                {/* インライン・パズル枠 */}
                <div
                  className={`relative shrink-0 w-[136px] h-[136px] sm:w-[152px] sm:h-[152px] rounded-2xl bg-[#151c30] border-[3px] border-amber-500/80 p-2 shadow-[0_6px_18px_rgba(15,19,32,0.35),inset_0_0_20px_rgba(0,0,0,0.45)] ${
                    phase === 'converging'
                      ? 'animate-converge'
                      : phase === 'wrong'
                        ? 'animate-wrong-bounce'
                        : ''
                  }`}
                >
                {/* 墨しぶきパーティクル & 筆文字完成漢字 */}
                {phase === 'converging' && (
                  <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
                    {INK_PARTICLES.map((pt, i) => (
                      <span
                        key={i}
                        className="absolute left-1/2 top-1/2 rounded-full animate-ink-burst"
                        style={
                          {
                            width: pt.size,
                            height: pt.size,
                            backgroundColor: pt.color,
                            '--tx': pt.tx,
                            '--ty': pt.ty,
                            '--rot': pt.rot,
                          } as React.CSSProperties
                        }
                      />
                    ))}
                    <div className="w-full h-full rounded-xl bg-amber-300/25 flex items-center justify-center">
                      <span
                        className="font-brush text-[98px] leading-none text-amber-200 animate-brush-stamp drop-shadow-[0_0_20px_rgba(245,158,11,0.95)]"
                        style={{ WebkitTextStroke: '2px rgba(15, 19, 32, 0.7)' }}
                      >
                        {question.kanji}
                      </span>
                    </div>
                  </div>
                )}

                {/* ===== 1パーツ（見きわめ4択） ===== */}
                {question.layout === 'single' && (
                  <div className="w-full h-full">
                    {renderSlotBox(0, 'w-full h-full', 'slot-normal', '選ぶ', 'text-6xl')}
                  </div>
                )}

                {/* ===== 2パーツ（5種） ===== */}
                {question.layout === 'lr' && (
                  <div className="w-full h-full grid grid-cols-[44%_1fr] gap-1.5">
                    {renderSlotBox(0, 'h-full', 'slot-normal', '左', 'text-4xl')}
                    {renderSlotBox(1, 'h-full', 'slot-normal', '右', 'text-4xl')}
                  </div>
                )}

                {question.layout === 'tb' && (
                  <div className="w-full h-full grid grid-rows-[46%_1fr] gap-1.5">
                    {renderSlotBox(0, 'w-full', 'slot-normal', '上', 'text-3xl')}
                    {renderSlotBox(1, 'w-full', 'slot-normal', '下', 'text-3xl')}
                  </div>
                )}

                {question.layout === 'tare' && (
                  <div className="relative w-full h-full">
                    {renderSlotBox(0, 'absolute inset-0 z-10', 'slot-tare', '', 'text-4xl')}
                    {!placed[0] && (
                      <span className="pointer-events-none absolute top-1 left-2 z-10 text-[9px] font-black text-amber-200/70">
                        外(たれ)
                      </span>
                    )}
                    {renderSlotBox(1, 'absolute top-[30%] left-[32%] right-[5%] bottom-[5%] z-20', 'slot-normal', '内', 'text-3xl')}
                  </div>
                )}

                {question.layout === 'nyo' && (
                  <div className="relative w-full h-full">
                    {renderSlotBox(0, 'absolute inset-0 z-10', 'slot-nyo', '', 'text-4xl')}
                    {!placed[0] && (
                      <span className="pointer-events-none absolute bottom-1 left-2 z-10 text-[9px] font-black text-amber-200/70">
                        外(にょう)
                      </span>
                    )}
                    {renderSlotBox(1, 'absolute top-[5%] left-[33%] right-[6%] bottom-[29%] z-20', 'slot-normal', '内', 'text-3xl')}
                  </div>
                )}

                {question.layout === 'kamae' && (
                  <div className="relative w-full h-full">
                    {renderSlotBox(0, 'absolute inset-0 z-10', 'slot-kamae', '', 'text-4xl')}
                    {!placed[0] && (
                      <span className="pointer-events-none absolute top-0.5 left-1/2 -translate-x-1/2 z-10 text-[9px] font-black text-amber-200/70 whitespace-nowrap">
                        外(かまえ)
                      </span>
                    )}
                    {renderSlotBox(1, 'absolute inset-[22%] z-20', 'slot-normal', '中', 'text-3xl')}
                  </div>
                )}

                {/* ===== 3パーツ（5種） ===== */}
                {question.layout === 'lcr' && (
                  <div className="w-full h-full grid grid-cols-[29%_1fr_29%] gap-1">
                    {renderSlotBox(0, 'h-full', 'slot-normal', '左', 'text-3xl')}
                    {renderSlotBox(1, 'h-full', 'slot-normal', '中', 'text-3xl')}
                    {renderSlotBox(2, 'h-full', 'slot-normal', '右', 'text-3xl')}
                  </div>
                )}

                {question.layout === 'tare_tb' && (
                  <div className="relative w-full h-full">
                    {renderSlotBox(0, 'absolute inset-0 z-10', 'slot-tare', '', 'text-4xl')}
                    {!placed[0] && (
                      <span className="pointer-events-none absolute top-0.5 left-2 z-10 text-[9px] font-black text-amber-200/70">
                        外(たれ)
                      </span>
                    )}
                    <div className="absolute top-[27%] left-[30%] right-[5%] bottom-[5%] z-20 grid grid-rows-2 gap-1">
                      {renderSlotBox(1, 'w-full h-full', 'slot-normal', '上', 'text-2xl')}
                      {renderSlotBox(2, 'w-full h-full', 'slot-normal', '下', 'text-2xl')}
                    </div>
                  </div>
                )}

                {question.layout === 'l_tb' && (
                  <div className="w-full h-full grid grid-cols-[38%_1fr] gap-1.5">
                    {renderSlotBox(0, 'h-full', 'slot-normal', '左', 'text-3xl')}
                    <div className="grid grid-rows-2 gap-1 h-full">
                      {renderSlotBox(1, 'w-full h-full', 'slot-normal', '右上', 'text-2xl')}
                      {renderSlotBox(2, 'w-full h-full', 'slot-normal', '右下', 'text-2xl')}
                    </div>
                  </div>
                )}

                {question.layout === 'lr_b' && (
                  <div className="w-full h-full grid grid-rows-[1fr_44%] gap-1.5">
                    <div className="grid grid-cols-2 gap-1 h-full">
                      {renderSlotBox(0, 'w-full h-full', 'slot-normal', '左上', 'text-2xl')}
                      {renderSlotBox(1, 'w-full h-full', 'slot-normal', '右上', 'text-2xl')}
                    </div>
                    {renderSlotBox(2, 'w-full h-full', 'slot-normal', '下', 'text-3xl')}
                  </div>
                )}

                {question.layout === 't_lr' && (
                  <div className="w-full h-full grid grid-rows-[38%_1fr] gap-1.5">
                    {renderSlotBox(0, 'w-full h-full', 'slot-normal', '上', 'text-2xl')}
                    <div className="grid grid-cols-2 gap-1 h-full">
                      {renderSlotBox(1, 'w-full h-full', 'slot-normal', '左下', 'text-2xl')}
                      {renderSlotBox(2, 'w-full h-full', 'slot-normal', '右下', 'text-2xl')}
                    </div>
                  </div>
                )}
              </div>
              </div>

              {afterText && (
                <span className="text-sm sm:text-base font-black text-slate-800 leading-snug text-left max-w-[29%] break-words pt-6">
                  {afterText}
                </span>
              )}
            </div>
          </div>

          {/* 下端：ヒント表示（あれば1行）＋ アクションバー（ヒント / 必殺2ミニボタン） */}
          <div className="shrink-0 flex flex-col gap-1">
            {hintShown && (
              <div
                className={`rounded-lg px-2 py-0.5 text-[11px] font-black flex items-center gap-1 truncate ${
                  hintIsFree
                    ? 'bg-amber-200/80 text-amber-950 border border-amber-400'
                    : 'bg-cyan-100 text-cyan-950 border border-cyan-400'
                }`}
              >
                <Sparkles className="w-3 h-3 shrink-0" />
                <span className="truncate">
                  {question.radical.name}：{question.radical.meaning}
                </span>
              </div>
            )}

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={disabled || hintShown || phase !== 'playing'}
                onClick={onRequestPenaltyHint}
                className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-black inline-flex items-center gap-1 transition active:scale-95 shrink-0 ${
                  hintShown
                    ? 'bg-slate-200 border-slate-300 text-slate-400'
                    : 'bg-cyan-600 border-cyan-700 text-white hover:bg-cyan-500 shadow'
                }`}
              >
                <Lightbulb className="w-3.5 h-3.5" />
                <span>{hintShown ? '表示中' : 'ヒント'}</span>
              </button>

              <div
                className={`flex-1 min-w-0 rounded-xl border px-2 py-1 flex items-center gap-1.5 transition ${
                  skillReady
                    ? 'bg-amber-100 border-amber-500 animate-skill-glow'
                    : 'bg-slate-900/10 border-slate-400/50'
                }`}
              >
                <div className="flex flex-col shrink-0 w-10">
                  <span className={`text-[9px] font-black leading-none ${skillReady ? 'text-amber-700' : 'text-slate-600'}`}>
                    {skillReady ? 'MAX!' : `必殺${Math.min(5, skillCharge)}/5`}
                  </span>
                  <div className="h-1.5 mt-0.5 rounded-full bg-slate-300 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        skillReady ? 'bg-gradient-to-r from-amber-500 to-rose-500' : 'bg-amber-500'
                      }`}
                      style={{ width: `${skillPct}%` }}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  disabled={disabled || !canEliminate || phase !== 'playing'}
                  onClick={onUseSkillEliminateDummies}
                  className={`flex-1 py-1 px-1 rounded-lg text-[10px] font-black inline-flex items-center justify-center gap-0.5 border transition active:scale-95 whitespace-nowrap ${
                    canEliminate && phase === 'playing'
                      ? 'bg-gradient-to-r from-rose-500 to-amber-500 border-yellow-200 text-white shadow'
                      : 'bg-slate-200 border-slate-300 text-slate-400'
                  }`}
                >
                  <Trash2 className="w-3 h-3 shrink-0" />
                  <span>消去</span>
                </button>

                <button
                  type="button"
                  disabled={disabled || !skillReady || hintShown || phase !== 'playing'}
                  onClick={onUseSkillFreeHint}
                  className={`flex-1 py-1 px-1 rounded-lg text-[10px] font-black inline-flex items-center justify-center gap-0.5 border transition active:scale-95 whitespace-nowrap ${
                    skillReady && !hintShown && phase === 'playing'
                      ? 'bg-amber-400 border-amber-600 text-slate-950 shadow'
                      : 'bg-slate-200 border-slate-300 text-slate-400'
                  }`}
                >
                  <Eye className="w-3 h-3 shrink-0" />
                  <span>無料</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* =================================================================
          下段（部品トレイ）：問題カードのすぐ下で同時視認！
      ================================================================= */}
      <div className="flex-[47] min-h-0 px-2.5 pt-1 pb-2.5 bg-gradient-to-t from-[#1a2238]/95 to-[#0f1320]/70 flex flex-col">
        <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 mb-1 px-0.5 shrink-0">
          <span>部品をタップ or ドラッグ（光る枠に入るよ）</span>
          <span>枠タップでもどる</span>
        </div>

        <div
          className={`flex-1 min-h-0 grid gap-2 ${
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
                    ? 'border-2 border-dashed border-slate-700/80 bg-slate-900/40 text-slate-600 opacity-35'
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

      {/* ドラッグ中のフローティングゴースト（タッチ時は-40px上オフセット） */}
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
