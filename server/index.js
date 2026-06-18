import express from "express";
import { createServer } from "http";
import path from "path";
import { Server } from "socket.io";
import { fileURLToPath } from "url";
import {
    applyAuctionBid,
    applyAuctionPass,
    applyBuild,
    applyBuy,
    applyMortgage,
    applyPassBuy,
    applyPayJailFine,
    applyPayRent,
    applyPayTax,
    applyRedeem,
    applyResolveChanceOrChest,
    applyRollAndMove,
    applyRollFromJail,
    applyTradeAccept,
    applyTradeOffer,
    applyTradeReject,
    applyUseJailCard,
    createInitialState,
} from "./gameState.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: "*" },
});

const rooms = new Map();
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function generateRoomCode() {
  let code = "";
  for (let i = 0; i < 6; i++)
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  return code;
}

/** Очередь быстрого матча: сокеты ожидающих игроков */
const quickPlayQueue = [];

const distPath = path.join(__dirname, "..", "dist");
app.use(express.static(distPath));

app.get("*", (req, res) => {
  res.sendFile(path.join(distPath, "index.html"));
});

function getRoom(socket) {
  const roomId = Array.from(socket.rooms).find((r) => r !== socket.id);
  return roomId ? rooms.get(roomId) : null;
}

function getPlayerId(room, socketId) {
  if (!room?.slots) return null;
  return (
    Object.keys(room.slots).find((k) => room.slots[k].socketId === socketId) ||
    null
  );
}

function getCurrentSocketId(room) {
  if (!room?.state || !room.playerOrder?.length) return null;
  const pid =
    room.playerOrder[room.state.currentPlayerIndex % room.playerOrder.length];
  return room.slots[pid]?.socketId || null;
}

function getCurrentPlayerId(room) {
  if (!room?.state || !room.playerOrder?.length) return null;
  return room.playerOrder[
    room.state.currentPlayerIndex % room.playerOrder.length
  ];
}

const BOT_DELAY_MS = 1500;

function scheduleBotTurnIfNeeded(io, roomId, rooms) {
  const room = rooms.get(roomId);
  if (!room?.state) return;
  const idx = room.state.currentPlayerIndex % room.state.players.length;
  const current = room.state.players[idx];
  if (!current?.isBot) return;
  setTimeout(() => runBotTurn(io, roomId, rooms), BOT_DELAY_MS);
}

function runBotTurn(io, roomId, rooms) {
  const room = rooms.get(roomId);
  if (!room?.state) return;
  const state = room.state;
  const idx = state.currentPlayerIndex % state.players.length;
  const current = state.players[idx];
  if (!current?.isBot || current.bankrupt) return;

  if (state.phase === "idle") {
    if (current.inJail) {
      const r = Math.random();
      if (current.getOutOfJailFreeCards >= 1 && r < 0.33) {
        room.state = applyUseJailCard(state);
      } else if (current.money >= 50 && r < 0.66) {
        room.state = applyPayJailFine(state);
      } else {
        const d1 = Math.floor(Math.random() * 6) + 1;
        const d2 = Math.floor(Math.random() * 6) + 1;
        room.state = applyRollFromJail(state, d1, d2);
      }
    } else {
      const d1 = Math.floor(Math.random() * 6) + 1;
      const d2 = Math.floor(Math.random() * 6) + 1;
      room.state = applyRollAndMove(state, d1, d2);
    }
    io.to(roomId).emit("game_state", room.state);
    scheduleBotTurnIfNeeded(io, roomId, rooms);
    return;
  }

  if (state.phase === "cellAction" && state.pendingAction) {
    const pa = state.pendingAction;
    if (pa.type === "buy") {
      if (current.money >= pa.cost && Math.random() < 0.5)
        room.state = applyBuy(state, pa.cellIndex);
      else room.state = applyPassBuy(state);
    } else if (pa.type === "rent" || pa.type === "tax") {
      room.state =
        pa.type === "rent" ? applyPayRent(state) : applyPayTax(state);
    } else if (pa.type === "chance" || pa.type === "chest") {
      room.state = applyResolveChanceOrChest(state);
    } else {
      room.state = applyPassBuy(state);
    }
    io.to(roomId).emit("game_state", room.state);
    scheduleBotTurnIfNeeded(io, roomId, rooms);
    return;
  }

  if (state.phase === "auction" && state.auction) {
    room.state = applyAuctionPass(state, current.id);
    io.to(roomId).emit("game_state", room.state);
    scheduleBotTurnIfNeeded(io, roomId, rooms);
  }
}

io.on("connection", (socket) => {
  socket.on("create_room", (roomId, playerName, callback) => {
    const code =
      roomId && String(roomId).trim().length === 6
        ? String(roomId).trim().toUpperCase()
        : generateRoomCode();
    if (rooms.has(code)) {
      callback?.({ ok: false, error: "Комната занята" });
      return;
    }
    socket.join(code);
    const slots = { 1: { socketId: socket.id, name: playerName || "Игрок 1" } };
    for (let i = 2; i <= 6; i++)
      slots[String(i)] = { socketId: null, name: "" };
    rooms.set(code, {
      state: null,
      slots,
      playerOrder: ["1"],
      hostId: socket.id,
    });
    callback?.({
      ok: true,
      roomId: code,
      playerId: "1",
      slots,
      playerOrder: ["1"],
    });
  });

  socket.on("join_room", (roomId, playerName, callback) => {
    const code = roomId ? String(roomId).trim().toUpperCase() : "";
    const room = rooms.get(code);
    if (!room) {
      callback?.({ ok: false, error: "Комната не найдена" });
      return;
    }
    const pid = Object.keys(room.slots).find(
      (k) => room.slots[k].socketId === null && !room.slots[k].isBot,
    );
    if (!pid) {
      callback?.({ ok: false, error: "Комната заполнена" });
      return;
    }
    socket.join(code);
    room.slots[pid] = {
      socketId: socket.id,
      name: playerName || `Игрок ${pid}`,
    };
    if (!room.playerOrder.includes(pid)) room.playerOrder.push(pid);
    room.playerOrder.sort((a, b) => Number(a) - Number(b));
    callback?.({
      ok: true,
      roomId: code,
      playerId: pid,
      state: room.state,
      slots: room.slots,
      playerOrder: room.playerOrder,
    });
  });

  socket.on("rejoin_room", (roomId, playerId, playerName, callback) => {
    const code = roomId ? String(roomId).trim().toUpperCase() : "";
    const room = rooms.get(code);
    if (!room || !room.slots[playerId]) {
      callback?.({ ok: false, error: "Комната не найдена" });
      return;
    }
    const slot = room.slots[playerId];
    if (slot.socketId && io.sockets.sockets.get(slot.socketId)) {
      callback?.({ ok: false, error: "Слот занят" });
      return;
    }
    slot.socketId = socket.id;
    slot.name = playerName || slot.name || "Игрок";
    socket.join(code);
    callback?.({ ok: true, roomId: code, playerId, state: room.state });
  });

  socket.on("quick_play_join", (playerName, callback) => {
    quickPlayQueue.push({
      socketId: socket.id,
      playerName: playerName || "Игрок",
    });
    callback?.({ ok: true, queuePosition: quickPlayQueue.length });
    while (quickPlayQueue.length >= 2) {
      const a = quickPlayQueue.shift();
      const b = quickPlayQueue.shift();
      const code = generateRoomCode();
      if (rooms.has(code)) continue;
      const slots = {
        1: { socketId: a.socketId, name: a.playerName },
        2: { socketId: b.socketId, name: b.playerName },
      };
      for (let i = 3; i <= 6; i++)
        slots[String(i)] = { socketId: null, name: "" };
      rooms.set(code, {
        state: null,
        slots,
        playerOrder: ["1", "2"],
        hostId: a.socketId,
      });
      const room = rooms.get(code);
      io.sockets.sockets.get(a.socketId)?.join(code);
      io.sockets.sockets.get(b.socketId)?.join(code);
      room.state = createInitialState(["1", "2"]);
      room.state.players = room.state.players.map((p, i) => ({
        ...p,
        id: ["1", "2"][i],
        name: room.slots["1"]?.name || "Игрок 1",
      }));
      room.state.players[1].name = room.slots["2"]?.name || "Игрок 2";
      io.to(code).emit("game_state", room.state);
      io.to(a.socketId).emit("game_found", {
        roomId: code,
        playerId: "1",
        state: room.state,
      });
      io.to(b.socketId).emit("game_found", {
        roomId: code,
        playerId: "2",
        state: room.state,
      });
    }
  });

  socket.on("add_bot", (roomId) => {
    const room = rooms.get(roomId);
    if (!room || room.state) return;
    if (getPlayerId(room, socket.id) !== "1") return;
    const botSlot = [2, 3, 4, 5, 6].find(
      (i) => !room.slots[String(i)]?.socketId && !room.slots[String(i)]?.isBot,
    );
    if (!botSlot) return;
    const pid = String(botSlot);
    const botCount = room.playerOrder.filter(
      (id) => room.slots[id]?.isBot,
    ).length;
    room.slots[pid] = { isBot: true, name: `Бот ${botCount + 1}` };
    if (!room.playerOrder.includes(pid)) room.playerOrder.push(pid);
    room.playerOrder.sort((a, b) => Number(a) - Number(b));
    io.to(roomId).emit("room_slots", {
      slots: room.slots,
      playerOrder: room.playerOrder,
    });
  });

  socket.on("start_game", (roomId, settings) => {
    const room = rooms.get(roomId);
    if (!room || room.state) return;
    const playerIds = room.playerOrder.filter(
      (pid) => room.slots[pid]?.socketId || room.slots[pid]?.isBot,
    );
    const botIds = playerIds.filter((pid) => room.slots[pid]?.isBot);
    if (playerIds.length < 2) return;
    room.state = createInitialState(playerIds, {
      ...(settings || {}),
      botIds,
    });
    room.state.players = room.state.players.map((p, i) => ({
      ...p,
      id: playerIds[i],
      name: room.slots[playerIds[i]]?.name || `Игрок ${i + 1}`,
    }));
    io.to(roomId).emit("game_state", room.state);
    scheduleBotTurnIfNeeded(io, roomId, rooms);
  });

  socket.on("roll_dice", (roomId) => {
    const room = rooms.get(roomId);
    if (!room?.state || room.state.phase !== "idle") return;
    if (getCurrentSocketId(room) !== socket.id) return;
    if (
      room.state.players[
        room.state.currentPlayerIndex % room.state.players.length
      ].inJail
    )
      return;
    const d1 = Math.floor(Math.random() * 6) + 1;
    const d2 = Math.floor(Math.random() * 6) + 1;
    room.state = applyRollAndMove(room.state, d1, d2);
    io.to(roomId).emit("game_state", room.state);
    scheduleBotTurnIfNeeded(io, roomId, rooms);
  });

  socket.on("roll_from_jail", (roomId) => {
    const room = rooms.get(roomId);
    if (!room?.state || room.state.phase !== "idle") return;
    if (getCurrentSocketId(room) !== socket.id) return;
    const idx = room.state.currentPlayerIndex % room.state.players.length;
    if (!room.state.players[idx].inJail) return;
    const d1 = Math.floor(Math.random() * 6) + 1;
    const d2 = Math.floor(Math.random() * 6) + 1;
    room.state = applyRollFromJail(room.state, d1, d2);
    io.to(roomId).emit("game_state", room.state);
    scheduleBotTurnIfNeeded(io, roomId, rooms);
  });

  socket.on("buy_property", (roomId, cellIndex) => {
    const room = rooms.get(roomId);
    if (!room?.state || room.state.phase !== "cellAction") return;
    if (getCurrentSocketId(room) !== socket.id) return;
    room.state = applyBuy(room.state, cellIndex);
    io.to(roomId).emit("game_state", room.state);
    scheduleBotTurnIfNeeded(io, roomId, rooms);
  });

  socket.on("pass_buy", (roomId) => {
    const room = rooms.get(roomId);
    if (!room?.state) return;
    room.state = applyPassBuy(room.state);
    io.to(roomId).emit("game_state", room.state);
    scheduleBotTurnIfNeeded(io, roomId, rooms);
  });

  socket.on("auction_bid", (roomId, amount) => {
    const room = rooms.get(roomId);
    if (!room?.state || room.state.phase !== "auction") return;
    const playerId = getPlayerId(room, socket.id);
    if (!playerId) return;
    room.state = applyAuctionBid(room.state, playerId, amount);
    io.to(roomId).emit("game_state", room.state);
    scheduleBotTurnIfNeeded(io, roomId, rooms);
  });

  socket.on("auction_pass", (roomId) => {
    const room = rooms.get(roomId);
    if (!room?.state || room.state.phase !== "auction") return;
    const playerId = getPlayerId(room, socket.id);
    if (!playerId) return;
    room.state = applyAuctionPass(room.state, playerId);
    io.to(roomId).emit("game_state", room.state);
    scheduleBotTurnIfNeeded(io, roomId, rooms);
  });

  socket.on("pay_rent", (roomId) => {
    const room = rooms.get(roomId);
    if (!room?.state) return;
    room.state = applyPayRent(room.state);
    io.to(roomId).emit("game_state", room.state);
    scheduleBotTurnIfNeeded(io, roomId, rooms);
  });

  socket.on("pay_tax", (roomId) => {
    const room = rooms.get(roomId);
    if (!room?.state) return;
    room.state = applyPayTax(room.state);
    io.to(roomId).emit("game_state", room.state);
    scheduleBotTurnIfNeeded(io, roomId, rooms);
  });

  socket.on("resolve_chance_chest", (roomId) => {
    const room = rooms.get(roomId);
    if (!room?.state) return;
    room.state = applyResolveChanceOrChest(room.state);
    io.to(roomId).emit("game_state", room.state);
    scheduleBotTurnIfNeeded(io, roomId, rooms);
  });

  socket.on("pay_jail_fine", (roomId) => {
    const room = rooms.get(roomId);
    if (!room?.state) return;
    room.state = applyPayJailFine(room.state);
    io.to(roomId).emit("game_state", room.state);
    scheduleBotTurnIfNeeded(io, roomId, rooms);
  });

  socket.on("use_jail_card", (roomId) => {
    const room = rooms.get(roomId);
    if (!room?.state) return;
    room.state = applyUseJailCard(room.state);
    io.to(roomId).emit("game_state", room.state);
    scheduleBotTurnIfNeeded(io, roomId, rooms);
  });

  socket.on("mortgage", (roomId, cellIndex) => {
    const room = rooms.get(roomId);
    if (!room?.state) return;
    if (getPlayerId(room, socket.id) !== getCurrentPlayerId(room)) return;
    room.state = applyMortgage(room.state, cellIndex);
    io.to(roomId).emit("game_state", room.state);
    scheduleBotTurnIfNeeded(io, roomId, rooms);
  });

  socket.on("redeem", (roomId, cellIndex) => {
    const room = rooms.get(roomId);
    if (!room?.state) return;
    if (getPlayerId(room, socket.id) !== getCurrentPlayerId(room)) return;
    room.state = applyRedeem(room.state, cellIndex);
    io.to(roomId).emit("game_state", room.state);
    scheduleBotTurnIfNeeded(io, roomId, rooms);
  });

  socket.on("build", (roomId, cellIndex) => {
    const room = rooms.get(roomId);
    if (!room?.state) return;
    if (getPlayerId(room, socket.id) !== getCurrentPlayerId(room)) return;
    room.state = applyBuild(room.state, cellIndex);
    io.to(roomId).emit("game_state", room.state);
    scheduleBotTurnIfNeeded(io, roomId, rooms);
  });

  socket.on("trade_offer", (roomId, payload) => {
    const room = rooms.get(roomId);
    if (!room?.state) return;
    const fromId = getPlayerId(room, socket.id);
    if (!fromId || fromId !== payload.fromPlayerId) return;
    room.state = applyTradeOffer(
      room.state,
      payload.fromPlayerId,
      payload.toPlayerId,
      payload.offerProperties || [],
      payload.offerMoney || 0,
      payload.requestProperties || [],
      payload.requestMoney || 0,
    );
    io.to(roomId).emit("game_state", room.state);
    scheduleBotTurnIfNeeded(io, roomId, rooms);
  });

  socket.on("trade_accept", (roomId) => {
    const room = rooms.get(roomId);
    if (!room?.state?.pendingTrade) return;
    const toId = getPlayerId(room, socket.id);
    if (!toId || toId !== room.state.pendingTrade.toPlayerId) return;
    room.state = applyTradeAccept(room.state);
    io.to(roomId).emit("game_state", room.state);
    scheduleBotTurnIfNeeded(io, roomId, rooms);
  });

  socket.on("trade_reject", (roomId) => {
    const room = rooms.get(roomId);
    if (!room?.state) return;
    const toId = getPlayerId(room, socket.id);
    if (!toId || toId !== room.state.pendingTrade?.toPlayerId) return;
    room.state = applyTradeReject(room.state);
    io.to(roomId).emit("game_state", room.state);
    scheduleBotTurnIfNeeded(io, roomId, rooms);
  });

  socket.on("chat", (roomId, message, playerName) => {
    const room = rooms.get(roomId);
    if (!room) return;
    const text = String(message || "")
      .trim()
      .slice(0, 200);
    if (!text) return;
    io.to(roomId).emit("chat_message", {
      playerName: String(playerName || "Игрок").slice(0, 50),
      message: text,
    });
  });

  socket.on("disconnect", () => {
    for (const [roomId, room] of rooms.entries()) {
      if (!room.slots) continue;
      let found = false;
      for (const pid of Object.keys(room.slots)) {
        if (room.slots[pid].socketId === socket.id) {
          room.slots[pid].socketId = null;
          found = true;
          break;
        }
      }
      if (!found) continue;
      const connected = Object.entries(room.slots)
        .filter(([, s]) => s.socketId)
        .map(([pid, s]) => ({ playerId: pid, name: s.name }));
      if (connected.length === 0) rooms.delete(roomId);
      else io.to(roomId).emit("players_updated", connected);
      break;
    }
  });
});

const PORT = process.env.PORT || 3001;
httpServer.listen(PORT, () => {
  console.log(`Monopoly Lux server: http://localhost:${PORT}`);
});
