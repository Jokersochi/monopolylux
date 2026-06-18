import { BOARD_CELLS } from "@/constants/board";
import type { BoardState } from "@/types/game";
import type { ColorGroup } from "@/types/game";

/** Проверяет, владеет ли игрок всеми участками группы цвета (монополия). Заложенные не считаются. */
export function hasMonopoly(
  ownerId: string,
  colorGroup: ColorGroup | undefined,
  boardState: BoardState,
): boolean {
  if (!colorGroup || colorGroup === "railroad" || colorGroup === "utility")
    return false;
  const cellsInGroup = BOARD_CELLS.filter((c) => c.colorGroup === colorGroup);
  return cellsInGroup.every(
    (c) => boardState[c.id]?.ownerId === ownerId && !boardState[c.id]?.mortgaged,
  );
}

/** Можно ли строить на этой клетке: участок улицы, у игрока монополия по группе, не заложена, уровень < 4. */
export function canBuild(
  cellIndex: number,
  ownerId: string,
  boardState: BoardState,
): boolean {
  const cell = BOARD_CELLS[cellIndex];
  if (!cell || cell.type !== "street") return false;
  const state = boardState[cellIndex];
  if (!state || state.ownerId !== ownerId || state.mortgaged) return false;
  if (state.buildingLevel >= 4) return false;
  return hasMonopoly(ownerId, cell.colorGroup, boardState);
}

/** Список индексов клеток, на которых игрок может поставить дом (равномерно по группе — упрощённо: любая из группы). */
export function getBuildableCellIndexes(
  ownerId: string,
  boardState: BoardState,
): number[] {
  const out: number[] = [];
  for (let i = 0; i < BOARD_CELLS.length; i++) {
    if (canBuild(i, ownerId, boardState)) out.push(i);
  }
  return out;
}
