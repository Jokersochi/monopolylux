const PROFILE_KEY = "monopolylux_profile";
const COINS_KEY = "monopolylux_coins";
const INVENTORY_KEY = "monopolylux_inventory";
const UNLOCKED_ACHIEVEMENTS_KEY = "monopolylux_achievements_unlocked";
const TUTORIAL_PASSED_KEY = "monopolylux_tutorial_passed";
const DEFAULT_COINS = 500;

export function getTutorialPassed(): boolean {
  return localStorage.getItem(TUTORIAL_PASSED_KEY) === "1";
}

export function setTutorialPassed() {
  localStorage.setItem(TUTORIAL_PASSED_KEY, "1");
}

export interface ProfileStats {
  nickname: string;
  gamesPlayed: number;
  wins: number;
  top3Finishes: number;
  rating: number;
  /** Для достижений (не сохраняем в профиле, считаем по событиям) */
  monopolyGroups?: number;
  jailCardUsed?: number;
  auctionWins?: number;
  noBuildsWins?: number;
}

function getJson<T>(key: string, fallback: T): T {
  try {
    const s = localStorage.getItem(key);
    if (s == null) return fallback;
    return JSON.parse(s) as T;
  } catch {
    return fallback;
  }
}

function setJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore
  }
}

export function getProfile(): ProfileStats {
  return getJson<ProfileStats>(PROFILE_KEY, {
    nickname: "Игрок",
    gamesPlayed: 0,
    wins: 0,
    top3Finishes: 0,
    rating: 1000,
  });
}

export function setProfile(partial: Partial<ProfileStats>) {
  const prev = getProfile();
  setJson(PROFILE_KEY, { ...prev, ...partial });
}

export function getCoins(): number {
  const v = localStorage.getItem(COINS_KEY);
  if (v == null) return DEFAULT_COINS;
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? n : DEFAULT_COINS;
}

export function setCoins(amount: number) {
  localStorage.setItem(COINS_KEY, String(Math.max(0, amount)));
}

export function addCoins(delta: number) {
  setCoins(getCoins() + delta);
}

export function getInventory(): string[] {
  return getJson<string[]>(INVENTORY_KEY, []);
}

export function setInventory(ids: string[]) {
  setJson(INVENTORY_KEY, ids);
}

export function addToInventory(itemId: string) {
  const inv = getInventory();
  if (inv.includes(itemId)) return;
  setInventory([...inv, itemId]);
}

export function getUnlockedAchievementIds(): string[] {
  return getJson<string[]>(UNLOCKED_ACHIEVEMENTS_KEY, []);
}

export function unlockAchievement(id: string) {
  const ids = getUnlockedAchievementIds();
  if (ids.includes(id)) return;
  setJson(UNLOCKED_ACHIEVEMENTS_KEY, [...ids, id]);
}

/** Вызывать при завершении партии: winnerId — кто выиграл, myPlayerId — текущий пользователь, place — место (1-based). */
export function recordGameResult(
  winnerId: string | null,
  myPlayerId: string | null,
  place: number,
) {
  if (myPlayerId == null) return;
  const p = getProfile();
  setProfile({
    gamesPlayed: p.gamesPlayed + 1,
    wins: winnerId === myPlayerId ? p.wins + 1 : p.wins,
    top3Finishes:
      place >= 1 && place <= 3 ? p.top3Finishes + 1 : p.top3Finishes,
    rating:
      p.rating + (place === 1 ? 25 : place === 2 ? 10 : place === 3 ? 5 : -5),
  });
}
