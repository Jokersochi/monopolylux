export type ChanceCardEffect =
  | { type: "money"; amount: number }
  | { type: "moneyFromEach"; amount: number }
  | { type: "moveTo"; cellIndex: number }
  | { type: "moveSteps"; steps: number }
  | { type: "goToJail" }
  | { type: "getOutOfJailFree" }
  | { type: "repairs"; perHouse: number; perHotel: number };

export interface ChanceCard {
  id: string;
  text: string;
  effect: ChanceCardEffect;
}

export const CHANCE_CARDS: ChanceCard[] = [
  { id: "c1", text: "Перейдите на «Старт». Получите 200 ₽.", effect: { type: "moveTo", cellIndex: 0 } },
  { id: "c2", text: "Перейдите на «Старая дорога». Если вы проходите «Старт», получите 200 ₽.", effect: { type: "moveTo", cellIndex: 1 } },
  { id: "c3", text: "Банк выплачивает вам дивиденды 50 ₽.", effect: { type: "money", amount: 50 } },
  { id: "c4", text: "Освобождение из тюрьмы бесплатно. Карту можно оставить или продать.", effect: { type: "getOutOfJailFree" } },
  { id: "c5", text: "Отступите на 3 клетки назад.", effect: { type: "moveSteps", steps: -3 } },
  { id: "c6", text: "Идите в тюрьму. Не проходите «Старт». Не получайте 200 ₽.", effect: { type: "goToJail" } },
  { id: "c7", text: "Ремонт улиц: 40 ₽ за каждый дом, 115 ₽ за каждый отель.", effect: { type: "repairs", perHouse: 40, perHotel: 115 } },
  { id: "c8", text: "Оплатите бедственным 15 ₽.", effect: { type: "money", amount: -15 } },
  { id: "c9", text: "Поездка на вокзал Кингс-Кросс. Если вы проходите «Старт», получите 200 ₽.", effect: { type: "moveTo", cellIndex: 35 } },
  { id: "c10", text: "День рождения: получите 10 ₽ от каждого игрока.", effect: { type: "moneyFromEach", amount: 10 } },
];
