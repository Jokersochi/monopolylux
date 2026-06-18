import type { GamePhase } from "@/types/game";

/** Действия FSM (Фаза 2): полный набор событий для переходов состояний */
export type GameAction =
  | { type: "ROLL" }
  | { type: "MOVEMENT_DONE" }
  | { type: "BUY"; cellIndex: number }
  | { type: "DECLINE" }
  | { type: "PAY_RENT" }
  | { type: "PAY_TAX" }
  | { type: "USE_CARD" }
  | { type: "PAY_JAIL" }
  | { type: "END_TURN" }
  | { type: "BUILD"; cellIndex: number }
  | { type: "MORTGAGE"; cellIndex: number }
  | { type: "UNMORTGAGE"; cellIndex: number }
  | { type: "RESOLVE_CHANCE_OR_CHEST" }
  | { type: "GO_TO_JAIL" }
  | { type: "RESET" };

/**
 * Редуктор переходов состояний игры.
 * Соответствует фазам: idle → rolling → moving → cellAction → (building опционально) → idle.
 * Подсостояния аукциона и обмена — заглушки до Фазы 4.
 */
export function gameReducer(phase: GamePhase, action: GameAction): GamePhase {
  switch (action.type) {
    case "RESET":
      return "idle";
    case "ROLL":
      return phase === "idle" ? "rolling" : phase;
    case "MOVEMENT_DONE":
      return phase === "moving" ? "cellAction" : phase;
    case "BUY":
    case "DECLINE":
    case "PAY_RENT":
    case "PAY_TAX":
    case "USE_CARD":
    case "PAY_JAIL":
    case "RESOLVE_CHANCE_OR_CHEST":
      return phase === "cellAction" ? "idle" : phase;
    case "END_TURN":
      return phase === "idle" || phase === "cellAction" ? "idle" : phase;
    case "BUILD":
    case "MORTGAGE":
    case "UNMORTGAGE":
      return phase === "building" || phase === "idle" ? phase : phase;
    case "GO_TO_JAIL":
      return "idle";
    default:
      return phase;
  }
}
