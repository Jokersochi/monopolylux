export interface ShopItem {
  id: string;
  name: string;
  category: "token" | "dice" | "board" | "card";
  priceCoins: number;
  preview?: string;
}

export const SHOP_CATALOG: ShopItem[] = [
  {
    id: "token_classic",
    name: "Классическая фишка",
    category: "token",
    priceCoins: 0,
  },
  {
    id: "token_gold",
    name: "Золотая фишка",
    category: "token",
    priceCoins: 200,
  },
  {
    id: "token_silver",
    name: "Серебряная фишка",
    category: "token",
    priceCoins: 150,
  },
  {
    id: "token_ruby",
    name: "Рубиновая фишка",
    category: "token",
    priceCoins: 400,
  },
  {
    id: "dice_classic",
    name: "Классические кубики",
    category: "dice",
    priceCoins: 0,
  },
  {
    id: "dice_gold",
    name: "Золотые кубики",
    category: "dice",
    priceCoins: 100,
  },
  {
    id: "dice_wood",
    name: "Деревянные кубики",
    category: "dice",
    priceCoins: 180,
  },
  { id: "board_lux", name: "Тема «Люкс»", category: "board", priceCoins: 0 },
  {
    id: "board_vintage",
    name: "Тема «Винтаж»",
    category: "board",
    priceCoins: 300,
  },
  {
    id: "card_classic",
    name: "Карты «Классика»",
    category: "card",
    priceCoins: 0,
  },
  { id: "card_art", name: "Карты «Арт»", category: "card", priceCoins: 250 },
];

export const CATEGORY_LABELS: Record<ShopItem["category"], string> = {
  token: "Фишки",
  dice: "Кубики",
  board: "Поля",
  card: "Карты Шанс/Казна",
};
