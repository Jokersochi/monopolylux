import {
    emitAuctionPass,
    emitPassBuy,
    emitPayJailFine,
    emitPayRent,
    emitPayTax,
    emitResolveChanceChest,
    emitRollDice,
    emitRollFromJail,
    emitUseJailCard,
    subscribeGameState,
} from "@/api/socket";
import { BOARD_CELLS } from "@/constants/board";
import { useBotTurn } from "@/hooks/useBotTurn";
import { getStoredRoom, useReconnect } from "@/hooks/useReconnect";
import { useTurnTimer } from "@/hooks/useTurnTimer";
import { recordGameResult } from "@/lib/profile";
import { playSound } from "@/lib/sound";
import { useGameStore } from "@/store/gameStore";
import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { AuctionModal } from "./AuctionModal";
import { Board } from "./Board";
import { CellActionModal } from "./CellActionModal";
import { PlayerSidebar } from "./PlayerSidebar";
import { PortfolioPanel } from "./PortfolioPanel";
import { PropertyPanel, TradeModal } from "./PropertyPanel";
import { ThemeToggle } from "./ThemeToggle";
import { TradeOfferNotification } from "./TradeOfferNotification";
import { TurnInfoBar } from "./TurnInfoBar";

export function GameLayout() {
  const location = useLocation();
  const stateRoom = location.state as {
    roomId?: string;
    myPlayerId?: string;
  } | null;
  const stored = getStoredRoom();
  const roomId = stateRoom?.roomId ?? stored?.roomId;
  const myPlayerId = stateRoom?.myPlayerId ?? stored?.playerId;
  const playerName = stored?.playerName;

  useReconnect(roomId, myPlayerId, playerName);

  const {
    players,
    currentPlayerIndex,
    lastDice,
    phase,
    pendingAction,
    boardState,
    auction,
    pendingTrade,
    gameSettings,
    rollDice,
    moveCurrentPlayer,
    reset,
    rollFromJail,
    payJailFine,
    useJailCard: playJailCard,
    passBuy,
    payRent,
    payTax,
    resolveChanceOrChest,
    auctionPass,
    saveGame,
    loadGame,
  } = useGameStore();
  const [rolling, setRolling] = useState(false);
  const gameResultRecordedRef = useRef(false);

  const currentPlayer = players[currentPlayerIndex];
  const [moveFromPosition, setMoveFromPosition] = useState<number | undefined>(
    undefined,
  );

  useEffect(() => {
    if (!roomId) return;
    return subscribeGameState(roomId);
  }, [roomId]);

  // Локальная игра: при одном победителе записать результат в профиль
  useEffect(() => {
    if (roomId) return;
    if (phase === "idle" && lastDice === null && currentPlayerIndex === 0) {
      gameResultRecordedRef.current = false;
    }
    const active = players.filter((p) => !p.bankrupt);
    if (active.length !== 1 || gameResultRecordedRef.current) return;
    const winnerId = active[0].id;
    const humanPlace = winnerId === "1" ? 1 : Math.min(2, players.length);
    gameResultRecordedRef.current = true;
    recordGameResult(winnerId, "1", humanPlace);
  }, [roomId, phase, players, currentPlayerIndex, lastDice]);

  const handleRoll = () => {
    if (phase !== "idle" || !currentPlayer) return;
    if (roomId) {
      setRolling(true);
      if (currentPlayer.inJail) emitRollFromJail(roomId);
      else emitRollDice(roomId);
      setTimeout(() => setRolling(false), 800);
      return;
    }
    if (currentPlayer.inJail) {
      setRolling(true);
      rollFromJail();
      setRolling(false);
      return;
    }
    setRolling(true);
    playSound("dice");
    if (currentPlayer) setMoveFromPosition(currentPlayer.position);
    const [d1, d2] = rollDice();
    const sum = d1 + d2;
    setTimeout(() => {
      setRolling(false);
      moveCurrentPlayer(sum);
      setTimeout(() => setMoveFromPosition(undefined), 400);
    }, 600);
  };

  const handleJailPay = () => {
    if (roomId) emitPayJailFine(roomId);
    else payJailFine();
  };
  const handleJailCard = () => {
    if (roomId) emitUseJailCard(roomId);
    else playJailCard();
  };

  const canRoll = phase === "idle" || phase === "rolling";
  const showJailOptions = phase === "idle" && currentPlayer?.inJail === true;

  const isMyTurn = !roomId || currentPlayer?.id === myPlayerId;
  const needsDecision =
    (phase === "cellAction" && pendingAction) || phase === "auction";
  const turnTimeLimit = gameSettings?.turnTimeLimitSeconds ?? 0;
  const turnTimerActive =
    isMyTurn && !!needsDecision && turnTimeLimit > 0 && !currentPlayer?.isBot;

  const triggerDefaultAction = () => {
    if (phase === "auction") {
      if (roomId) emitAuctionPass(roomId);
      else auctionPass();
      return;
    }
    if (!pendingAction) return;
    if (pendingAction.type === "buy") {
      if (roomId) emitPassBuy(roomId);
      else passBuy();
    } else if (pendingAction.type === "rent") {
      if (roomId) emitPayRent(roomId);
      else payRent();
    } else if (pendingAction.type === "tax") {
      if (roomId) emitPayTax(roomId);
      else payTax();
    } else if (
      pendingAction.type === "chance" ||
      pendingAction.type === "chest"
    ) {
      if (roomId) emitResolveChanceChest(roomId);
      else resolveChanceOrChest();
    }
  };

  const turnTimerSecondsLeft = useTurnTimer(
    turnTimerActive,
    turnTimeLimit,
    triggerDefaultAction,
  );

  useBotTurn(roomId, handleRoll);

  const currentCell =
    currentPlayer != null ? BOARD_CELLS[currentPlayer.position] : null;
  const currentCellState =
    currentCell != null ? boardState[currentCell.id] : undefined;
  const currentOwner =
    currentCellState?.ownerId != null
      ? players.find((p) => p.id === currentCellState.ownerId)
      : undefined;

  const [tradeOpen, setTradeOpen] = useState(false);

  return (
    <div className="min-h-screen bg-page text-text-primary p-4 flex flex-col items-center gap-6">
      <header className="flex items-center justify-center gap-4">
        <h1 className="text-2xl font-bold text-accent" id="game-title">
          Монополия Люкс
        </h1>
        <ThemeToggle />
      </header>

      <div className="w-full max-w-6xl">
        <div className="lux-panel lux-panel-enter p-4 lg:p-6 flex flex-col xl:flex-row gap-6">
          <div className="flex flex-col gap-4 flex-[2] items-center">
            <Board
              players={players}
              currentPlayerIndex={currentPlayerIndex}
              boardState={boardState}
              moveFromPosition={moveFromPosition}
            />

            <TurnInfoBar
              currentPlayer={currentPlayer}
              lastDice={lastDice}
              rolling={rolling}
              canRoll={canRoll}
              showJailOptions={showJailOptions}
              onRoll={handleRoll}
              onJailPay={handleJailPay}
              onJailCard={handleJailCard}
              canReset={!roomId}
              onReset={reset}
              onSave={!roomId ? saveGame : undefined}
              onLoad={!roomId ? loadGame : undefined}
              turnTimerSecondsLeft={turnTimerSecondsLeft}
            />

            <PropertyPanel
              cell={currentCell}
              state={currentCellState}
              owner={currentOwner}
              currentPlayer={currentPlayer}
              onTradeClick={() => setTradeOpen(true)}
            />

            <CellActionModal
              pendingAction={pendingAction}
              currentPlayer={currentPlayer}
              players={players}
              roomId={roomId}
            />
            {phase === "auction" && auction && (
              <AuctionModal
                auction={auction}
                currentPlayerId={myPlayerId}
                players={players}
                roomId={roomId}
              />
            )}
          </div>

          <div className="flex flex-col gap-4 flex-1 max-w-xs w-full">
            <PlayerSidebar
              players={players}
              currentPlayerIndex={currentPlayerIndex}
              boardState={boardState}
            />
            {currentPlayer && (
              <PortfolioPanel
                player={currentPlayer}
                boardState={boardState}
                isCurrentPlayer
                allowBuild
                roomId={roomId}
              />
            )}
          </div>
        </div>
      </div>
      <TradeModal
        open={tradeOpen}
        cell={currentCell}
        state={currentCellState}
        owner={currentOwner}
        currentPlayer={currentPlayer}
        boardState={boardState}
        allowMortgage={true}
        roomId={roomId}
        onClose={() => setTradeOpen(false)}
      />
      {pendingTrade && myPlayerId && (
        <TradeOfferNotification
          pendingTrade={pendingTrade}
          players={players}
          currentPlayerId={myPlayerId}
          roomId={roomId}
        />
      )}
    </div>
  );
}
