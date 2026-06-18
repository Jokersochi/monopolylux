import { emitAuctionBid, emitAuctionPass } from "@/api/socket";
import { BOARD_CELLS } from "@/constants/board";
import { useGameStore } from "@/store/gameStore";
import type { AuctionState } from "@/types/game";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";

const AUCTION_TIMER_SEC = 30;

interface AuctionModalProps {
  auction: AuctionState;
  currentPlayerId: string | undefined;
  players: { id: string; name: string; money: number; bankrupt: boolean }[];
  roomId?: string;
}

const MIN_BID_STEP = 10;

export function AuctionModal({
  auction,
  currentPlayerId,
  players,
  roomId,
}: AuctionModalProps) {
  const { auctionBid, auctionPass, currentPlayerIndex } = useGameStore();
  const [bidInput, setBidInput] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(AUCTION_TIMER_SEC);
  const cell = BOARD_CELLS[auction.cellIndex];

  useEffect(() => {
    setSecondsLeft(AUCTION_TIMER_SEC);
    const t = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearInterval(t);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [auction.cellIndex]);

  const currentBidderIdx = auction.currentBidderIndex ?? currentPlayerIndex;
  const currentBidderId = players[currentBidderIdx % players.length]?.id;
  const isMyTurn =
    roomId != null
      ? currentPlayerId === currentBidderId &&
        !auction.passedPlayerIds.includes(currentPlayerId ?? "")
      : currentBidderId != null &&
        !auction.passedPlayerIds.includes(currentBidderId);
  const havePassed = currentPlayerId
    ? auction.passedPlayerIds.includes(currentPlayerId)
    : false;
  const myPlayer = currentPlayerId
    ? players.find((p) => p.id === currentPlayerId)
    : players[currentBidderIdx % players.length];
  const minBid = auction.currentBid + MIN_BID_STEP;

  useEffect(() => {
    if (secondsLeft === 0 && roomId && !havePassed && isMyTurn) {
      emitAuctionPass(roomId);
    }
  }, [secondsLeft, roomId, havePassed, isMyTurn]);

  const handleBid = () => {
    const amount = parseInt(bidInput, 10);
    if (Number.isNaN(amount) || amount < minBid) return;
    if (roomId) emitAuctionBid(roomId, amount);
    else auctionBid(amount);
    setBidInput("");
  };

  const handlePass = () => {
    if (roomId) emitAuctionPass(roomId);
    else auctionPass();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-20 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-labelledby="auction-title"
    >
      <motion.div
        initial={{ scale: 0.95 }}
        animate={{ scale: 1 }}
        className="bg-panel rounded-xl shadow-xl p-6 max-w-sm w-full"
      >
        <h2 id="auction-title" className="text-lg font-bold text-accent mb-2">
          Аукцион
        </h2>
        <p className="text-text-primary mb-1">
          Участок:{" "}
          <strong>{cell?.name ?? `Клетка ${auction.cellIndex}`}</strong>
        </p>
        <p className="text-text-secondary text-sm mb-2">
          Стартовая цена: {auction.cost} ₽ · Текущая ставка:{" "}
          <strong className="text-text-primary">{auction.currentBid} ₽</strong>
          {auction.highestBidderId && (
            <>
              {" "}
              · Лидер:{" "}
              {players.find((p) => p.id === auction.highestBidderId)?.name}
            </>
          )}
        </p>
        <p className="text-amber-400 text-sm mb-3">
          Осталось времени: <strong>{secondsLeft}</strong> сек
        </p>
        {roomId ? (
          havePassed ? (
            <p className="text-text-secondary">Вы уже спасовали.</p>
          ) : (
            <>
              <p className="text-text-secondary text-sm mb-2">
                Ваш баланс: {myPlayer?.money ?? 0} ₽. Мин. ставка: {minBid} ₽
              </p>
              <div className="flex gap-2 mb-3">
                <input
                  type="number"
                  min={minBid}
                  value={bidInput}
                  onChange={(e) => setBidInput(e.target.value)}
                  className="flex-1 rounded-lg px-3 py-2 bg-stone-800 text-text-primary border border-stone-600"
                  placeholder={`от ${minBid}`}
                />
                <button
                  type="button"
                  onClick={handleBid}
                  disabled={
                    !bidInput ||
                    parseInt(bidInput, 10) < minBid ||
                    (myPlayer?.money ?? 0) < minBid
                  }
                  className="px-4 py-2 rounded-lg bg-amber-500 text-stone-900 font-semibold disabled:opacity-50 hover:bg-amber-400"
                >
                  Ставка
                </button>
              </div>
              <button
                type="button"
                onClick={handlePass}
                className="w-full px-4 py-2 rounded-lg bg-panel-hover text-text-primary"
              >
                Пас
              </button>
            </>
          )
        ) : (
          <>
            <p className="text-text-secondary text-sm mb-2">
              Ход: {players[currentBidderIdx % players.length]?.name}. Баланс:{" "}
              {players[currentBidderIdx % players.length]?.money} ₽. Мин.
              ставка: {minBid} ₽
            </p>
            {isMyTurn && (
              <>
                <div className="flex gap-2 mb-3">
                  <input
                    type="number"
                    min={minBid}
                    value={bidInput}
                    onChange={(e) => setBidInput(e.target.value)}
                    className="flex-1 rounded-lg px-3 py-2 bg-stone-800 text-text-primary border border-stone-600"
                    placeholder={`от ${minBid}`}
                  />
                  <button
                    type="button"
                    onClick={handleBid}
                    disabled={
                      !bidInput ||
                      parseInt(bidInput, 10) < minBid ||
                      (players[currentBidderIdx % players.length]?.money ?? 0) <
                        minBid
                    }
                    className="px-4 py-2 rounded-lg bg-amber-500 text-stone-900 font-semibold disabled:opacity-50 hover:bg-amber-400"
                  >
                    Ставка
                  </button>
                </div>
                <button
                  type="button"
                  onClick={handlePass}
                  className="w-full px-4 py-2 rounded-lg bg-panel-hover text-text-primary"
                >
                  Пас
                </button>
              </>
            )}
          </>
        )}
      </motion.div>
    </motion.div>
  );
}
