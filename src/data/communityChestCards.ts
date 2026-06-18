export type ChestCardEffect =
  | { type: "money"; amount: number }
  | { type: "moneyFromEach"; amount: number }
  | { type: "moveTo"; cellIndex: number }
  | { type: "goToJail" }
  | { type: "getOutOfJailFree" };

export interface CommunityChestCard {
  id: string;
  text: string;
  effect: ChestCardEffect;
}

export const COMMUNITY_CHEST_CARDS: CommunityChestCard[] = [
  { id: "cc1", text: "Перейдите на «Старт». Получите 200 ₽.", effect: { type: "moveTo", cellIndex: 0 } },
  { id: "cc2", text: "Банковская ошибка в вашу пользу. Получите 200 ₽.", effect: { type: "money", amount: 200 } },
  { id: "cc3", text: "Оплатите счёт доктору 50 ₽.", effect: { type: "money", amount: -50 } },
  { id: "cc4", text: "Освобождение из тюрьмы бесплатно. Карту можно оставить или продать.", effect: { type: "getOutOfJailFree" } },
  { id: "cc5", text: "Идите в тюрьму. Не проходите «Старт». Не получайте 200 ₽.", effect: { type: "goToJail" } },
  { id: "cc6", text: "Праздник: получите 50 ₽ от каждого игрока.", effect: { type: "moneyFromEach", amount: 50 } },
  { id: "cc7", text: "Налог на богатство: заплатите 100 ₽.", effect: { type: "money", amount: -100 } },
  { id: "cc8", text: "Возврат подоходного налога. Получите 20 ₽.", effect: { type: "money", amount: 20 } },
];
