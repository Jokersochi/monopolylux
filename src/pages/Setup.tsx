import { useGameStore } from "@/store/gameStore";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

export function Setup() {
  const navigate = useNavigate();
  const setGameConfig = useGameStore((s) => s.setGameConfig);
  const [mode, setMode] = useState<"classic" | "fast">("classic");
  const [playerCount, setPlayerCount] = useState(2);
  const [botCount, setBotCount] = useState(0);

  const handleStart = () => {
    setGameConfig({
      mode,
      playerCount,
      botCount: Math.min(botCount, playerCount - 1),
    });
    navigate("/game", { replace: true });
  };

  return (
    <div className="min-h-screen bg-page text-text-primary p-6 flex flex-col items-center justify-center">
      <div className="w-full max-w-md space-y-6">
        <header className="text-center">
          <h1 className="text-2xl font-bold text-accent">Настройки игры</h1>
          <p className="text-text-secondary text-sm mt-1">
            Выберите режим и количество игроков
          </p>
        </header>

        <div className="lux-panel p-6 space-y-6">
          <div>
            <label className="block text-sm font-medium text-text-primary mb-2">
              Режим
            </label>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setMode("classic")}
                className={`flex-1 py-2.5 rounded-xl font-medium transition ${
                  mode === "classic" ? "lux-btn-primary" : "lux-btn-ghost"
                }`}
              >
                Классика
              </button>
              <button
                type="button"
                onClick={() => setMode("fast")}
                className={`flex-1 py-2.5 rounded-xl font-medium transition ${
                  mode === "fast" ? "lux-btn-primary" : "lux-btn-ghost"
                }`}
              >
                Быстрый
              </button>
            </div>
            <p className="text-[0.7rem] text-text-secondary mt-1.5">
              {mode === "classic"
                ? "1500 ₽ стартовых, +200 за «Старт»"
                : "3000 ₽ стартовых, +400 за «Старт»"}
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-text-primary mb-2">
              Игроки: {playerCount}
            </label>
            <input
              type="range"
              min={2}
              max={6}
              value={playerCount}
              onChange={(e) => {
                const n = Number(e.target.value);
                setPlayerCount(n);
                setBotCount((b) => Math.min(b, n - 1));
              }}
              className="w-full h-2 rounded-full appearance-none bg-stone-600 accent-amber-500"
              aria-label="Количество игроков"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-text-primary mb-2">
              Ботов (ИИ): {botCount}
            </label>
            <input
              type="range"
              min={0}
              max={Math.max(0, playerCount - 1)}
              value={botCount}
              onChange={(e) => setBotCount(Number(e.target.value))}
              className="w-full h-2 rounded-full appearance-none bg-stone-600 accent-amber-500"
              aria-label="Количество ботов"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <Link to="/" className="flex-1 lux-btn-ghost text-center">
              Назад
            </Link>
            <button
              type="button"
              onClick={handleStart}
              className="flex-1 lux-btn-primary"
            >
              Начать игру
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
