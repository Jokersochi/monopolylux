import { getProfile } from "@/lib/profile";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

const MOCK_LEADERBOARD = [
  { rank: 1, name: "Топпер", rating: 1850, wins: 42 },
  { rank: 2, name: "Магнат", rating: 1720, wins: 38 },
  { rank: 3, name: "Барон", rating: 1690, wins: 35 },
  { rank: 4, name: "Империя", rating: 1550, wins: 28 },
  { rank: 5, name: "Капиталист", rating: 1420, wins: 22 },
];

export function Leaderboard() {
  const [profile, setProfile] = useState(getProfile());

  useEffect(() => {
    setProfile(getProfile());
  }, []);

  return (
    <div className="min-h-screen bg-page text-text-primary p-6">
      <div className="max-w-2xl mx-auto">
        <header className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-bold text-accent">Таблица лидеров</h1>
          <Link
            to="/"
            className="text-sm text-text-secondary hover:text-accent"
          >
            На главную
          </Link>
        </header>
        <section className="lux-panel p-6 space-y-4">
          <p className="text-text-secondary text-sm mb-4">
            Глобальный рейтинг (демо). Ваша статистика — из локального профиля.
          </p>
          <div className="lux-panel-soft p-3 rounded-lg mb-4 border border-amber-500/30">
            <p className="text-xs text-text-secondary">Вы</p>
            <p className="font-medium">{profile.nickname}</p>
            <p className="text-accent text-sm">
              Рейтинг: {profile.rating} · Побед: {profile.wins}
            </p>
          </div>
          <ul className="space-y-2 text-sm">
            {MOCK_LEADERBOARD.map((row) => (
              <li
                key={row.rank}
                className="flex items-center justify-between lux-panel-soft px-4 py-3 rounded-lg"
              >
                <span className="text-text-secondary font-mono w-8">
                  #{row.rank}
                </span>
                <span className="font-medium flex-1">{row.name}</span>
                <span className="text-accent tabular-nums">{row.rating}</span>
                <span className="text-text-secondary text-xs ml-2">
                  {row.wins} побед
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
