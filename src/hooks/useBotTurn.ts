import { useGameStore } from "@/store/gameStore";
import { useEffect } from "react";

const BOT_DELAY_MS = 1200;
const BOT_ACTION_DELAY_MS = 800;

/**
 * В одиночной игре выполняет ход бота: бросок кубиков, затем разрешение действия (покупка/рента/налог/карта).
 */
export function useBotTurn(roomId: string | undefined, onRoll: () => void) {
  const {
    phase,
    players,
    currentPlayerIndex,
    pendingAction,
    buyProperty,
    passBuy,
    payRent,
    payTax,
    resolveChanceOrChest,
    rollFromJail,
    payJailFine,
    useJailCard: playJailCard,
  } = useGameStore();

  const currentPlayer = players[currentPlayerIndex];
  const isBot = currentPlayer?.isBot && !roomId;

  // Бот бросает кубики (idle или в тюрьме)
  useEffect(() => {
    if (!isBot || roomId) return;
    if (phase !== "idle") return;

    const timer = setTimeout(() => {
      if (currentPlayer?.inJail) {
        if (currentPlayer.money >= 50 && Math.random() > 0.5) payJailFine();
        else if (currentPlayer.getOutOfJailFreeCards > 0 && Math.random() > 0.5)
          playJailCard();
        else rollFromJail();
      } else {
        onRoll();
      }
    }, BOT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [
    isBot,
    roomId,
    phase,
    currentPlayer?.inJail,
    currentPlayer?.money,
    currentPlayer?.getOutOfJailFreeCards,
    onRoll,
    payJailFine,
    playJailCard,
    rollFromJail,
  ]);

  // После броска — движение (делает GameLayout по таймеру, бот не управляет задержкой движения)
  // Здесь обрабатываем только cellAction
  useEffect(() => {
    if (!isBot || roomId) return;
    if (phase !== "cellAction" || !pendingAction) return;

    const action = pendingAction;
    const timer = setTimeout(() => {
      if (action.type === "buy") {
        const buyAction = action;
        if (
          currentPlayer &&
          currentPlayer.money >= buyAction.cost &&
          Math.random() > 0.4
        ) {
          buyProperty(buyAction.cellIndex);
        } else {
          passBuy();
        }
      } else if (action.type === "rent") payRent();
      else if (action.type === "tax") payTax();
      else if (action.type === "chance" || action.type === "chest")
        resolveChanceOrChest();
    }, BOT_ACTION_DELAY_MS);
    return () => clearTimeout(timer);
  }, [
    isBot,
    roomId,
    phase,
    pendingAction,
    currentPlayer?.money,
    buyProperty,
    passBuy,
    payRent,
    payTax,
    resolveChanceOrChest,
  ]);
}
