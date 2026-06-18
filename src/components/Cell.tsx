import type { BoardCell, BuildingLevel } from "@/types/game";

const COLOR_GROUP_CLASS: Record<string, string> = {
  brown: "bg-amber-900 text-amber-100",
  lightBlue: "bg-sky-300 text-sky-900",
  pink: "bg-pink-400 text-pink-950",
  orange: "bg-orange-400 text-orange-950",
  red: "bg-red-500 text-red-950",
  yellow: "bg-yellow-400 text-yellow-950",
  green: "bg-emerald-500 text-emerald-950",
  blue: "bg-blue-600 text-blue-100",
  railroad: "bg-stone-700 text-stone-100",
  utility: "bg-amber-200 text-amber-950",
};

const TYPE_LABEL: Record<string, string> = {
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

interface CellProps {
  cell: BoardCell;
  isCorner?: boolean;
  className?: string;
  ownerColor?: string;
  buildingLevel?: BuildingLevel;
  mortgaged?: boolean;
}

export function Cell({
  cell,
  isCorner,
  className = "",
  ownerColor,
  buildingLevel = 0,
  mortgaged = false,
}: CellProps) {
  const colorClass = cell.colorGroup
    ? (COLOR_GROUP_CLASS[cell.colorGroup] ?? "bg-stone-200 text-stone-800")
    : "bg-stone-300 text-stone-800";
  const typeLabel = TYPE_LABEL[cell.type] ?? cell.type;

  return (
    <div
      className={`
        border border-[var(--cell-border)] rounded-xl px-1.5 pt-2 pb-1.5 min-h-[3.1rem]
        flex flex-col justify-center items-center gap-0.5
        text-[0.6rem] leading-tight text-center shadow-inner relative
        bg-panel/80 text-text-primary
        transition duration-150 hover:brightness-110
        ${isCorner ? "ring-1 ring-amber-400/60" : ""}
        ${mortgaged ? "opacity-75" : ""}
        ${className}
      `}
      title={`${cell.name} (${typeLabel})${mortgaged ? ", заложено" : ""}`}
      aria-label={`Клетка: ${cell.name}, ${typeLabel}`}
    >
      {cell.colorGroup && (
        <span
          className={`
            absolute inset-x-0 top-0 h-1.5 rounded-t-xl
            ${colorClass}
          `}
        />
      )}
      {ownerColor && (
        <span
          className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full border border-stone-900"
          style={{ backgroundColor: ownerColor }}
          title="Владелец"
        />
      )}
      <span className="font-semibold truncate w-full">{cell.name}</span>
      {cell.cost != null && <span className="opacity-90">{cell.cost} ₽</span>}
      {buildingLevel > 0 && (
        <span className="text-[0.55rem] mt-0.5">
          {buildingLevel === 4 ? "Отель" : `Дом ${buildingLevel}`}
        </span>
      )}
      {mortgaged && (
        <span className="text-[0.55rem] text-red-600 font-medium">Залог</span>
      )}
    </div>
  );
}
