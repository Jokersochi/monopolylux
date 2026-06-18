# Monopoly Lux — прогресс по плану

## Реализовано

### Фазы 0–2 (MVP)

- Bootstrap: Vite, React, TypeScript, Tailwind, Framer Motion
- Типы: Player, Property, GameState, GamePhase, BoardCell, CellState, PendingAction
- Дизайн: lux-панели, темы, шрифты
- Доска 12×8, 36 клеток, Cell, Piece, анимации
- Кубики (TwoDice), анимация броска
- State machine: idle → rolling → moving → cellAction → nextTurn
- Покупка, рента, налоги (income_tax, super_tax)
- Тюрьма: попадание, выход (оплата, карта, бросок)
- Дома/отели: buildHouse, HOUSE_COST_BY_GROUP, кнопки в PortfolioPanel
- Карточки Шанс/Казна (полный набор эффектов)
- Залог (mortgage)/выкуп (redeem), UI в TradeModal и PortfolioPanel
- Банкротство: передача активов кредитору/банку

### Фаза 2.5

- Режимы: Классика / Быстрый (стартовые деньги и бонус за «Старт»)
- Настройки: количество игроков (2–6), количество ботов (0 до n−1)
- Страница /setup перед игрой

### Фаза 3

- AI-боты: автоматический ход (бросок, покупка/пропуск, рента, налог, карты)
- Чат в лобби: sendChat, subscribeChat, UI в Lobby

### Фаза 4

- Аукцион при отказе от покупки (сервер + AuctionModal на клиенте)
- Обмен (trade): серверные trade_offer, trade_accept, trade_reject
- Сохранение/загрузка партии: saveGame(), loadGame() в sessionStorage, кнопки в TurnInfoBar

### Сервер

- Socket.io: комнаты, create_room, join_room, rejoin_room, quick_play
- Игровая логика: roll_dice, buy_property, pass_buy (→ аукцион), pay_rent, pay_tax, chance/chest, jail, mortgage, redeem, build
- Аукцион: auction_bid, auction_pass
- Trade: trade_offer, trade_accept, trade_reject
- Чат: chat → chat_message

### Фазы 5–8 (минимальная база)

- **CI/CD:** `.github/workflows/ci.yml` — lint, tsc, test, build на push/PR
- **PWA:** `public/manifest.json`, theme-color, viewport
- **Тема:** ThemeToggle (светлая/тёмная)
- **Документация:** PROGRESS.md — прогресс по плану

---

## Остаётся (расширение Фаз 5–8)

- **Фаза 5:** Авторизация, профиль, рейтинг, leaderboards, магазин скинов, достижения, сезоны, турниры, кланы
- **Фаза 6:** Звук (Howler), PWA, мобильная адаптация, accessibility, i18n, тёмная/светлая тема
- **Фаза 7:** Load testing, CI/CD (GitHub Actions), аналитика (Amplitude/Mixpanel), мониторинг
- **Фаза 8:** Статистика игрока, колесо фортуны, подарки, кастомизация UI

Текущая сборка: `npm run build` успешна. Игра доступна в одиночку (/setup → /game) и в мультиплеере (/lobby).
