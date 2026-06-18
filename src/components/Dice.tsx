import { motion } from "framer-motion";

interface DiceProps {
  value: number;
  isRolling?: boolean;
  index?: number;
}

const DOTS: Record<number, number[]> = {
  1: [5],
  2: [1, 9],
  3: [1, 5, 9],
  4: [1, 3, 7, 9],
  5: [1, 3, 5, 7, 9],
  6: [1, 3, 4, 6, 7, 9],
};

export function Dice({ value, isRolling = false, index = 0 }: DiceProps) {
  const dots = DOTS[value] ?? [];

  return (
    <motion.div
      className="w-12 h-12 rounded-lg bg-white border-2 border-amber-400/80 shadow-[0_4px_14px_rgba(0,0,0,0.4),0_0_20px_rgba(251,191,36,0.15)] grid grid-cols-3 grid-rows-3 gap-0.5 p-1 box-border"
      animate={
        isRolling
          ? {
              rotateX: [0, 180, 360],
              rotateY: [0, 90, 180],
              scale: [1, 1.1, 1],
              transition: { duration: 0.5, delay: index * 0.05 },
            }
          : {}
      }
      initial={false}
    >
      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
        <span
          key={i}
          className={`
            rounded-full w-1.5 h-1.5 place-self-center
            ${dots.includes(i) ? "bg-stone-800" : "bg-transparent"}
          `}
          style={{
            gridColumn: ((i - 1) % 3) + 1,
            gridRow: Math.floor((i - 1) / 3) + 1,
          }}
        />
      ))}
    </motion.div>
  );
}

interface TwoDiceProps {
  dice1: number;
  dice2: number;
  isRolling?: boolean;
}

export function TwoDice({ dice1, dice2, isRolling }: TwoDiceProps) {
  return (
    <div
      className="flex gap-3 items-center p-3 rounded-2xl bg-stone-900/60 border border-amber-400/30 shadow-[0_0_28px_rgba(251,191,36,0.2),inset_0_1px_0_rgba(255,255,255,0.05)]"
      aria-label="Кубики"
    >
      <Dice value={dice1} isRolling={isRolling} index={0} />
      <Dice value={dice2} isRolling={isRolling} index={1} />
    </div>
  );
}
