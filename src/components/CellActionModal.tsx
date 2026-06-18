import {
    emitBuyProperty,
    emitPassBuy,
    emitPayRent,
    emitPayTax,
    emitResolveChanceChest,
} from "@/api/socket";
import { CHANCE_CARDS } from "@/data/chanceCards";
import { COMMUNITY_CHEST_CARDS } from "@/data/communityChestCards";
import { useGameStore } from "@/store/gameStore";
import type { PendingAction, Player } from "@/types/game";
import { AnimatePresence, motion } from "framer-motion";

interface CellActionModalProps {
  pendingAction: PendingAction;
  currentPlayer: Player | undefined;
  players: Player[];
  roomId?: string;
}

export function CellActionModal({
  pendingAction,
  currentPlayer,
  players,
  roomId,
}: CellActionModalProps) {
  const { buyProperty, passBuy, payRent, payTax, resolveChanceOrChest } =
    useGameStore();

  const onBuy = (cellIndex: number) => {
    if (roomId) emitBuyProperty(roomId, cellIndex);
    else buyProperty(cellIndex);
  };
  const onPassBuy = () => {
    if (roomId) emitPassBuy(roomId);
    else passBuy();
  };
  const onPayRent = () => {
    if (roomId) emitPayRent(roomId);
    else payRent();
  };
  const onPayTax = () => {
    if (roomId) emitPayTax(roomId);
    else payTax();
  };
  const onResolveChanceChest = () => {
    if (roomId) emitResolveChanceChest(roomId);
    else resolveChanceOrChest();
  };

  if (!pendingAction || !currentPlayer) return null;

  if (pendingAction.type === "buy") {
    const canBuy = currentPlayer.money >= pendingAction.cost;
    return (
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-20 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-labelledby="cell-action-title"
        >
          <motion.div
            initial={{ scale: 0.95 }}
            animate={{ scale: 1 }}
            className="bg-panel rounded-xl shadow-xl p-6 max-w-sm w-full"
          >
            <h2
              id="cell-action-title"
              className="text-lg font-bold text-accent mb-2"
            >
              Покупка участка
            </h2>
            <p className="text-text-primary mb-4">
              Стоимость: <strong>{pendingAction.cost} ₽</strong>. У вас:{" "}
              {currentPlayer.money} ₽
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => onBuy(pendingAction.cellIndex)}
                disabled={!canBuy}
                className="flex-1 px-4 py-2 rounded-lg bg-amber-500 text-stone-900 font-semibold disabled:opacity-50 hover:bg-amber-400 transition"
              >
                Купить
              </button>
              <button
                type="button"
                onClick={onPassBuy}
                className="flex-1 px-4 py-2 rounded-lg bg-panel-hover text-text-primary transition"
              >
                Пропустить
              </button>
            </div>
          </motion.div>
        </motion.div>
      </AnimatePresence>
    );
  }

  if (pendingAction.type === "rent") {
    const toPlayer = players.find((p) => p.id === pendingAction.toPlayerId);
    const canPay = currentPlayer.money >= pendingAction.amount;
    return (
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-20 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-labelledby="rent-title"
        >
          <motion.div
            initial={{ scale: 0.95 }}
            animate={{ scale: 1 }}
            className="bg-panel rounded-xl shadow-xl p-6 max-w-sm w-full"
          >
            <h2 id="rent-title" className="text-lg font-bold text-accent mb-2">
              Рента
            </h2>
            <p className="text-text-primary mb-4">
              Заплатить <strong>{pendingAction.amount} ₽</strong> игроку{" "}
              {toPlayer?.name ?? "?"}. У вас: {currentPlayer.money} ₽
            </p>
            <button
              type="button"
              onClick={onPayRent}
              disabled={!canPay}
              className="w-full px-4 py-2 rounded-lg bg-amber-500 text-stone-900 font-semibold disabled:opacity-50 hover:bg-amber-400 transition"
            >
              Заплатить
            </button>
          </motion.div>
        </motion.div>
      </AnimatePresence>
    );
  }

  if (pendingAction.type === "tax") {
    const canPay = currentPlayer.money >= pendingAction.amount;
    return (
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-20 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-labelledby="tax-title"
        >
          <motion.div
            initial={{ scale: 0.95 }}
            animate={{ scale: 1 }}
            className="bg-panel rounded-xl shadow-xl p-6 max-w-sm w-full"
          >
            <h2 id="tax-title" className="text-lg font-bold text-accent mb-2">
              Подоходный налог
            </h2>
            <p className="text-text-primary mb-4">
              Заплатить <strong>{pendingAction.amount} ₽</strong>. У вас:{" "}
              {currentPlayer.money} ₽
            </p>
            <button
              type="button"
              onClick={onPayTax}
              disabled={!canPay}
              className="w-full px-4 py-2 rounded-lg bg-amber-500 text-stone-900 font-semibold disabled:opacity-50 hover:bg-amber-400 transition"
            >
              Заплатить
            </button>
          </motion.div>
        </motion.div>
      </AnimatePresence>
    );
  }

  if (pendingAction.type === "chance" || pendingAction.type === "chest") {
    const isChance = pendingAction.type === "chance";
    const cards = isChance ? CHANCE_CARDS : COMMUNITY_CHEST_CARDS;
    const card = cards.find((c) => c.id === pendingAction.cardId);

    return (
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-20 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-labelledby="card-title"
        >
          <motion.div
            initial={{ scale: 0.95 }}
            animate={{ scale: 1 }}
            className="bg-panel rounded-xl shadow-xl p-6 max-w-sm w-full"
          >
            <h2 id="card-title" className="text-lg font-bold text-accent mb-2">
              {isChance ? "Шанс" : "Казна"}
            </h2>
            <p className="text-text-primary mb-4">
              {card?.text ?? "Карта применяется. Продолжить ход."}
            </p>
            <button
              type="button"
              onClick={onResolveChanceChest}
              className="w-full px-4 py-2 rounded-lg bg-amber-500 text-stone-900 font-semibold hover:bg-amber-400 transition"
            >
              OK
            </button>
          </motion.div>
        </motion.div>
      </AnimatePresence>
    );
  }

  return null;
}
