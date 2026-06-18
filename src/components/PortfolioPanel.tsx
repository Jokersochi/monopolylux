import { emitBuild } from "@/api/socket";
import { BOARD_CELLS } from "@/constants/board";
import { HOUSE_COST_BY_GROUP } from "@/constants/rules";
import { getBuildableCellIndexes } from "@/logic/monopoly";
import { useGameStore } from "@/store/gameStore";
import type { BoardState, Player } from "@/types/game";

interface PortfolioPanelProps {
  player: Player;
  boardState: BoardState;
  isCurrentPlayer?: boolean;
  allowBuild?: boolean;
  roomId?: string;
}

export function PortfolioPanel({
  player,
  boardState,
  isCurrentPlayer = false,
  allowBuild = true,
  roomId,
}: PortfolioPanelProps) {
  const buildHouse = useGameStore((s) => s.buildHouse);
  const owned = BOARD_CELLS.filter(
    (c) => boardState[c.id]?.ownerId === player.id,
  );
  const buildableIndexes =
    isCurrentPlayer && allowBuild
      ? getBuildableCellIndexes(player.id, boardState)
      : [];

  return (
    <div
      className="lux-panel-soft p-4 max-w-xs w-full"
      role="region"
      aria-label={`Портфолио: ${player.name}`}
    >
      <h3 className="font-semibold text-accent mb-2">{player.name}</h3>
      <p className="text-text-secondary text-sm mb-2">
        Баланс: <strong className="text-text-primary">{player.money} ₽</strong>
      </p>
      {player.getOutOfJailFreeCards > 0 && (
        <p className="text-sm text-amber-300 mb-2">
          Карт «Освобождение»: {player.getOutOfJailFreeCards}
        </p>
      )}
      {owned.length > 0 ? (
        <ul className="text-[0.75rem] text-text-secondary space-y-2">
          {owned.map((c) => {
            const state = boardState[c.id];
            const level = state?.buildingLevel ?? 0;
            const canBuildHere = buildableIndexes.includes(c.id);
            const houseCost = c.colorGroup && HOUSE_COST_BY_GROUP[c.colorGroup];
            return (
              <li key={c.id} className="flex flex-col gap-0.5">
                <span>
                  {c.name}
                  {state?.mortgaged && " (залог)"}
                  {level ? ` — ${level === 4 ? "отель" : `дом ${level}`}` : ""}
                </span>
                {canBuildHere &&
                  houseCost != null &&
                  player.money >= houseCost && (
                    <button
                      type="button"
                      onClick={() =>
                        roomId ? emitBuild(roomId, c.id) : buildHouse(c.id)
                      }
                      className="lux-btn-ghost text-[0.65rem] py-1 px-2 w-fit"
                      aria-label={`Построить на ${c.name}`}
                    >
                      + Дом {houseCost} ₽
                    </button>
                  )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-text-secondary text-sm">Нет участков</p>
      )}
    </div>
  );
}
