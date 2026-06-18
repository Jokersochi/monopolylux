/**
 * Аналитика: заглушка для событий. Подключите Amplitude/Mixpanel и вызывайте track() из приложения.
 * События по плану: start_game, game_end, leave_lobby, purchase_attempt, tutorial_complete, achievement_unlock.
 */

type EventName =
  | "start_game"
  | "game_end"
  | "leave_lobby"
  | "purchase_attempt"
  | "tutorial_complete"
  | "achievement_unlock"
  | string;

export function track(event: EventName, properties?: Record<string, unknown>) {
  if (typeof window === "undefined") return;
  if (import.meta.env?.DEV) {
    console.debug("[analytics]", event, properties);
  }
  // TODO: Amplitude/Mixpanel — window.analytics?.track(event, properties);
}
