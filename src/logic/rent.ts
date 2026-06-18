import { BOARD_CELLS } from "@/constants/board";
import {
  UTILITY_RENT_MULTIPLIER_NO_OWNED,
  UTILITY_RENT_MULTIPLIER_BOTH_OWNED,
} from "@/constants/rules";
import type { BoardState } from "@/types/game";

/** Множители ренты для улиц: уровень 0 (пусто), 1–4 дома, отель. Для монополии без домов рента ×2. */
const STREET_RENT_MULTIPLIERS: Record<number, number> = {
  0: 1,
  1: 5,
  2: 15,
  3: 45,
  4: 120, // отель
};

/**
 * Рента за одну станцию; за каждую следующую станцию у того же владельца — кратно.
 * Классика: 25, 50, 100, 200.
 */
export const STATION_RENTS = [25, 50, 100, 200];

/**
 * Вычисляет ренту за клетку при остановке на ней.
 * @param cellIndex индекс клетки 0..35
 * @param boardState состояние доски (владельцы, залог, постройки)
 * @param ownerId владелец клетки (кто получает ренту)
 * @param diceSum сумма кубиков (для коммунальных)
 */
export function getRent(
  cellIndex: number,
  boardState: BoardState,
  ownerId: string,
  diceSum: number,
): number {
  const cell = BOARD_CELLS[cellIndex];
  if (!cell) return 0;

  if (cell.type === "street") {
    const state = boardState[cellIndex];
    if (!state || state.mortgaged) return 0;
    const base = cell.baseRent ?? 0;
    const mult = STREET_RENT_MULTIPLIERS[state.buildingLevel] ?? 1;
    const isMonopoly = hasMonopolyOnGroup(ownerId, cell.colorGroup, boardState);
    const monopolyMultiplier = isMonopoly && state.buildingLevel === 0 ? 2 : 1;
    return base * mult * monopolyMultiplier;
  }

  if (cell.type === "station") {
    const count = countStationsOwned(ownerId, boardState);
    return STATION_RENTS[Math.min(count - 1, 3)] ?? 25;
  }

  if (cell.type === "utility") {
    const count = countUtilitiesOwned(ownerId, boardState);
    const mult =
      count >= 2
        ? UTILITY_RENT_MULTIPLIER_BOTH_OWNED
        : UTILITY_RENT_MULTIPLIER_NO_OWNED;
    return diceSum * mult;
  }

  return 0;
}

function hasMonopolyOnGroup(
  ownerId: string,
  colorGroup: string | undefined,
  boardState: BoardState,
): boolean {
  if (!colorGroup || colorGroup === "railroad" || colorGroup === "utility")
    return false;
  const cellsInGroup = BOARD_CELLS.filter((c) => c.colorGroup === colorGroup);
  return cellsInGroup.every(
    (c) => boardState[c.id]?.ownerId === ownerId && !boardState[c.id]?.mortgaged,
  );
}

function countStationsOwned(ownerId: string, boardState: BoardState): number {
  return BOARD_CELLS.filter(
    (c) => c.type === "station" && boardState[c.id]?.ownerId === ownerId,
  ).length;
}

function countUtilitiesOwned(ownerId: string, boardState: BoardState): number {
  return BOARD_CELLS.filter(
    (c) => c.type === "utility" && boardState[c.id]?.ownerId === ownerId,
  ).length;
}
