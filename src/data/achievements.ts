export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  /** Требуемое значение для разблокировки (например число побед) */
  requirement: { type: string; value: number };
  rewardCoins: number;
}

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: "first_win",
    title: "Первая победа",
    description: "Выиграть одну партию",
    icon: "🏆",
    requirement: { type: "wins", value: 1 },
    rewardCoins: 100,
  },
  {
    id: "ten_wins",
    title: "Десять побед",
    description: "Выиграть 10 партий",
    icon: "🌟",
    requirement: { type: "wins", value: 10 },
    rewardCoins: 500,
  },
  {
    id: "monopoly",
    title: "Монополия",
    description: "Собрать все участки одной цветовой группы",
    icon: "🏠",
    requirement: { type: "monopoly_group", value: 1 },
    rewardCoins: 200,
  },
  {
    id: "jail_card",
    title: "Карта освобождения",
    description: "Выйти из тюрьмы по карте «Освобождение из тюрьмы»",
    icon: "🃏",
    requirement: { type: "jail_card_used", value: 1 },
    rewardCoins: 50,
  },
  {
    id: "auction_win",
    title: "Победный аукцион",
    description: "Выиграть участок на аукционе",
    icon: "🔨",
    requirement: { type: "auction_wins", value: 1 },
    rewardCoins: 75,
  },
  {
    id: "games_played",
    title: "Бывалый",
    description: "Сыграть 25 партий",
    icon: "🎲",
    requirement: { type: "gamesPlayed", value: 25 },
    rewardCoins: 150,
  },
  {
    id: "top3",
    title: "Топ-3",
    description: "Финишировать в тройке 5 раз",
    icon: "🥉",
    requirement: { type: "top3Finishes", value: 5 },
    rewardCoins: 250,
  },
  {
    id: "no_builds_win",
    title: "Без построек",
    description: "Выиграть партию без домов и отелей",
    icon: "🚫",
    requirement: { type: "no_builds_wins", value: 1 },
    rewardCoins: 500,
  },
];
