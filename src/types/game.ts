/** Типы клеток игрового поля */
export type CellType =
  | "street"
  | "station"
  | "utility"
  | "chance"
  | "chest"
  | "income_tax"
  | "super_tax"
  | "jail"
  | "go_to_jail"
  | "go";

/** Цветовая группа для улиц (для ренты и монополии) */
export type ColorGroup =
  | "brown"
  | "lightBlue"
  | "pink"
  | "orange"
  | "red"
  | "yellow"
  | "green"
  | "blue"
  | "railroad"
  | "utility";

/** Данные одной клетки поля */
export interface BoardCell {
  id: number;
  name: string;
  type: CellType;
  colorGroup?: ColorGroup;
  cost?: number;
  baseRent?: number;
}

/** Игрок */
export interface Player {
  id: string;
  name: string;
  position: number;
  money: number;
  getOutOfJailFreeCards: number;
  inJail: boolean;
  jailTurns: number;
  bankrupt: boolean;
  /** Им управляет ИИ (в одиночной игре) */
  isBot?: boolean;
}

/** Уровень застройки участка (0 = пусто, 1–3 = дома, 4 = отель) */
export type BuildingLevel = 0 | 1 | 2 | 3 | 4;

/** Состояние клетки с недвижимостью (владелец, залог, постройки) */
export interface CellState {
  ownerId: string | null;
  mortgaged: boolean;
  buildingLevel: BuildingLevel;
}

/** Полное состояние доски: индекс клетки -> состояние */
export type BoardState = Record<number, CellState>;

/** Состояния конечного автомата игры */
export type GamePhase =
  | "idle"
  | "rolling"
  | "moving"
  | "cellAction"
  | "auction"
  | "buyOrAuction"
  | "payRent"
  | "drawChance"
  | "drawChest"
  | "tax"
  | "jailVisit"
  | "inJail"
  | "tradeOffer"
  | "building"
  | "mortgage"
  | "nextTurn"
  | "bankruptcy"
  | "gameOver";

/** Ожидающее действие после остановки на клетке */
export type PendingAction =
  | { type: "buy"; cellIndex: number; cost: number }
  | { type: "rent"; amount: number; toPlayerId: string }
  | { type: "tax"; amount: number }
  | { type: "chance"; cardId: string }
  | { type: "chest"; cardId: string }
  | { type: "goToJail" }
  | null;

/** Состояние аукциона (фаза auction) */
export interface AuctionState {
  cellIndex: number;
  cost: number;
  currentBid: number;
  highestBidderId: string | null;
  passedPlayerIds: string[];
  /** Только для локальной игры: чей сейчас ход в аукционе */
  currentBidderIndex?: number;
}

/** Состояние игры (для FSM и store) */
export interface GameState {
  phase: GamePhase;
  players: Player[];
  currentPlayerIndex: number;
  boardState: BoardState;
  lastDice: [number, number] | null;
  doublesCount: number;
  /** Текущее ожидающее действие (покупка, рента, налог и т.д.) */
  pendingAction: PendingAction;
  /** Состояние аукциона (когда phase === "auction") */
  auction?: AuctionState | null;
  /** Режим игры: классический или быстрый */
  gameMode?: "classic" | "fast";
  /** Количество игроков 2–6 (локальная настройка) */
  playerCount?: number;
  /** Ожидающее предложение обмена (от кого, кому, что предлагает, что просит) */
  pendingTrade?: {
    fromPlayerId: string;
    toPlayerId: string;
    offerProperties: number[];
    offerMoney: number;
    requestProperties: number[];
    requestMoney: number;
  } | null;
  /** Домовые правила (с сервера или локально) */
  gameSettings?: {
    goPassReward: number;
    speedMode?: "classic" | "fast" | "tournament";
    turnTimeLimitSeconds?: number;
  };
}
