import { BOARD_CELLS } from "@/constants/board";
import {
    GO_PASS_REWARD,
    GO_PASS_REWARD_FAST,
    HOUSE_COST_BY_GROUP,
    JAIL_FINE,
    STARTING_MONEY,
    STARTING_MONEY_FAST,
} from "@/constants/rules";
import { CHANCE_CARDS } from "@/data/chanceCards";
import { COMMUNITY_CHEST_CARDS } from "@/data/communityChestCards";
import { getFinishCellActionUpdate } from "@/game/finishTurn";
import {
    forfeitAssetsToBank,
    transferAssetsToCreditor,
} from "@/logic/bankruptcy";
import { computePendingAction } from "@/logic/cellAction";
import { canBuild } from "@/logic/monopoly";
import {
    canMortgage,
    canUnmortgage,
    getMortgageValue,
    getRedeemCost,
} from "@/logic/mortgage";
import type { GameState, Player } from "@/types/game";
import { create } from "zustand";

const SAVED_GAME_KEY = "monopolylux_saved_game";

const createInitialPlayers = (
  gameMode: "classic" | "fast" = "classic",
  playerCount: number = 2,
  botCount: number = 0,
): Player[] => {
  const money = gameMode === "fast" ? STARTING_MONEY_FAST : STARTING_MONEY;
  const total = Math.min(6, Math.max(2, playerCount));
  const bots = Math.min(Math.max(0, botCount), total - 1);
  return Array.from({ length: total }, (_, i) => ({
    id: String(i + 1),
    name:
      i >= total - bots ? `Бот ${i - (total - bots) + 1}` : `Игрок ${i + 1}`,
    position: 0,
    money,
    getOutOfJailFreeCards: 0,
    inJail: false,
    jailTurns: 0,
    bankrupt: false,
    isBot: i >= total - bots,
  }));
};

const createInitialBoardState = (): GameState["boardState"] => {
  const state: GameState["boardState"] = {};
  for (let i = 0; i < 36; i++) {
    state[i] = { ownerId: null, mortgaged: false, buildingLevel: 0 };
  }
  return state;
};

interface GameStore extends GameState {
  playerCount?: number;
  botCount?: number;
  rollDice: () => [number, number];
  moveCurrentPlayer: (steps: number) => void;
  setCurrentPlayerIndex: (index: number) => void;
  nextTurn: () => void;
  finishCellAction: () => void;
  buyProperty: (cellIndex: number) => boolean;
  passBuy: () => void;
  payRent: () => void;
  payTax: () => void;
  resolveChanceOrChest: () => void;
  mortgageProperty: (cellIndex: number) => void;
  redeemMortgage: (cellIndex: number) => void;
  buildHouse: (cellIndex: number) => boolean;
  rollFromJail: () => void;
  payJailFine: () => void;
  useJailCard: () => void;
  reset: () => void;
  auctionBid: (amount: number) => void;
  auctionPass: () => void;
  setGameMode: (mode: "classic" | "fast") => void;
  /** Настройки перед стартом: режим, число игроков (2–6), из них ботов (0 до playerCount-1) */
  setGameConfig: (config: {
    mode: "classic" | "fast";
    playerCount: number;
    botCount?: number;
  }) => void;
  /** Сохранить партию в localStorage (только одиночная игра) */
  saveGame: () => void;
  /** Загрузить партию из localStorage; возвращает true если загружено */
  loadGame: () => boolean;
  /** Синхронизация состояния с сервера (мультиплеер) */
  setStateFromServer: (state: Partial<GameState>) => void;
}

export const useGameStore = create<GameStore>((set, get) => ({
  phase: "idle",
  players: createInitialPlayers("classic"),
  currentPlayerIndex: 0,
  boardState: createInitialBoardState(),
  lastDice: null,
  doublesCount: 0,
  pendingAction: null,
  gameMode: "classic",
  playerCount: 2,
  botCount: 0,
  auction: null,
  pendingTrade: null,

  rollDice: () => {
    const d1 = Math.floor(Math.random() * 6) + 1;
    const d2 = Math.floor(Math.random() * 6) + 1;
    set({ lastDice: [d1, d2], phase: "rolling" });
    return [d1, d2];
  },

  moveCurrentPlayer: (steps: number) => {
    const { players, currentPlayerIndex, boardState, lastDice } = get();
    const nextPlayers = [...players];
    const idx = currentPlayerIndex % nextPlayers.length;
    const p = nextPlayers[idx];
    if (!p || p.bankrupt || p.inJail) return;
    const oldPos = p.position;
    let newPos = (oldPos + steps) % 36;
    if (newPos < 0) newPos += 36;
    let money = p.money;

    // Проход через Старт (домовые правила или режим)
    const st = get();
    const goReward =
      st.gameSettings?.goPassReward ??
      (st.gameMode === "fast" ? GO_PASS_REWARD_FAST : GO_PASS_REWARD);
    if (oldPos + steps >= 36) money += goReward;

    // Клетка "В тюрьму"
    if (newPos === 30) {
      nextPlayers[idx] = {
        ...p,
        position: 10,
        money,
        inJail: true,
        jailTurns: 0,
      };
      set({
        players: nextPlayers,
        phase: "idle",
        currentPlayerIndex: (currentPlayerIndex + 1) % players.length,
        doublesCount: 0,
        pendingAction: null,
      });
      return;
    }

    nextPlayers[idx] = { ...p, position: newPos, money };
    const diceSum = lastDice ? lastDice[0] + lastDice[1] : 0;
    const pendingAction = computePendingAction(
      newPos,
      p.id,
      boardState,
      diceSum,
    );

    set({
      players: nextPlayers,
      phase: "cellAction",
      pendingAction,
    });
  },

  finishCellAction: () => {
    const update = getFinishCellActionUpdate({
      lastDice: get().lastDice,
      doublesCount: get().doublesCount,
      players: get().players,
      currentPlayerIndex: get().currentPlayerIndex,
    });
    if (Object.keys(update).length > 0) set(update);
  },

  buyProperty: (cellIndex: number) => {
    const { players, currentPlayerIndex, boardState, pendingAction } = get();
    if (pendingAction?.type !== "buy" || pendingAction.cellIndex !== cellIndex)
      return false;
    const p = players[currentPlayerIndex % players.length];
    if (!p || p.bankrupt || p.money < pendingAction.cost) return false;
    const nextBoard = { ...boardState };
    nextBoard[cellIndex] = {
      ...nextBoard[cellIndex],
      ownerId: p.id,
      mortgaged: false,
      buildingLevel: 0,
    };
    const nextPlayers = [...players];
    nextPlayers[currentPlayerIndex % nextPlayers.length] = {
      ...p,
      money: p.money - pendingAction.cost,
    };
    set({
      players: nextPlayers,
      boardState: nextBoard,
      pendingAction: null,
    });
    get().finishCellAction();
    return true;
  },

  passBuy: () => {
    const { pendingAction } = get();
    if (pendingAction?.type === "buy") {
      set({
        pendingAction: null,
        phase: "auction",
        auction: {
          cellIndex: pendingAction.cellIndex,
          cost: pendingAction.cost,
          currentBid: 0,
          highestBidderId: null,
          passedPlayerIds: [],
          currentBidderIndex: get().currentPlayerIndex,
        },
      });
      return;
    }
    set({ pendingAction: null });
    get().finishCellAction();
  },

  auctionBid: (amount: number) => {
    const { auction, players } = get();
    if (!auction || get().phase !== "auction") return;
    const bidderIdx = auction.currentBidderIndex ?? get().currentPlayerIndex;
    const currentPlayerId = players[bidderIdx % players.length]?.id;
    if (!currentPlayerId || auction.passedPlayerIds.includes(currentPlayerId))
      return;
    const player = players.find((p) => p.id === currentPlayerId);
    if (
      !player ||
      player.bankrupt ||
      player.money < amount ||
      amount <= auction.currentBid
    )
      return;
    let nextBidderIndex = (bidderIdx + 1) % players.length;
    while (
      auction.passedPlayerIds.includes(
        players[nextBidderIndex % players.length]?.id,
      ) &&
      nextBidderIndex !== bidderIdx
    ) {
      nextBidderIndex = (nextBidderIndex + 1) % players.length;
    }
    set({
      auction: {
        ...auction,
        currentBid: amount,
        highestBidderId: currentPlayerId,
        currentBidderIndex: nextBidderIndex,
      },
    });
  },

  auctionPass: () => {
    const { auction, players } = get();
    if (!auction || get().phase !== "auction") return;
    const bidderIdx = auction.currentBidderIndex ?? get().currentPlayerIndex;
    const currentPlayerId = players[bidderIdx % players.length]?.id;
    if (!currentPlayerId || auction.passedPlayerIds.includes(currentPlayerId))
      return;
    const passed = [...auction.passedPlayerIds, currentPlayerId];
    const activeIds = players.filter((p) => !p.bankrupt).map((p) => p.id);
    const remaining = activeIds.filter((id) => !passed.includes(id));
    if (remaining.length === 0) {
      const winnerId = auction.highestBidderId;
      if (winnerId) {
        const nextPlayers = [...players];
        const idx = nextPlayers.findIndex((p) => p.id === winnerId);
        const cellIndex = auction.cellIndex;
        if (idx >= 0 && nextPlayers[idx].money >= auction.currentBid) {
          nextPlayers[idx] = {
            ...nextPlayers[idx],
            money: nextPlayers[idx].money - auction.currentBid,
          };
          set((s) => ({
            boardState: {
              ...s.boardState,
              [cellIndex]: {
                ...s.boardState[cellIndex],
                ownerId: winnerId,
                mortgaged: false,
                buildingLevel: 0,
              },
            },
            players: nextPlayers,
            auction: null,
          }));
          get().finishCellAction();
        }
      } else {
        set({ auction: null });
        get().finishCellAction();
      }
      return;
    }
    if (remaining.length === 1) {
      const winnerId = remaining[0];
      const idx = players.findIndex((p) => p.id === winnerId);
      const price = auction.currentBid > 0 ? auction.currentBid : auction.cost;
      if (idx >= 0 && players[idx].money >= price) {
        const nextPlayers = [...players];
        nextPlayers[idx] = {
          ...nextPlayers[idx],
          money: nextPlayers[idx].money - price,
        };
        set((s) => ({
          boardState: {
            ...s.boardState,
            [auction.cellIndex]: {
              ...s.boardState[auction.cellIndex],
              ownerId: winnerId,
              mortgaged: false,
              buildingLevel: 0,
            },
          },
          players: nextPlayers,
          auction: null,
        }));
        get().finishCellAction();
      } else {
        set({ auction: null });
        get().finishCellAction();
      }
      return;
    }
    let nextBidderIndex = (bidderIdx + 1) % players.length;
    while (
      passed.includes(players[nextBidderIndex % players.length]?.id) &&
      nextBidderIndex !== bidderIdx
    ) {
      nextBidderIndex = (nextBidderIndex + 1) % players.length;
    }
    set({
      auction: {
        ...auction,
        passedPlayerIds: passed,
        currentBidderIndex: nextBidderIndex,
      },
    });
  },

  payRent: () => {
    const { players, currentPlayerIndex, pendingAction, boardState } = get();
    if (pendingAction?.type !== "rent") return;
    const idx = currentPlayerIndex % players.length;
    const from = players[idx];
    const toIdx = players.findIndex((x) => x.id === pendingAction.toPlayerId);
    if (!from || toIdx < 0) return;

    // Недостаточно денег — упрощённое банкротство с передачей активов кредитору
    if (from.money < pendingAction.amount) {
      const nextPlayers = [...players];
      const creditorId = players[toIdx].id;
      const nextBoard = transferAssetsToCreditor(
        boardState,
        from.id,
        creditorId,
      );

      // Передача карт «Из тюрьмы»
      nextPlayers[toIdx] = {
        ...players[toIdx],
        getOutOfJailFreeCards:
          players[toIdx].getOutOfJailFreeCards + from.getOutOfJailFreeCards,
      };

      // Помечаем игрока банкротом
      nextPlayers[idx] = {
        ...from,
        money: 0,
        bankrupt: true,
        inJail: false,
      };

      set({
        players: nextPlayers,
        boardState: nextBoard,
        pendingAction: null,
      });
      get().finishCellAction();
      return;
    }

    // Обычная выплата ренты
    const next = [...players];
    next[idx] = {
      ...from,
      money: from.money - pendingAction.amount,
    };
    const to = next[toIdx];
    if (to && !to.bankrupt)
      next[toIdx] = { ...to, money: to.money + pendingAction.amount };
    set({ players: next, pendingAction: null });
    get().finishCellAction();
  },

  payTax: () => {
    const { players, currentPlayerIndex, pendingAction, boardState } = get();
    if (pendingAction?.type !== "tax") return;
    const idx = currentPlayerIndex % players.length;
    const p = players[idx];
    if (!p) return;

    // Недостаточно денег — банкротство перед банком: участки уходят банку
    if (p.money < pendingAction.amount) {
      const nextPlayers = [...players];
      const nextBoard = forfeitAssetsToBank(boardState, p.id);

      nextPlayers[idx] = {
        ...p,
        money: 0,
        bankrupt: true,
        inJail: false,
      };

      set({
        players: nextPlayers,
        boardState: nextBoard,
        pendingAction: null,
      });
      get().finishCellAction();
      return;
    }

    // Обычная оплата налога
    const next = [...players];
    next[idx] = {
      ...p,
      money: p.money - pendingAction.amount,
    };
    set({ players: next, pendingAction: null });
    get().finishCellAction();
  },

  resolveChanceOrChest: () => {
    const { players, currentPlayerIndex, pendingAction, boardState } = get();
    if (!pendingAction) return;

    // В офлайн-режиме эффект карты применяем на клиенте.
    if (pendingAction.type === "chance" || pendingAction.type === "chest") {
      const isChance = pendingAction.type === "chance";
      const cards = isChance ? CHANCE_CARDS : COMMUNITY_CHEST_CARDS;
      const card = cards.find((c) => c.id === pendingAction.cardId);
      const nextPlayers = [...players];
      const idx = currentPlayerIndex % nextPlayers.length;
      const player = nextPlayers[idx];
      if (!player || player.bankrupt) {
        set({ pendingAction: null });
        get().finishCellAction();
        return;
      }

      if (!card) {
        set({ pendingAction: null });
        get().finishCellAction();
        return;
      }

      // Применяем денежные эффекты
      if (card.effect.type === "money") {
        nextPlayers[idx] = {
          ...player,
          money: player.money + card.effect.amount,
        };
        set({ players: nextPlayers, pendingAction: null });
        get().finishCellAction();
        return;
      }

      if (card.effect.type === "moneyFromEach") {
        const amount = card.effect.amount;
        let received = 0;
        const updated = nextPlayers.map((p, i) => {
          if (i === idx || p.bankrupt) return p;
          if (p.money >= amount) {
            received += amount;
            return { ...p, money: p.money - amount };
          }
          return p;
        });
        updated[idx] = { ...player, money: player.money + received };
        set({ players: updated, pendingAction: null });
        get().finishCellAction();
        return;
      }

      if (card.effect.type === "getOutOfJailFree") {
        nextPlayers[idx] = {
          ...player,
          getOutOfJailFreeCards: player.getOutOfJailFreeCards + 1,
        };
        set({ players: nextPlayers, pendingAction: null });
        get().finishCellAction();
        return;
      }

      if (card.effect.type === "goToJail") {
        nextPlayers[idx] = {
          ...player,
          position: 10,
          inJail: true,
          jailTurns: 0,
        };
        set({
          players: nextPlayers,
          pendingAction: null,
        });
        get().finishCellAction();
        return;
      }

      if (card.effect.type === "moveSteps") {
        set({ pendingAction: null });
        get().moveCurrentPlayer(card.effect.steps);
        return;
      }

      if (card.effect.type === "moveTo") {
        const fromPos = player.position;
        const target = card.effect.cellIndex;
        const steps = (target - fromPos + 36) % 36;
        set({ pendingAction: null });
        get().moveCurrentPlayer(steps);
        return;
      }

      if (card.effect.type === "repairs") {
        let houses = 0;
        let hotels = 0;
        for (const [, state] of Object.entries(boardState)) {
          const ownerId = state.ownerId;
          if (ownerId !== player.id || state.mortgaged) continue;
          if (state.buildingLevel > 0 && state.buildingLevel < 4) {
            houses += state.buildingLevel;
          } else if (state.buildingLevel === 4) {
            hotels += 1;
          }
        }
        const amount =
          houses * card.effect.perHouse + hotels * card.effect.perHotel;
        nextPlayers[idx] = {
          ...player,
          money: player.money - amount,
        };
        set({ players: nextPlayers, pendingAction: null });
        get().finishCellAction();
        return;
      }
    }

    set({ pendingAction: null });
    get().finishCellAction();
  },

  mortgageProperty: (cellIndex: number) => {
    const { players, currentPlayerIndex, boardState } = get();
    const idx = currentPlayerIndex % players.length;
    const player = players[idx];
    if (!player || player.bankrupt) return;

    if (!canMortgage(cellIndex, player.id, boardState)) return;

    const value = getMortgageValue(cellIndex);
    if (value <= 0) return;

    const nextPlayers = [...players];
    const nextBoard = { ...boardState };

    nextPlayers[idx] = {
      ...player,
      money: player.money + value,
    };

    nextBoard[cellIndex] = {
      ...nextBoard[cellIndex],
      mortgaged: true,
    };

    set({
      players: nextPlayers,
      boardState: nextBoard,
    });
  },

  redeemMortgage: (cellIndex: number) => {
    const { players, currentPlayerIndex, boardState } = get();
    const idx = currentPlayerIndex % players.length;
    const player = players[idx];
    if (!player || player.bankrupt) return;

    if (!canUnmortgage(cellIndex, player.id, boardState)) return;

    const cost = getRedeemCost(cellIndex);
    if (player.money < cost) return;

    const nextPlayers = [...players];
    const nextBoard = { ...boardState };

    nextPlayers[idx] = {
      ...player,
      money: player.money - cost,
    };

    nextBoard[cellIndex] = {
      ...nextBoard[cellIndex],
      mortgaged: false,
    };

    set({
      players: nextPlayers,
      boardState: nextBoard,
    });
  },

  buildHouse: (cellIndex: number) => {
    const { players, currentPlayerIndex, boardState } = get();
    const idx = currentPlayerIndex % players.length;
    const player = players[idx];
    if (!player || player.bankrupt) return false;

    const cell = BOARD_CELLS[cellIndex];
    if (!cell || cell.type !== "street" || !cell.colorGroup) return false;
    const cost = HOUSE_COST_BY_GROUP[cell.colorGroup];
    if (cost == null) return false;

    if (!canBuild(cellIndex, player.id, boardState)) return false;

    const state = boardState[cellIndex];
    const nextLevel = (state?.buildingLevel ?? 0) + 1;
    if (nextLevel > 4) return false;
    if (player.money < cost) return false;

    const nextBoard = { ...boardState };
    nextBoard[cellIndex] = {
      ...nextBoard[cellIndex],
      buildingLevel: nextLevel as 0 | 1 | 2 | 3 | 4,
    };
    const nextPlayers = [...players];
    nextPlayers[idx] = { ...player, money: player.money - cost };

    set({ players: nextPlayers, boardState: nextBoard });
    return true;
  },

  rollFromJail: () => {
    const { players, currentPlayerIndex, rollDice, moveCurrentPlayer } = get();
    const [d1, d2] = rollDice();
    const idx = currentPlayerIndex % players.length;
    const p = players[idx];
    if (!p || !p.inJail) return;
    const next = [...players];
    if (d1 === d2) {
      next[idx] = { ...p, inJail: false, jailTurns: 0 };
      set({ players: next, phase: "moving" });
      moveCurrentPlayer(d1 + d2);
    } else {
      const newTurns = p.jailTurns + 1;
      next[idx] = { ...p, jailTurns: newTurns };
      set({
        players: next,
        phase: "idle",
        currentPlayerIndex: (currentPlayerIndex + 1) % players.length,
      });
    }
  },

  payJailFine: () => {
    const { players, currentPlayerIndex } = get();
    const idx = currentPlayerIndex % players.length;
    const p = players[idx];
    if (!p || !p.inJail || p.money < JAIL_FINE) return;
    const next = [...players];
    next[idx] = {
      ...p,
      money: p.money - JAIL_FINE,
      inJail: false,
      jailTurns: 0,
    };
    set({
      players: next,
      phase: "idle",
      currentPlayerIndex: (currentPlayerIndex + 1) % players.length,
    });
  },

  useJailCard: () => {
    const { players, currentPlayerIndex } = get();
    const idx = currentPlayerIndex % players.length;
    const p = players[idx];
    if (!p || !p.inJail || p.getOutOfJailFreeCards < 1) return;
    const next = [...players];
    next[idx] = {
      ...p,
      getOutOfJailFreeCards: p.getOutOfJailFreeCards - 1,
      inJail: false,
      jailTurns: 0,
    };
    set({
      players: next,
      phase: "idle",
      currentPlayerIndex: (currentPlayerIndex + 1) % players.length,
    });
  },

  nextTurn: () => {
    const { players, currentPlayerIndex } = get();
    set({
      phase: "idle",
      currentPlayerIndex: (currentPlayerIndex + 1) % players.length,
      doublesCount: 0,
    });
  },

  setCurrentPlayerIndex: (index: number) => {
    set({ currentPlayerIndex: index });
  },

  reset: () => {
    const gameMode = get().gameMode ?? "classic";
    const playerCount = get().playerCount ?? 2;
    const botCount = get().botCount ?? 0;
    set({
      phase: "idle",
      players: createInitialPlayers(gameMode, playerCount, botCount),
      currentPlayerIndex: 0,
      boardState: createInitialBoardState(),
      lastDice: null,
      doublesCount: 0,
      pendingAction: null,
      auction: null,
    });
  },

  setGameMode: (mode: "classic" | "fast") => {
    const playerCount = get().playerCount ?? 2;
    const botCount = get().botCount ?? 0;
    set({
      gameMode: mode,
      players: createInitialPlayers(mode, playerCount, botCount),
    });
  },

  setGameConfig: (config: {
    mode: "classic" | "fast";
    playerCount: number;
    botCount?: number;
  }) => {
    const count = Math.min(6, Math.max(2, config.playerCount));
    const bots = Math.min(Math.max(0, config.botCount ?? 0), count - 1);
    set({
      gameMode: config.mode,
      playerCount: count,
      botCount: bots,
      players: createInitialPlayers(config.mode, count, bots),
    });
  },

  saveGame: () => {
    const s = get();
    try {
      const payload = {
        phase: s.phase,
        players: s.players,
        currentPlayerIndex: s.currentPlayerIndex,
        boardState: s.boardState,
        lastDice: s.lastDice,
        doublesCount: s.doublesCount,
        pendingAction: s.pendingAction,
        gameMode: s.gameMode,
        playerCount: s.playerCount,
        botCount: s.botCount,
        auction: s.auction,
        pendingTrade: (s as GameState & { pendingTrade?: unknown })
          .pendingTrade,
      };
      sessionStorage.setItem(SAVED_GAME_KEY, JSON.stringify(payload));
    } catch {
      // ignore
    }
  },

  loadGame: () => {
    try {
      const raw = sessionStorage.getItem(SAVED_GAME_KEY);
      if (!raw) return false;
      const data = JSON.parse(raw) as Partial<GameState>;
      set((prev) => ({
        ...prev,
        ...data,
        players: data.players ?? prev.players,
        boardState: data.boardState ?? prev.boardState,
      }));
      return true;
    } catch {
      return false;
    }
  },

  setStateFromServer: (state) => {
    set((prev) => ({
      ...prev,
      ...state,
      players: state.players ?? prev.players,
      boardState: state.boardState ?? prev.boardState,
      auction: state.auction !== undefined ? state.auction : prev.auction,
      pendingTrade:
        state.pendingTrade !== undefined
          ? state.pendingTrade
          : prev.pendingTrade,
    }));
  },
}));
