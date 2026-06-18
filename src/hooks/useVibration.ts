/**
 * Тактильная отдача на поддерживаемых устройствах (Фаза 6).
 * Уважает настройки «Не беспокоить» (браузер может игнорировать).
 */
export function useVibration() {
  const vibrate = (pattern: number | number[] = 50) => {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(pattern);
      } catch {
        // ignore
      }
    }
  };

  return {
    vibrate,
    vibrateDice: () => vibrate(30),
    vibrateTurn: () => vibrate([20, 30, 20]),
  };
}
