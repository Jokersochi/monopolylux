import { BOARD_CELLS, CELL_GRID_MAP, PIECE_COLORS } from "@/constants/board";
import type { BoardState, Player } from "@/types/game";
import { useMemo } from "react";
import { Cell } from "./Cell";
import { Piece } from "./Piece";

interface BoardProps {
  players: Player[];
  currentPlayerIndex: number;
  boardState: BoardState;
  /** Клетка, от которой анимируется движение текущего игрока */
  moveFromPosition?: number;
}

/** Сетка 12×8: для каждой ячейки либо рендерим клетку поля, либо пустой угол */
export function Board({
  players,
  currentPlayerIndex,
  boardState,
  moveFromPosition,
}: BoardProps) {
  const cellByPosition = useMemo(() => {
    const map = new Map<
      string,
      { index: number; cell: (typeof BOARD_CELLS)[0] }
    >();
    CELL_GRID_MAP.forEach(([row, col], index) => {
      map.set(`${row},${col}`, { index, cell: BOARD_CELLS[index] });
    });
    return map;
  }, []);

  const rows = 8;
  const cols = 12;

  return (
    <div
      className="relative w-full max-w-4xl aspect-[12/8] grid rounded-[2.25rem] overflow-hidden shadow-[0_24px_80px_rgba(0,0,0,0.85)] border border-lux-border/70"
      role="img"
      aria-label="Игровое поле Монополия, 36 клеток по кругу"
      style={{
        gridTemplateColumns: `repeat(${cols}, 1fr)`,
        gridTemplateRows: `repeat(${rows}, 1fr)`,
        background:
          "radial-gradient(circle at 10% 0%, rgba(251,191,36,0.18), transparent 55%), linear-gradient(135deg, var(--board-wood) 0%, var(--board-wood-light) 45%, var(--board-leather) 100%)",
      }}
    >
      {Array.from({ length: rows * cols }, (_, i) => {
        const row = Math.floor(i / cols);
        const col = i % cols;
        const key = `${row},${col}`;
        const data = cellByPosition.get(key);
        if (data) {
          const state = boardState[data.index];
          const owner = state?.ownerId
            ? players.find((p) => p.id === state.ownerId)
            : undefined;
          const ownerIndex = owner
            ? players.findIndex((p) => p.id === owner.id)
            : -1;
          return (
            <div key={key} className="relative flex">
              <Cell
                cell={data.cell}
                className="w-full h-full"
                ownerColor={
                  ownerIndex >= 0
                    ? PIECE_COLORS[ownerIndex % PIECE_COLORS.length]
                    : undefined
                }
                buildingLevel={state?.buildingLevel ?? 0}
                mortgaged={state?.mortgaged ?? false}
              />
            </div>
          );
        }
        return (
          <div
            key={key}
            className="bg-stone-600/30 border border-stone-600/50 rounded-sm"
          />
        );
      })}
      {players
        .filter((p) => !p.bankrupt)
        .map((p, i) => (
          <Piece
            key={p.id}
            position={p.position}
            color={PIECE_COLORS[i % PIECE_COLORS.length]}
            offset={i}
            isMoving={i === currentPlayerIndex}
            fromPosition={
              i === currentPlayerIndex ? moveFromPosition : undefined
            }
          />
        ))}
    </div>
  );
}
