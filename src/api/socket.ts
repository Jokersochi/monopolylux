import { useGameStore } from "@/store/gameStore";
import type { GameState } from "@/types/game";
import { io, type Socket } from "socket.io-client";

const SOCKET_URL =
  (import.meta as unknown as { env: { VITE_SOCKET_URL?: string } }).env
    ?.VITE_SOCKET_URL ?? "http://localhost:3001";

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) socket = io(SOCKET_URL, { autoConnect: true });
  return socket;
}

export function connectSocket() {
  getSocket().connect();
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

export function createRoom(
  roomId: string,
  playerName: string,
): Promise<{
  ok: boolean;
  roomId?: string;
  playerId?: string;
  slots?: Record<string, { name?: string; isBot?: boolean; socketId?: string | null }>;
  playerOrder?: string[];
  error?: string;
}> {
  return new Promise((resolve) => {
    getSocket().emit("create_room", roomId, playerName, (res: unknown) => {
      resolve(
        res as {
          ok: boolean;
          roomId?: string;
          playerId?: string;
          error?: string;
        },
      );
    });
  });
}

export function joinRoom(
  roomId: string,
  playerName: string,
): Promise<{
  ok: boolean;
  roomId?: string;
  playerId?: string;
  state?: GameState;
  slots?: Record<string, { name?: string; isBot?: boolean; socketId?: string | null }>;
  playerOrder?: string[];
  error?: string;
}> {
  return new Promise((resolve) => {
    getSocket().emit("join_room", roomId, playerName, (res: unknown) => {
      resolve(
        res as {
          ok: boolean;
          roomId?: string;
          playerId?: string;
          state?: GameState;
          error?: string;
        },
      );
    });
  });
}

export function rejoinRoom(
  roomId: string,
  playerId: string,
  playerName: string,
): Promise<{
  ok: boolean;
  roomId?: string;
  playerId?: string;
  state?: GameState;
  error?: string;
}> {
  return new Promise((resolve) => {
    getSocket().emit(
      "rejoin_room",
      roomId,
      playerId,
      playerName,
      (res: unknown) => {
        resolve(
          res as {
            ok: boolean;
            roomId?: string;
            playerId?: string;
            state?: GameState;
            error?: string;
          },
        );
      },
    );
  });
}

export function subscribeGameState(
  _roomId: string,
  onState?: (state: GameState) => void,
): () => void {
  const s = getSocket();
  const setState = useGameStore.getState().setStateFromServer;
  const handler = (state: GameState) => {
    setState(state);
    onState?.(state);
  };
  s.on("game_state", handler);
  return () => s.off("game_state", handler);
}

export function quickPlayJoin(
  playerName: string,
): Promise<{ ok: boolean; queuePosition?: number }> {
  return new Promise((resolve) => {
    getSocket().emit("quick_play_join", playerName, (res: unknown) => {
      resolve(res as { ok: boolean; queuePosition?: number });
    });
  });
}

export function subscribeGameFound(
  cb: (data: { roomId: string; playerId: string; state?: GameState }) => void,
): () => void {
  const s = getSocket();
  s.on("game_found", cb);
  return () => s.off("game_found", cb);
}

export function startGame(
  roomId: string,
  settings?: {
    doubleGoSalary?: boolean;
    speedMode?: "classic" | "fast" | "tournament";
    turnTimeLimitSeconds?: number;
    botIds?: string[];
  },
) {
  getSocket().emit("start_game", roomId, settings);
}

export function addBot(roomId: string) {
  getSocket().emit("add_bot", roomId);
}

export function subscribeRoomSlots(
  onSlots: (data: {
    slots: Record<
      string,
      { name?: string; isBot?: boolean; socketId?: string | null }
    >;
    playerOrder: string[];
  }) => void,
): () => void {
  const s = getSocket();
  s.on("room_slots", onSlots);
  return () => s.off("room_slots", onSlots);
}

export function emitRollDice(roomId: string) {
  getSocket().emit("roll_dice", roomId);
}

export function emitRollFromJail(roomId: string) {
  getSocket().emit("roll_from_jail", roomId);
}

export function emitBuyProperty(roomId: string, cellIndex: number) {
  getSocket().emit("buy_property", roomId, cellIndex);
}

export function emitPassBuy(roomId: string) {
  getSocket().emit("pass_buy", roomId);
}

export function emitPayRent(roomId: string) {
  getSocket().emit("pay_rent", roomId);
}

export function emitPayTax(roomId: string) {
  getSocket().emit("pay_tax", roomId);
}

export function emitResolveChanceChest(roomId: string) {
  getSocket().emit("resolve_chance_chest", roomId);
}

export function emitPayJailFine(roomId: string) {
  getSocket().emit("pay_jail_fine", roomId);
}

export function emitUseJailCard(roomId: string) {
  getSocket().emit("use_jail_card", roomId);
}

export function emitAuctionBid(roomId: string, amount: number) {
  getSocket().emit("auction_bid", roomId, amount);
}

export function emitAuctionPass(roomId: string) {
  getSocket().emit("auction_pass", roomId);
}

export function emitTradeOffer(
  roomId: string,
  payload: {
    fromPlayerId: string;
    toPlayerId: string;
    offerProperties: number[];
    offerMoney: number;
    requestProperties: number[];
    requestMoney: number;
  },
) {
  getSocket().emit("trade_offer", roomId, payload);
}

export function emitTradeAccept(roomId: string) {
  getSocket().emit("trade_accept", roomId);
}

export function emitTradeReject(roomId: string) {
  getSocket().emit("trade_reject", roomId);
}

export function emitMortgage(roomId: string, cellIndex: number) {
  getSocket().emit("mortgage", roomId, cellIndex);
}

export function emitRedeem(roomId: string, cellIndex: number) {
  getSocket().emit("redeem", roomId, cellIndex);
}

export function emitBuild(roomId: string, cellIndex: number) {
  getSocket().emit("build", roomId, cellIndex);
}

export function sendChat(roomId: string, message: string, playerName: string) {
  getSocket().emit("chat", roomId, message, playerName);
}

export function subscribeChat(
  _roomId: string,
  onMessage: (data: { playerName: string; message: string }) => void,
): () => void {
  const s = getSocket();
  const handler = (data: { playerName: string; message: string }) =>
    onMessage(data);
  s.on("chat_message", handler);
  return () => s.off("chat_message", handler);
}
