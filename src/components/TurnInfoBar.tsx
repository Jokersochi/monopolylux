import { JAIL_FINE } from "@/constants/rules";
import type { Player } from "@/types/game";
import { AnimatePresence, motion } from "framer-motion";
import { TwoDice } from "./Dice";

interface TurnInfoBarProps {
  currentPlayer: Player | undefined;
  lastDice: [number, number] | null;
  rolling: boolean;
  canRoll: boolean;
  showJailOptions: boolean;
  onRoll: () => void;
  onJailPay: () => void;
  onJailCard: () => void;
  canReset: boolean;
  onReset: () => void;
  onSave?: () => void;
  onLoad?: () => void;
  /** Секунды до автохода (турнирный режим) */
  turnTimerSecondsLeft?: number | null;
}

export function TurnInfoBar({
  currentPlayer,
  lastDice,
  rolling,
  canRoll,
  showJailOptions,
  onRoll,
  onJailPay,
  onJailCard,
  canReset,
  onReset,
  turnTimerSecondsLeft,
}: TurnInfoBarProps) {
  return (
    <section
      className="lux-panel-soft w-full mt-3 px-4 py-3 flex flex-col gap-3"
      role="region"
      aria-label="Панель хода"
    >
      <div className="flex items-center justify-between gap-3">
        <AnimatePresence mode="wait">
          {currentPlayer && (
            <motion.div
              key={currentPlayer.id}
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              className="flex flex-col gap-0.5"
            >
              {canRoll && !showJailOptions && (
                <span className="text-accent font-semibold text-base">
                  Ваш ход!
                </span>
              )}
              {turnTimerSecondsLeft != null && turnTimerSecondsLeft >= 0 && (
                <span
                  className="text-amber-400 text-sm tabular-nums"
                  aria-live="polite"
                >
                  Таймер: {turnTimerSecondsLeft} с
                </span>
              )}
              <p className="font-medium text-sm">
                <span className="text-accent">{currentPlayer.name}</span>{" "}
                <span className="text-text-secondary text-xs">
                  · баланс {currentPlayer.money.toLocaleString("ru-RU")} ₽
                </span>
              </p>
            </motion.div>
          )}
        </AnimatePresence>
        {canReset && (
          <button
            type="button"
            onClick={onReset}
            className="lux-btn-ghost text-[0.7rem] px-3 py-1 h-7"
            aria-label="Сбросить игру"
          >
            Сброс
          </button>
        )}
      </div>

      {showJailOptions && currentPlayer ? (
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-text-secondary text-xs">
            В тюрьме. Выберите действие:
          </span>
          <button
            type="button"
            onClick={onRoll}
            className="lux-btn-primary text-xs"
          >
            Бросить кубики
          </button>
          <button
            type="button"
            onClick={onJailPay}
            disabled={currentPlayer.money < JAIL_FINE}
            className="lux-btn-ghost text-xs disabled:opacity-50"
          >
            Заплатить {JAIL_FINE} ₽
          </button>
          <button
            type="button"
            onClick={onJailCard}
            disabled={currentPlayer.getOutOfJailFreeCards < 1}
            className="lux-btn-ghost text-xs disabled:opacity-50"
          >
            Карта «Освобождение»
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-4 justify-between">
          <div className="flex items-center gap-3">
            {lastDice ? (
              <TwoDice
                dice1={lastDice[0]}
                dice2={lastDice[1]}
                isRolling={rolling}
              />
            ) : (
              <TwoDice dice1={1} dice2={1} isRolling={false} />
            )}
          </div>
          <button
            type="button"
            onClick={onRoll}
            disabled={!canRoll || rolling}
            className="lux-btn-primary min-w-[10rem] active:scale-[0.98] disabled:active:scale-100"
            aria-label={rolling ? "Бросок кубиков..." : "Бросить кубики"}
          >
            {rolling ? "Бросок..." : "• Бросить кубики"}
          </button>
        </div>
      )}
    </section>
  );
}
