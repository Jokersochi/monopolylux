import { drawAndApplyChance, drawAndApplyChest } from "./cards.js";
import {
    BOARD_CELLS,
    canBuild,
    canMortgage,
    canUnmortgage,
    computePending,
    getMortgageValue,
    getRedeemCost,
    GO_PASS_REWARD,
    HOUSE_COST_BY_GROUP,
    STARTING_MONEY,
} from "./constants.js";

function createBoardState() {
  const s = {};
  for (let i = 0; i < 36; i++)
    s[i] = { ownerId: null, mortgaged: false, buildingLevel: 0 };
  return s;
}

export function createInitialState(playerIds = ["1", "2"], settings = {}) {
  const speedMode = settings.speedMode || "classic";
  const isFast = speedMode === "fast";
  const goPassReward = settings.doubleGoSalary
    ? 400
    : isFast
      ? GO_PASS_REWARD_FAST
      : GO_PASS_REWARD;
  const startingMoney = isFast ? STARTING_MONEY_FAST : STARTING_MONEY;
  const turnTimeLimitSeconds =
    speedMode === "tournament"
      ? (settings.turnTimeLimitSeconds ?? 30)
      : (settings.turnTimeLimitSeconds ?? 0);
  const botIds = new Set(settings.botIds || []);
  const players = playerIds.map((id, i) => ({
    id,
    name: `Игрок ${i + 1}`,
    position: 0,
    money: startingMoney,
    getOutOfJailFreeCards: 0,
    inJail: false,
    jailTurns: 0,
    bankrupt: false,
    isBot: botIds.has(id),
  }));
  return {
    phase: "idle",
    players,
    currentPlayerIndex: 0,
    boardState: createBoardState(),
    lastDice: null,
    doublesCount: 0,
    pendingAction: null,
    auction: null,
    pendingTrade: null,
    gameSettings: { goPassReward, speedMode, turnTimeLimitSeconds },
  };
}

export function applyTradeOffer(
  state,
  fromPlayerId,
  toPlayerId,
  offerProperties,
  offerMoney,
  requestProperties,
  requestMoney,
) {
  const st = JSON.parse(JSON.stringify(state));
  st.pendingTrade = {
    fromPlayerId,
    toPlayerId,
    offerProperties: offerProperties || [],
    offerMoney: offerMoney || 0,
    requestProperties: requestProperties || [],
    requestMoney: requestMoney || 0,
  };
  return st;
}

export function applyTradeAccept(state) {
  const st = JSON.parse(JSON.stringify(state));
  const trade = st.pendingTrade;
  if (!trade) return st;
  const fromIdx = st.players.findIndex((p) => p.id === trade.fromPlayerId);
  const toIdx = st.players.findIndex((p) => p.id === trade.toPlayerId);
  if (fromIdx < 0 || toIdx < 0) return st;
  const from = st.players[fromIdx];
  const to = st.players[toIdx];
  const offerNet = trade.offerMoney - trade.requestMoney;
  if (from.money < trade.offerMoney || to.money < trade.requestMoney) return st;
  trade.offerProperties.forEach((cellIndex) => {
    if (st.boardState[cellIndex]?.ownerId === trade.fromPlayerId) {
      st.boardState[cellIndex] = {
        ...st.boardState[cellIndex],
        ownerId: trade.toPlayerId,
      };
    }
  });
  trade.requestProperties.forEach((cellIndex) => {
    if (st.boardState[cellIndex]?.ownerId === trade.toPlayerId) {
      st.boardState[cellIndex] = {
        ...st.boardState[cellIndex],
        ownerId: trade.fromPlayerId,
      };
    }
  });
  st.players[fromIdx] = {
    ...from,
    money: from.money - trade.offerMoney + trade.requestMoney,
  };
  st.players[toIdx] = {
    ...to,
    money: to.money - trade.requestMoney + trade.offerMoney,
  };
  st.pendingTrade = null;
  return st;
}

export function applyTradeReject(state) {
  const st = JSON.parse(JSON.stringify(state));
  st.pendingTrade = null;
  return st;
}

export function applyRollAndMove(state, d1, d2) {
  const st = JSON.parse(JSON.stringify(state));
  const idx = st.currentPlayerIndex % st.players.length;
  const p = st.players[idx];
  if (!p || p.bankrupt || p.inJail) return st;
  st.lastDice = [d1, d2];
  const oldPos = p.position;
  let newPos = (oldPos + d1 + d2) % 36;
  let money = p.money;
  const goReward = st.gameSettings?.goPassReward ?? GO_PASS_REWARD;
  if (oldPos + d1 + d2 >= 36) money += goReward;
  if (newPos === 30) {
    st.players[idx] = { ...p, position: 10, money, inJail: true, jailTurns: 0 };
    st.phase = "idle";
    st.currentPlayerIndex = (st.currentPlayerIndex + 1) % st.players.length;
    st.doublesCount = 0;
    st.pendingAction = null;
    return st;
  }
  st.players[idx] = { ...p, position: newPos, money };
  st.pendingAction = computePending(newPos, p.id, st.boardState, d1 + d2);
  st.phase = "cellAction";
  return st;
}

export function applyBuy(state, cellIndex) {
  const st = JSON.parse(JSON.stringify(state));
  if (
    st.pendingAction?.type !== "buy" ||
    st.pendingAction.cellIndex !== cellIndex
  )
    return st;
  const idx = st.currentPlayerIndex % st.players.length;
  const p = st.players[idx];
  if (!p || p.money < st.pendingAction.cost) return st;
  st.players[idx] = { ...p, money: p.money - st.pendingAction.cost };
  st.boardState[cellIndex] = {
    ...st.boardState[cellIndex],
    ownerId: p.id,
    mortgaged: false,
    buildingLevel: 0,
  };
  return finishCellAction(st);
}

export function applyPassBuy(state) {
  const st = JSON.parse(JSON.stringify(state));
  if (st.pendingAction?.type === "buy") {
    st.auction = {
      cellIndex: st.pendingAction.cellIndex,
      cost: st.pendingAction.cost,
      currentBid: 0,
      highestBidderId: null,
      passedPlayerIds: [],
    };
    st.pendingAction = null;
    st.phase = "auction";
    return st;
  }
  st.pendingAction = null;
  return finishCellAction(st);
}

function getActivePlayerIds(state) {
  return state.players.filter((p) => !p.bankrupt).map((p) => p.id);
}

export function applyAuctionBid(state, playerId, amount) {
  const st = JSON.parse(JSON.stringify(state));
  if (st.phase !== "auction" || !st.auction) return st;
  const { auction } = st;
  if (auction.passedPlayerIds.includes(playerId)) return st;
  const player = st.players.find((p) => p.id === playerId);
  if (!player || player.bankrupt || player.money < amount) return st;
  if (amount <= auction.currentBid) return st;
  st.auction = {
    ...auction,
    currentBid: amount,
    highestBidderId: playerId,
  };
  return st;
}

export function applyAuctionPass(state, playerId) {
  const st = JSON.parse(JSON.stringify(state));
  if (st.phase !== "auction" || !st.auction) return st;
  const { auction } = st;
  if (auction.passedPlayerIds.includes(playerId)) return st;
  st.auction = {
    ...auction,
    passedPlayerIds: [...auction.passedPlayerIds, playerId],
  };
  const activeIds = getActivePlayerIds(st);
  const passed = st.auction.passedPlayerIds;
  const remaining = activeIds.filter((id) => !passed.includes(id));
  if (remaining.length === 0) {
    const winnerId = st.auction.highestBidderId;
    if (winnerId) {
      const idx = st.players.findIndex((p) => p.id === winnerId);
      const cellIndex = st.auction.cellIndex;
      if (idx >= 0 && st.players[idx].money >= st.auction.currentBid) {
        st.players[idx] = {
          ...st.players[idx],
          money: st.players[idx].money - st.auction.currentBid,
        };
        st.boardState[cellIndex] = {
          ...st.boardState[cellIndex],
          ownerId: winnerId,
          mortgaged: false,
          buildingLevel: 0,
        };
      }
    }
    st.auction = null;
    return finishCellAction(st);
  }
  if (remaining.length === 1) {
    const winnerId = remaining[0];
    const idx = st.players.findIndex((p) => p.id === winnerId);
    const cellIndex = st.auction.cellIndex;
    const price =
      st.auction.currentBid > 0 ? st.auction.currentBid : st.auction.cost;
    if (idx >= 0 && st.players[idx].money >= price) {
      st.players[idx] = {
        ...st.players[idx],
        money: st.players[idx].money - price,
      };
      st.boardState[cellIndex] = {
        ...st.boardState[cellIndex],
        ownerId: winnerId,
        mortgaged: false,
        buildingLevel: 0,
      };
    }
    st.auction = null;
    return finishCellAction(st);
  }
  return st;
}

export function applyPayRent(state) {
  const st = JSON.parse(JSON.stringify(state));
  if (st.pendingAction?.type !== "rent") return st;
  const idx = st.currentPlayerIndex % st.players.length;
  const from = st.players[idx];
  const toIdx = st.players.findIndex(
    (x) => x.id === st.pendingAction.toPlayerId,
  );
  if (!from || toIdx < 0 || from.money < st.pendingAction.amount) return st;
  st.players[idx] = { ...from, money: from.money - st.pendingAction.amount };
  st.players[toIdx] = {
    ...st.players[toIdx],
    money: st.players[toIdx].money + st.pendingAction.amount,
  };
  st.pendingAction = null;
  return finishCellAction(st);
}

export function applyPayTax(state) {
  const st = JSON.parse(JSON.stringify(state));
  if (st.pendingAction?.type !== "tax") return st;
  const idx = st.currentPlayerIndex % st.players.length;
  const p = st.players[idx];
  if (!p || p.money < st.pendingAction.amount) return st;
  st.players[idx] = { ...p, money: p.money - st.pendingAction.amount };
  st.pendingAction = null;
  return finishCellAction(st);
}

export function applyResolveChanceOrChest(state) {
  if (state.pendingAction?.type === "chance") {
    const afterCard = drawAndApplyChance(state);
    return finishCellAction(afterCard);
  }
  if (state.pendingAction?.type === "chest") {
    const afterCard = drawAndApplyChest(state);
    return finishCellAction(afterCard);
  }
  const st = JSON.parse(JSON.stringify(state));
  st.pendingAction = null;
  return finishCellAction(st);
}

function finishCellAction(st) {
  const isDouble = st.lastDice && st.lastDice[0] === st.lastDice[1];
  const newDoubles = isDouble ? st.doublesCount + 1 : 0;
  if (newDoubles >= 3) {
    const idx = st.currentPlayerIndex % st.players.length;
    st.players[idx] = {
      ...st.players[idx],
      position: 10,
      inJail: true,
      jailTurns: 0,
    };
    st.currentPlayerIndex = (st.currentPlayerIndex + 1) % st.players.length;
    st.doublesCount = 0;
    st.pendingAction = null;
    st.phase = "idle";
    return st;
  }
  if (isDouble) {
    st.phase = "idle";
    st.doublesCount = newDoubles;
    st.pendingAction = null;
    return st;
  }
  st.phase = "idle";
  st.currentPlayerIndex = (st.currentPlayerIndex + 1) % st.players.length;
  st.doublesCount = 0;
  st.pendingAction = null;
  return st;
}

export function applyPayJailFine(state) {
  const st = JSON.parse(JSON.stringify(state));
  const idx = st.currentPlayerIndex % st.players.length;
  const p = st.players[idx];
  if (!p || !p.inJail || p.money < 50) return st;
  st.players[idx] = { ...p, money: p.money - 50, inJail: false, jailTurns: 0 };
  st.currentPlayerIndex = (st.currentPlayerIndex + 1) % st.players.length;
  st.phase = "idle";
  return st;
}

export function applyUseJailCard(state) {
  const st = JSON.parse(JSON.stringify(state));
  const idx = st.currentPlayerIndex % st.players.length;
  const p = st.players[idx];
  if (!p || !p.inJail || p.getOutOfJailFreeCards < 1) return st;
  st.players[idx] = {
    ...p,
    getOutOfJailFreeCards: p.getOutOfJailFreeCards - 1,
    inJail: false,
    jailTurns: 0,
  };
  st.currentPlayerIndex = (st.currentPlayerIndex + 1) % st.players.length;
  st.phase = "idle";
  return st;
}

export function applyRollFromJail(state, d1, d2) {
  const st = JSON.parse(JSON.stringify(state));
  const idx = st.currentPlayerIndex % st.players.length;
  const p = st.players[idx];
  if (!p || !p.inJail) return st;
  st.lastDice = [d1, d2];
  if (d1 === d2) {
    st.players[idx] = { ...p, inJail: false, jailTurns: 0 };
    return applyRollAndMove(st, d1, d2);
  }
  st.players[idx] = { ...p, jailTurns: p.jailTurns + 1 };
  st.currentPlayerIndex = (st.currentPlayerIndex + 1) % st.players.length;
  st.phase = "idle";
  return st;
}

export function applyMortgage(state, cellIndex) {
  const st = JSON.parse(JSON.stringify(state));
  const idx = st.currentPlayerIndex % st.players.length;
  const p = st.players[idx];
  if (!p || p.bankrupt) return st;
  if (!canMortgage(cellIndex, p.id, st.boardState)) return st;
  const value = getMortgageValue(cellIndex);
  if (value <= 0) return st;
  st.players[idx] = { ...p, money: p.money + value };
  st.boardState[cellIndex] = { ...st.boardState[cellIndex], mortgaged: true };
  return st;
}

export function applyRedeem(state, cellIndex) {
  const st = JSON.parse(JSON.stringify(state));
  const idx = st.currentPlayerIndex % st.players.length;
  const p = st.players[idx];
  if (!p || p.bankrupt) return st;
  if (!canUnmortgage(cellIndex, p.id, st.boardState)) return st;
  const cost = getRedeemCost(cellIndex);
  if (p.money < cost) return st;
  st.players[idx] = { ...p, money: p.money - cost };
  st.boardState[cellIndex] = { ...st.boardState[cellIndex], mortgaged: false };
  return st;
}

export function applyBuild(state, cellIndex) {
  const st = JSON.parse(JSON.stringify(state));
  const idx = st.currentPlayerIndex % st.players.length;
  const p = st.players[idx];
  if (!p || p.bankrupt) return st;
  const cell = BOARD_CELLS[cellIndex];
  if (!cell || cell.type !== "street" || !cell.colorGroup) return st;
  const cost = HOUSE_COST_BY_GROUP[cell.colorGroup];
  if (cost == null) return st;
  if (!canBuild(cellIndex, p.id, st.boardState)) return st;
  const level = (st.boardState[cellIndex]?.buildingLevel ?? 0) + 1;
  if (level > 4) return st;
  if (p.money < cost) return st;
  st.players[idx] = { ...p, money: p.money - cost };
  st.boardState[cellIndex] = {
    ...st.boardState[cellIndex],
    buildingLevel: level,
  };
  return st;
}
