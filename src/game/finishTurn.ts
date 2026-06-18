import type { GameState, Player } from "@/types/game";

export interface FinishTurnInput {
  lastDice: GameState["lastDice"];
  doublesCount: number;
  players: Player[];
  currentPlayerIndex: number;
}

/**
 * Вычисляет обновление состояния после завершения действия на клетке:
 * три дубля подряд → в тюрьму и ход следующему;
 * дубль → ход остаётся, увеличиваем счётчик дублей;
 * иначе → ход следующему, сброс счётчика дублей.
 */
export function getFinishCellActionUpdate(
  input: FinishTurnInput,
): Partial<GameState> {
  const { lastDice, doublesCount, players, currentPlayerIndex } = input;
  const isDouble = lastDice != null && lastDice[0] === lastDice[1];
  const newDoubles = isDouble ? doublesCount + 1 : 0;
  const tripleDoubles = newDoubles >= 3;

  if (tripleDoubles) {
    const next = [...players];
    const idx = currentPlayerIndex % next.length;
    const p = next[idx];
    if (!p) return {};
    next[idx] = {
      ...p,
      position: 10,
      inJail: true,
      jailTurns: 0,
    };
    return {
      players: next,
      phase: "idle",
      currentPlayerIndex: (currentPlayerIndex + 1) % players.length,
      doublesCount: 0,
      pendingAction: null,
    };
  }

  if (isDouble) {
    return {
      phase: "idle",
      doublesCount: newDoubles,
      pendingAction: null,
    };
  }

  return {
    phase: "idle",
    currentPlayerIndex: (currentPlayerIndex + 1) % players.length,
    doublesCount: 0,
    pendingAction: null,
  };
}
