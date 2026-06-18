import { BOARD_CELLS } from "@/constants/board";
import {
  MORTGAGE_GET_PERCENT,
  MORTGAGE_REDEEM_PERCENT,
} from "@/constants/rules";
import type { BoardState } from "@/types/game";

/** Сумма, которую игрок получает при залоге участка (половина стоимости). */
export function getMortgageValue(cellIndex: number): number {
  const cell = BOARD_CELLS[cellIndex];
  const cost = cell?.cost ?? 0;
  return Math.floor(cost * MORTGAGE_GET_PERCENT);
}

/** Сумма, которую нужно заплатить, чтобы снять с залога (полученная при залоге + 10%). */
export function getRedeemCost(cellIndex: number): number {
  const value = getMortgageValue(cellIndex);
  return value + Math.ceil(value * MORTGAGE_REDEEM_PERCENT);
}

/** Можно ли заложить: участок с недвижимостью, владелец — игрок, не заложен, на нём нет домов. */
export function canMortgage(
  cellIndex: number,
  ownerId: string,
  boardState: BoardState,
): boolean {
  const cell = BOARD_CELLS[cellIndex];
  if (!cell || !cell.cost) return false; // только участки с ценой
  const state = boardState[cellIndex];
  return (
    state?.ownerId === ownerId &&
    !state.mortgaged &&
    state.buildingLevel === 0
  );
}

/** Можно ли снять с залога: участок заложен и принадлежит игроку. */
export function canUnmortgage(
  cellIndex: number,
  ownerId: string,
  boardState: BoardState,
): boolean {
  const state = boardState[cellIndex];
  return state?.ownerId === ownerId && state.mortgaged === true;
}
