import { BOARD_CELLS } from "@/constants/board";
import { INCOME_TAX_AMOUNT, SUPER_TAX_AMOUNT } from "@/constants/rules";
import { CHANCE_CARDS } from "@/data/chanceCards";
import { COMMUNITY_CHEST_CARDS } from "@/data/communityChestCards";
import { getRent } from "@/logic/rent";
import type { BoardState, PendingAction } from "@/types/game";

/**
 * Определяет ожидающее действие при остановке на клетке:
 * покупка, рента, налог, карта Шанс/Казна или null.
 */
export function computePendingAction(
  cellIndex: number,
  playerId: string,
  boardState: BoardState,
  diceSum: number,
): PendingAction {
  const cell = BOARD_CELLS[cellIndex];
  if (!cell) return null;
  const state = boardState[cellIndex];

  if (
    cell.type === "street" ||
    cell.type === "station" ||
    cell.type === "utility"
  ) {
    if (state?.ownerId && state.ownerId !== playerId && !state.mortgaged) {
      const amount = getRent(cellIndex, boardState, state.ownerId, diceSum);
      return { type: "rent", amount, toPlayerId: state.ownerId };
    }
    if (!state?.ownerId && cell.cost != null)
      return { type: "buy", cellIndex, cost: cell.cost };
  }

  if (cell.type === "income_tax")
    return { type: "tax", amount: INCOME_TAX_AMOUNT };
  if (cell.type === "super_tax")
    return { type: "tax", amount: SUPER_TAX_AMOUNT };
  if (cell.type === "chance") {
    const card = CHANCE_CARDS[Math.floor(Math.random() * CHANCE_CARDS.length)];
    return { type: "chance", cardId: card.id };
  }
  if (cell.type === "chest") {
    const card =
      COMMUNITY_CHEST_CARDS[
        Math.floor(Math.random() * COMMUNITY_CHEST_CARDS.length)
      ];
    return { type: "chest", cardId: card.id };
  }
  return null;
}
