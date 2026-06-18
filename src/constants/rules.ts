/** Режим игры: классический или быстрый (Фаза 2) */
export type GameMode = "classic" | "fast";

/** Стартовые деньги каждого игрока */
export const STARTING_MONEY = 1500;

/** Быстрый режим: двойная стартовая сумма */
export const STARTING_MONEY_FAST = 3000;

/** Проход через «Старт»: сумма при пересечении */
export const GO_PASS_REWARD = 200;

/** Быстрый режим: бонус за прохождение Старта */
export const GO_PASS_REWARD_FAST = 400;

/** Подоходный налог (фиксированная сумма) */
export const INCOME_TAX_AMOUNT = 200;

/** Суперналог */
export const SUPER_TAX_AMOUNT = 100;

/** Штраф за выход из тюрьмы (если не дубль и не карта) */
export const JAIL_FINE = 50;

/** Множитель ренты для коммунальных предприятий (без домов): ×4 или ×10 от броска кубиков */
export const UTILITY_RENT_MULTIPLIER_NO_OWNED = 4;
export const UTILITY_RENT_MULTIPLIER_BOTH_OWNED = 10;

/** Рента станции: базовая × количество станций у владельца */
export const STATION_RENT_BASE = 25;

/** Процент от стоимости при залоге (получить при залоге) */
export const MORTGAGE_GET_PERCENT = 0.5;

/** Надбавка при выкупе из залога (10%) */
export const MORTGAGE_REDEEM_PERCENT = 0.1;

/** Количество дублей подряд — немедленно в тюрьму */
export const DOUBLES_JAIL_COUNT = 3;

/** Максимум домов на одной улице (до отеля) */
export const MAX_HOUSES_BEFORE_HOTEL = 4;

/** Количество домов в банке (ограничение) */
export const BANK_HOUSES_LIMIT = 32;
export const BANK_HOTELS_LIMIT = 12;

/** Стоимость одного дома по цветовой группе улиц (отель = цена дома, ставится вместо 4 домов) */
export const HOUSE_COST_BY_GROUP: Record<string, number> = {
  brown: 50,
  lightBlue: 50,
  pink: 100,
  orange: 100,
  red: 150,
  yellow: 150,
  green: 200,
  blue: 200,
};
