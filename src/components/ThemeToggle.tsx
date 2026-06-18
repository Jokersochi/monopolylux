import { themeStore } from "@/store/themeStore";
import { useState } from "react";

export function ThemeToggle() {
  const [theme, setTheme] = useState<"dark" | "light">(() => themeStore.getTheme());

  const handleToggle = () => {
    setTheme(themeStore.toggle());
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      className="rounded-lg px-3 py-1.5 text-sm bg-panel text-text-primary hover:bg-panel-hover transition"
      aria-label={theme === "dark" ? "Включить светлую тему" : "Включить тёмную тему"}
      title={theme === "dark" ? "Светлая тема" : "Тёмная тема"}
    >
      {theme === "dark" ? "☀️" : "🌙"}
    </button>
  );
}
