import { emitTradeAccept, emitTradeReject } from "@/api/socket";
import { BOARD_CELLS } from "@/constants/board";
import type { GameState } from "@/types/game";
import { motion } from "framer-motion";

interface TradeOfferNotificationProps {
  pendingTrade: NonNullable<GameState["pendingTrade"]>;
  players: GameState["players"];
  currentPlayerId: string;
  roomId?: string;
}

export function TradeOfferNotification({
  pendingTrade,
  players,
  currentPlayerId,
  roomId,
}: TradeOfferNotificationProps) {
  if (pendingTrade.toPlayerId !== currentPlayerId || !roomId) return null;

  const fromPlayer = players.find((p) => p.id === pendingTrade.fromPlayerId);

  const handleAccept = () => {
    emitTradeAccept(roomId);
  };
  const handleReject = () => {
    emitTradeReject(roomId);
  };

  const offerProps = pendingTrade.offerProperties
    .map((id) => BOARD_CELLS[id]?.name)
    .filter(Boolean);
  const requestProps = pendingTrade.requestProperties
    .map((id) => BOARD_CELLS[id]?.name)
    .filter(Boolean);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 max-w-md w-full mx-4"
    >
      <div className="lux-panel p-4 shadow-xl">
        <p className="text-sm font-semibold text-accent mb-2">
          {fromPlayer?.name ?? "Игрок"} предлагает сделку
        </p>
        <div className="text-xs text-text-secondary space-y-1 mb-3">
          {pendingTrade.offerMoney > 0 && (
            <p>Вам платят: {pendingTrade.offerMoney} ₽</p>
          )}
          {offerProps.length > 0 && (
            <p>Вам отдают участки: {offerProps.join(", ")}</p>
          )}
          {pendingTrade.requestMoney > 0 && (
            <p>Просят с вас: {pendingTrade.requestMoney} ₽</p>
          )}
          {requestProps.length > 0 && (
            <p>Просят ваши участки: {requestProps.join(", ")}</p>
          )}
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleAccept}
            className="flex-1 px-3 py-2 rounded-lg bg-amber-500 text-stone-900 font-medium hover:bg-amber-400"
          >
            Принять
          </button>
          <button
            type="button"
            onClick={handleReject}
            className="flex-1 px-3 py-2 rounded-lg bg-panel-hover text-text-primary"
          >
            Отклонить
          </button>
        </div>
      </div>
    </motion.div>
  );
}
