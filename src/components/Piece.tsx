import { CELL_GRID_MAP } from "@/constants/board";
import { motion } from "framer-motion";

interface PieceProps {
  position: number;
  color: string;
  offset?: number;
  isMoving?: boolean;
  /** Если задано, фишка анимируется от этой клетки к position */
  fromPosition?: number;
}

/**
 * Возвращает координаты центра клетки в grid-единицах (row, col).
 * Фишка рисуется поверх клетки по центру с небольшим смещением для нескольких фишек.
 */
function getPiecePosition(
  cellIndex: number,
  offset = 0,
): { row: number; col: number } {
  const [row, col] = CELL_GRID_MAP[cellIndex] ?? [0, 0];
  const o = offset * 0.15;
  return {
    row: row + 0.5 + (offset ? o : 0),
    col: col + 0.5 + (offset ? o * 0.5 : 0),
  };
}

export function Piece({
  position,
  color,
  offset = 0,
  isMoving = false,
  fromPosition,
}: PieceProps) {
  const { row, col } = getPiecePosition(position, offset);
  const from =
    fromPosition != null ? getPiecePosition(fromPosition, offset) : null;

  const leftPx = `calc(${col} * (100% / 12))`;
  const topPx = `calc(${row} * (100% / 8))`;

  return (
    <motion.div
      className="absolute w-6 h-6 rounded-full border-2 border-stone-800 shadow-lg pointer-events-none z-10"
      style={{
        background: color,
        width: "clamp(12px, 2.5vw, 24px)",
        height: "clamp(12px, 2.5vw, 24px)",
        transform: "translate(-50%, -50%)",
        left: from ? `calc(${from.col} * (100% / 12))` : leftPx,
        top: from ? `calc(${from.row} * (100% / 8))` : topPx,
      }}
      initial={false}
      animate={{
        left: leftPx,
        top: topPx,
        scale: isMoving ? [1, 1.15, 1] : 1,
        transition: from
          ? { left: { duration: 0.4 }, top: { duration: 0.4 } }
          : isMoving
            ? { scale: { duration: 0.2 } }
            : {},
      }}
    />
  );
}
