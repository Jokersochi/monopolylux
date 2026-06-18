import { useLocale } from "@/contexts/LocaleContext";
import { getCoins, getInventory, getProfile, setProfile } from "@/lib/profile";
import { isSoundEnabled, setSoundEnabled } from "@/lib/sound";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

export function Profile() {
  const { messages, locale, setLocale } = useLocale();
  const [profile, setProfileState] = useState(getProfile());
  const [coins, setCoinsState] = useState(getCoins());
  const [inventory] = useState(getInventory());
  const [soundOn, setSoundOn] = useState(isSoundEnabled());
  const [editing, setEditing] = useState(false);
  const [nick, setNick] = useState(profile.nickname);

  useEffect(() => {
    setProfileState(getProfile());
    setCoinsState(getCoins());
  }, []);

  const handleSaveNickname = () => {
    const v = nick.trim() || "Игрок";
    setProfile({ nickname: v });
    setProfileState(getProfile());
    setEditing(false);
  };

  return (
    <div className="min-h-screen bg-page text-text-primary p-6">
      <div className="max-w-2xl mx-auto">
        <header className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-bold text-accent">
            {messages.profile.title}
          </h1>
          <Link
            to="/"
            className="text-sm text-text-secondary hover:text-accent"
          >
            {messages.common.back}
          </Link>
        </header>
        <section className="lux-panel p-6 space-y-6">
          <div>
            <p className="text-text-secondary text-xs mb-1">
              {messages.profile.nickname}
            </p>
            {editing ? (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={nick}
                  onChange={(e) => setNick(e.target.value)}
                  className="flex-1 rounded-lg px-3 py-2 bg-panel text-text-primary border border-stone-600 focus:outline-none focus:border-amber-400"
                  aria-label="Никнейм"
                />
                <button
                  type="button"
                  onClick={handleSaveNickname}
                  className="lux-btn-primary"
                >
                  Сохранить
                </button>
              </div>
            ) : (
              <p className="font-medium flex items-center gap-2">
                {profile.nickname}
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="text-xs text-amber-400 hover:text-amber-300"
                >
                  Изменить
                </button>
              </p>
            )}
          </div>
          <div className="flex items-center gap-2 text-amber-400">
            <span className="text-lg">🪙</span>
            <span className="font-semibold">
              {coins} {messages.profile.coins}
            </span>
          </div>
          <div>
            <p className="text-text-secondary text-xs mb-2">Статистика</p>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="lux-panel-soft p-3 rounded-lg">
                <p className="text-text-secondary text-xs">
                  {messages.profile.gamesPlayed}
                </p>
                <p className="text-xl font-semibold text-accent">
                  {profile.gamesPlayed}
                </p>
              </div>
              <div className="lux-panel-soft p-3 rounded-lg">
                <p className="text-text-secondary text-xs">
                  {messages.profile.wins}
                </p>
                <p className="text-xl font-semibold text-accent">
                  {profile.wins}
                </p>
              </div>
              <div className="lux-panel-soft p-3 rounded-lg">
                <p className="text-text-secondary text-xs">
                  {messages.profile.rating}
                </p>
                <p className="text-xl font-semibold text-accent">
                  {profile.rating}
                </p>
              </div>
              <div className="lux-panel-soft p-3 rounded-lg">
                <p className="text-text-secondary text-xs">
                  {messages.profile.top3Finishes}
                </p>
                <p className="text-xl font-semibold text-accent">
                  {profile.top3Finishes}
                </p>
              </div>
            </div>
          </div>
          <div className="pt-4 border-t border-stone-600">
            <p className="text-text-secondary text-xs mb-2">Настройки</p>
            <div className="flex flex-wrap gap-4 items-center">
              <label className="flex items-center gap-2 cursor-pointer text-sm">
                <span className="text-text-secondary">Язык</span>
                <select
                  value={locale}
                  onChange={(e) => setLocale(e.target.value as "ru" | "en")}
                  className="rounded-lg px-2 py-1 bg-panel text-text-primary border border-stone-600 focus:outline-none focus:border-amber-400"
                  aria-label="Язык"
                >
                  <option value="ru">Русский</option>
                  <option value="en">English</option>
                </select>
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-sm text-text-primary">
                <input
                  type="checkbox"
                  checked={soundOn}
                  onChange={(e) => {
                    const v = e.target.checked;
                    setSoundEnabled(v);
                    setSoundOn(v);
                  }}
                  className="rounded border-stone-600 text-amber-500 focus:ring-amber-400"
                />
                Звук
              </label>
            </div>
          </div>
          <p className="text-text-secondary text-xs">
            Данные хранятся локально. Для облачного рейтинга потребуется вход
            (Фаза 5: Auth0 / Supabase).
          </p>
        </section>
      </div>
    </div>
  );
}
