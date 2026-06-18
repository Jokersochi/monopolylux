import { BOARD_CELLS, PIECE_COLORS } from "@/constants/board";
import type { BoardState, Player } from "@/types/game";

interface PlayerSidebarProps {
  players: Player[];
  currentPlayerIndex: number;
  boardState: BoardState;
}

export function PlayerSidebar({
  players,
  currentPlayerIndex,
  boardState,
}: PlayerSidebarProps) {
  const ownedCounts: Record<string, number> = {};
  for (const cell of BOARD_CELLS) {
    const state = boardState[cell.id];
    if (state?.ownerId) {
      ownedCounts[state.ownerId] = (ownedCounts[state.ownerId] ?? 0) + 1;
    }
  }

  return (
    <aside
      className="lux-panel-soft p-4 space-y-3 w-full"
      aria-label="Список игроков и их состояние"
    >
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-sm font-semibold tracking-wide text-accent">
          Игроки
        </h2>
        <span className="text-[0.7rem] text-text-secondary uppercase">
          {players.length} / 6
        </span>
      </div>
      <ul className="space-y-2">
        {players.map((p, index) => {
          const isCurrent = index === currentPlayerIndex;
          const statusParts: string[] = [];
          if (p.bankrupt) statusParts.push("банкрот");
          if (p.inJail) statusParts.push("в тюрьме");
          if (!statusParts.length) statusParts.push("в игре");

          const owned = ownedCounts[p.id] ?? 0;

          const pieceColor = PIECE_COLORS[index % PIECE_COLORS.length];

          return (
            <li
              key={p.id}
              className={`
                flex items-center gap-3 rounded-xl px-2.5 py-2 text-xs
                border border-stone-700/70 bg-panel/70
                transition duration-200 hover:bg-panel/90
                ${isCurrent ? "ring-1 ring-amber-400/70 shadow-[0_0_25px_rgba(251,191,36,0.35)]" : ""}
                ${p.bankrupt ? "opacity-60" : ""}
              `}
            >
              <div
                className="w-7 h-7 rounded-full border-2 border-stone-900 shadow-md flex items-center justify-center text-[0.7rem] font-bold text-white"
                style={{ backgroundColor: pieceColor }}
              >
                {index + 1}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`truncate font-medium ${
                      isCurrent ? "text-accent" : "text-text-primary"
                    }`}
                  >
                    {p.name}
                  </span>
                  <span className="text-[0.7rem] text-text-secondary">
                    {p.money.toLocaleString("ru-RU")} ₽
                  </span>
                </div>
                <div className="flex items-center justify-between mt-0.5 gap-1">
                  <span className="text-[0.65rem] text-text-secondary truncate">
                    {statusParts.join(" · ")}
                  </span>
                  <span className="text-[0.65rem] text-text-secondary">
                    {owned} участков
                  </span>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
