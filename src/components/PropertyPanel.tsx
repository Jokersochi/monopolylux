import { emitMortgage, emitRedeem } from "@/api/socket";
import {
    canMortgage,
    canUnmortgage,
    getMortgageValue,
    getRedeemCost,
} from "@/logic/mortgage";
import { useGameStore } from "@/store/gameStore";
import type { BoardCell, CellState, Player } from "@/types/game";

const TYPE_LABELS_MAP: Record<string, string> = {
  go: "Старт",
  street: "Улица",
  station: "Вокзал",
  utility: "Коммуналка",
  chance: "Шанс",
  chest: "Казна",
  income_tax: "Налог",
  super_tax: "Суперналог",
  jail: "Тюрьма",
  go_to_jail: "В тюрьму",
};

interface PropertyPanelProps {
  cell: BoardCell | null;
  state?: CellState;
  owner?: Player;
  currentPlayer?: Player;
  onTradeClick?: () => void;
}

export function PropertyPanel({
  cell,
  state,
  owner,
  currentPlayer,
  onTradeClick,
}: PropertyPanelProps) {
  if (!cell) {
    return (
      <section className="lux-panel-soft w-full mt-3 px-4 py-3 text-xs text-text-secondary">
        Выберите клетку или сделайте ход, чтобы увидеть подробности участка.
      </section>
    );
  }

  const typeLabel =
    (TYPE_LABELS_MAP && TYPE_LABELS_MAP[cell.type]) ?? cell.type ?? "";
  const isOwned = !!state?.ownerId;
  const isMine = currentPlayer && owner && currentPlayer.id === owner.id;

  return (
    <section
      className="lux-panel-soft w-full mt-3 px-4 py-3 text-xs"
      aria-label={`Карточка участка: ${cell.name}`}
    >
      <div className="flex items-center justify-between gap-3 mb-2">
        <div>
          <p className="text-[0.65rem] uppercase tracking-wide text-text-secondary">
            Участок
          </p>
          <p className="text-sm font-semibold text-text-primary">{cell.name}</p>
        </div>
        <div className="text-right">
          {cell.cost != null && (
            <p className="text-[0.75rem] text-accent font-semibold">
              {cell.cost} ₽
            </p>
          )}
          <p className="text-[0.65rem] text-text-secondary">{typeLabel}</p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5 text-[0.7rem] text-text-secondary">
          <span>
            Владелец:{" "}
            <strong className="text-text-primary">
              {isOwned ? (owner?.name ?? "—") : "банк"}
            </strong>
          </span>
          <span>
            Залог:{" "}
            <strong className="text-text-primary">
              {state?.mortgaged ? "да" : "нет"}
            </strong>
          </span>
          <span>
            Застройка:{" "}
            <strong className="text-text-primary">
              {state?.buildingLevel
                ? state.buildingLevel === 4
                  ? "отель"
                  : `дом ${state.buildingLevel}`
                : "нет"}
            </strong>
          </span>
        </div>

        {onTradeClick && isOwned && isMine && (
          <button
            type="button"
            onClick={onTradeClick}
            className="lux-btn-ghost text-[0.7rem]"
          >
            Сделка / залог
          </button>
        )}
      </div>
    </section>
  );
}

interface TradeModalProps {
  open: boolean;
  cell: BoardCell | null;
  state?: CellState;
  owner?: Player;
  currentPlayer?: Player;
  boardState?: Record<number, CellState>;
  allowMortgage?: boolean;
  roomId?: string;
  onClose: () => void;
}

export function TradeModal({
  open,
  cell,
  state,
  owner,
  currentPlayer,
  boardState = {},
  allowMortgage = true,
  roomId,
  onClose,
}: TradeModalProps) {
  const mortgageProperty = useGameStore((s) => s.mortgageProperty);
  const redeemMortgage = useGameStore((s) => s.redeemMortgage);

  if (!open || !cell) return null;

  const isMine =
    currentPlayer &&
    owner &&
    currentPlayer.id === owner.id &&
    cell.cost != null;
  const canDoMortgage =
    allowMortgage &&
    isMine &&
    state &&
    canMortgage(cell.id, currentPlayer!.id, boardState);
  const canDoRedeem =
    allowMortgage &&
    isMine &&
    state?.mortgaged &&
    canUnmortgage(cell.id, currentPlayer!.id, boardState);
  const mortgageValue = cell.cost != null ? getMortgageValue(cell.id) : 0;
  const redeemCost = cell.cost != null ? getRedeemCost(cell.id) : 0;

  const handleMortgage = () => {
    if (roomId) emitMortgage(roomId, cell.id);
    else mortgageProperty(cell.id);
    onClose();
  };
  const handleRedeem = () => {
    if (roomId) emitRedeem(roomId, cell.id);
    else redeemMortgage(cell.id);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/60 p-4">
      <div className="lux-panel max-w-md w-full p-5 space-y-3">
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-sm font-semibold text-accent">
            Участок: {cell.name}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="lux-btn-ghost text-[0.7rem] px-3 py-1 h-7"
            aria-label="Закрыть"
          >
            Закрыть
          </button>
        </div>
        <PropertyPanel
          cell={cell}
          state={state}
          owner={owner}
          currentPlayer={currentPlayer}
        />
        {isMine && (
          <div className="flex flex-col gap-2 pt-2 border-t border-stone-600">
            <p className="text-[0.65rem] uppercase text-text-secondary">
              Залог
            </p>
            {canDoMortgage && (
              <button
                type="button"
                onClick={handleMortgage}
                className="lux-btn-ghost text-xs w-full"
              >
                Заложить — получить {mortgageValue} ₽
              </button>
            )}
            {canDoRedeem &&
              currentPlayer &&
              currentPlayer.money >= redeemCost && (
                <button
                  type="button"
                  onClick={handleRedeem}
                  className="lux-btn-primary text-xs w-full"
                >
                  Выкупить — {redeemCost} ₽
                </button>
              )}
          </div>
        )}
      </div>
    </div>
  );
}
