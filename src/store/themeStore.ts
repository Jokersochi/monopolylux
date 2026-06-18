const THEME_KEY = "monopolylux-theme";
type Theme = "dark" | "light";

function getInitialTheme(): Theme {
  if (typeof document === "undefined") return "dark";
  const stored = localStorage.getItem(THEME_KEY) as Theme | null;
  if (stored === "dark" || stored === "light") return stored;
  return window.matchMedia("(prefers-color-scheme: light)").matches
    ? "light"
    : "dark";
}

function applyTheme(theme: Theme) {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem(THEME_KEY, theme);
}

export const themeStore = {
  getTheme: getInitialTheme,
  setTheme: (theme: Theme) => {
    applyTheme(theme);
  },
  toggle: () => {
    const next = getInitialTheme() === "dark" ? "light" : "dark";
    applyTheme(next);
    return next;
  },
};

applyTheme(getInitialTheme());
