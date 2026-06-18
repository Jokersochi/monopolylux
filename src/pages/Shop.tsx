import { CATEGORY_LABELS, SHOP_CATALOG } from "@/data/shopCatalog";
import {
    addToInventory,
    getCoins,
    getInventory,
    setCoins,
} from "@/lib/profile";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

export function Shop() {
  const [coins, setCoinsState] = useState(getCoins());
  const [inventory, setInventoryState] = useState(getInventory());

  useEffect(() => {
    setCoinsState(getCoins());
    setInventoryState(getInventory());
  }, []);

  const handlePurchase = (itemId: string, priceCoins: number) => {
    if (priceCoins > coins) return;
    setCoins(coins - priceCoins);
    addToInventory(itemId);
    setCoinsState(getCoins());
    setInventoryState(getInventory());
  };

  const categories = Array.from(
    new Set(SHOP_CATALOG.map((i) => i.category)),
  ) as (keyof typeof CATEGORY_LABELS)[];

  return (
    <div className="min-h-screen bg-page text-text-primary p-6">
      <div className="max-w-2xl mx-auto">
        <header className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-bold text-accent">Магазин</h1>
          <Link
            to="/"
            className="text-sm text-text-secondary hover:text-accent"
          >
            На главную
          </Link>
        </header>
        <section className="lux-panel p-6 space-y-6">
          <div className="flex items-center gap-2 text-amber-400">
            <span className="text-lg">🪙</span>
            <span className="font-semibold">{coins} монет</span>
          </div>
          <p className="text-text-secondary text-sm">
            Покупайте скины за монеты. Монеты начисляются за достижения и игры.
          </p>
          {categories.map((cat) => (
            <div key={cat}>
              <h2 className="text-sm font-semibold text-accent uppercase mb-3">
                {CATEGORY_LABELS[cat]}
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {SHOP_CATALOG.filter((i) => i.category === cat).map((item) => {
                  const owned = inventory.includes(item.id);
                  const canBuy =
                    !owned && item.priceCoins <= coins && item.priceCoins > 0;
                  return (
                    <div
                      key={item.id}
                      className="lux-panel-soft p-4 rounded-xl border border-stone-700 hover:border-amber-500/50 transition flex flex-col"
                    >
                      <p className="font-medium text-sm">{item.name}</p>
                      <p className="text-xs text-text-secondary mt-1">
                        {item.priceCoins === 0
                          ? "Бесплатно"
                          : `${item.priceCoins} монет`}
                      </p>
                      {owned ? (
                        <span className="mt-2 text-xs text-amber-400">
                          У вас есть
                        </span>
                      ) : canBuy ? (
                        <button
                          type="button"
                          onClick={() =>
                            handlePurchase(item.id, item.priceCoins)
                          }
                          className="mt-2 lux-btn-ghost text-xs py-1.5"
                        >
                          Купить
                        </button>
                      ) : item.priceCoins > 0 ? (
                        <span className="mt-2 text-xs text-text-secondary">
                          Недостаточно монет
                        </span>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
