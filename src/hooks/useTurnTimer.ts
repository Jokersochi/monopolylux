import { useEffect, useRef, useState } from "react";

/**
 * Turn timer: when it's the player's turn and a decision is required,
 * counts down from turnTimeLimitSeconds and calls onTimeout at 0.
 */
export function useTurnTimer(
  active: boolean,
  turnTimeLimitSeconds: number,
  onTimeout: () => void,
) {
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const onTimeoutRef = useRef(onTimeout);
  onTimeoutRef.current = onTimeout;

  useEffect(() => {
    if (!active || turnTimeLimitSeconds <= 0) {
      setSecondsLeft(null);
      return;
    }
    setSecondsLeft(turnTimeLimitSeconds);
    const t = setInterval(() => {
      setSecondsLeft((s) => {
        if (s == null || s <= 1) {
          clearInterval(t);
          onTimeoutRef.current();
          return null;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [active, turnTimeLimitSeconds]);

  return secondsLeft;
}
