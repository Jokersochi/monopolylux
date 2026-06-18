import { ACHIEVEMENTS } from "@/data/achievements";
import {
    addCoins,
    getProfile,
    getUnlockedAchievementIds,
    unlockAchievement,
} from "@/lib/profile";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

function checkRequirement(
  type: string,
  value: number,
  profile: ReturnType<typeof getProfile>,
): boolean {
  switch (type) {
    case "wins":
      return profile.wins >= value;
    case "gamesPlayed":
      return profile.gamesPlayed >= value;
    case "top3Finishes":
      return profile.top3Finishes >= value;
    case "monopoly_group":
    case "jail_card_used":
    case "auction_wins":
    case "no_builds_wins":
    default:
      return false;
  }
}

export function Achievements() {
  const [profile, setProfile] = useState(getProfile());
  const [unlocked, setUnlocked] = useState(getUnlockedAchievementIds());

  useEffect(() => {
    setProfile(getProfile());
    setUnlocked(getUnlockedAchievementIds());
  }, []);

  // При открытии страницы проверяем и разблокируем достижения, начисляем награды
  useEffect(() => {
    let changed = false;
    const ids = getUnlockedAchievementIds();
    ACHIEVEMENTS.forEach((a) => {
      if (ids.includes(a.id)) return;
      const met = checkRequirement(
        a.requirement.type,
        a.requirement.value,
        getProfile(),
      );
      if (met) {
        unlockAchievement(a.id);
        addCoins(a.rewardCoins);
        changed = true;
      }
    });
    if (changed) {
      setUnlocked(getUnlockedAchievementIds());
    }
  }, [profile]);

  return (
    <div className="min-h-screen bg-page text-text-primary p-6">
      <div className="max-w-2xl mx-auto">
        <header className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-bold text-accent">Достижения</h1>
          <Link
            to="/"
            className="text-sm text-text-secondary hover:text-accent"
          >
            На главную
          </Link>
        </header>
        <section className="lux-panel p-6 space-y-4">
          <p className="text-text-secondary text-sm">
            Выполняйте условия и получайте монеты. Прогресс сохраняется
            локально.
          </p>
          <ul className="space-y-2 text-sm">
            {ACHIEVEMENTS.map((a) => {
              const isUnlocked = unlocked.includes(a.id);
              return (
                <li
                  key={a.id}
                  className={`flex items-center gap-3 lux-panel-soft px-4 py-3 rounded-lg ${
                    isUnlocked ? "" : "opacity-80"
                  }`}
                >
                  <span className="text-2xl">{a.icon}</span>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium">{a.title}</p>
                    <p className="text-text-secondary text-xs">
                      {a.description}
                    </p>
                    <p className="text-amber-400/80 text-xs mt-0.5">
                      Награда: {a.rewardCoins} монет
                    </p>
                  </div>
                  {isUnlocked ? (
                    <span className="text-amber-400 text-xs">✓</span>
                  ) : (
                    <span className="text-text-secondary text-xs">🔒</span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}
