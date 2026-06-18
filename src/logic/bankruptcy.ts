import type { BoardState, Player } from "@/types/game";

/**
 * Игрок не может выплатить сумму: нужно продать дома и/или заложить участки.
 * Упрощённая модель: возвращаем список возможных действий (продажа домов по одному, залог участков),
 * а итоговую проверку «хватает ли после продажи» делаем снаружи.
 */
export function getLiquidAssets(
  playerId: string,
  boardState: BoardState,
): { mortgage: number[]; sellHouse: { cellIndex: number }[] } {
  const mortgage: number[] = [];
  const sellHouse: { cellIndex: number }[] = [];
  for (const [idxStr, state] of Object.entries(boardState)) {
    const cellIndex = Number(idxStr);
    if (state.ownerId !== playerId) continue;
    if (!state.mortgaged && state.buildingLevel > 0)
      sellHouse.push({ cellIndex });
    if (!state.mortgaged && state.buildingLevel === 0) mortgage.push(cellIndex);
  }
  return { mortgage, sellHouse };
}

/** Проверка: может ли игрок заплатить сумму (баланс >= amount). */
export function canPay(player: Player, amount: number): boolean {
  return player.money >= amount && !player.bankrupt;
}

/**
 * Передаёт все участки игрока-должника выбранному кредитору.
 * Возвращает новое состояние доски (без мутации исходного).
 */
export function transferAssetsToCreditor(
  boardState: BoardState,
  debtorId: string,
  creditorId: string,
): BoardState {
  const next: BoardState = { ...boardState };
  for (const [, state] of Object.entries(next)) {
    if (state.ownerId === debtorId) {
      state.ownerId = creditorId;
    }
  }
  return next;
}

/**
 * Банк забирает все участки игрока: владельца сбрасываем, залог/постройки снимаем.
 * Возвращает новое состояние доски.
 */
export function forfeitAssetsToBank(
  boardState: BoardState,
  playerId: string,
): BoardState {
  const next: BoardState = { ...boardState };
  for (const [, state] of Object.entries(next)) {
    if (state.ownerId === playerId) {
      state.ownerId = null;
      state.mortgaged = false;
      state.buildingLevel = 0;
    }
  }
  return next;
}
