import {
  addBot,
  createRoom,
  getSocket,
  joinRoom,
  quickPlayJoin,
  sendChat,
  startGame,
  subscribeChat,
  subscribeGameFound,
  subscribeGameState,
  subscribeRoomSlots,
} from "@/api/socket";
import { setStoredRoom } from "@/hooks/useReconnect";
import { useGameStore } from "@/store/gameStore";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

function generateRoomId() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++)
    code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

export function Lobby() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"choose" | "create" | "join">("choose");
  const [roomId, setRoomId] = useState("");
  const [playerName, setPlayerName] = useState("");
  const [error, setError] = useState("");
  const [myPlayerId, setMyPlayerId] = useState<string | null>(null);
  const [isHost, setIsHost] = useState(false);
  const [connected, setConnected] = useState(false);
  const [quickPlaySearching, setQuickPlaySearching] = useState(false);
  const [chatMessages, setChatMessages] = useState<
    { playerName: string; message: string }[]
  >([]);
  const [chatInput, setChatInput] = useState("");
  const [doubleGoSalary, setDoubleGoSalaryState] = useState(false);
  const [speedMode, setSpeedMode] = useState<"classic" | "fast" | "tournament">(
    "classic",
  );
  const [turnTimeLimitSeconds, setTurnTimeLimitSeconds] = useState(30);
  const [roomSlots, setRoomSlots] = useState<Record<
    string,
    { name?: string; isBot?: boolean }
  > | null>(null);
  const [roomPlayerOrder, setRoomPlayerOrder] = useState<string[]>([]);

  useEffect(() => {
    const unsub = subscribeGameFound(
      ({ roomId: rid, playerId: pid, state: gameState }) => {
        setRoomId(rid);
        setMyPlayerId(pid);
        setIsHost(pid === "1");
        setStoredRoom(rid, pid, playerName || "Игрок");
        setQuickPlaySearching(false);
        if (gameState) useGameStore.getState().setStateFromServer(gameState);
        navigate("/game", {
          state: { roomId: rid, myPlayerId: pid },
          replace: true,
        });
      },
    );
    return unsub;
  }, [navigate, playerName]);

  useEffect(() => {
    const s = getSocket();
    setConnected(s.connected);
    s.on("connect", () => setConnected(true));
    s.on("disconnect", () => setConnected(false));
    return () => {
      s.off("connect");
      s.off("disconnect");
    };
  }, []);

  useEffect(() => {
    if (!roomId || !myPlayerId) return;
    const unsub = subscribeGameState(roomId, () => {
      navigate("/game", { state: { roomId, myPlayerId }, replace: true });
    });
    return unsub;
  }, [roomId, myPlayerId, navigate]);

  useEffect(() => {
    if (!roomId) return;
    return subscribeChat(roomId, (data) =>
      setChatMessages((m) => [...m, data]),
    );
  }, [roomId]);

  useEffect(() => {
    return subscribeRoomSlots(({ slots, playerOrder }) => {
      setRoomSlots(slots);
      setRoomPlayerOrder(playerOrder);
    });
  }, []);

  const handleCreate = async () => {
    setError("");
    const id = roomId.trim() || generateRoomId();
    const res = await createRoom(id, playerName || "Игрок 1");
    if (!res.ok) {
      setError(res.error ?? "Не удалось создать комнату.");
      return;
    }
    setRoomId(res.roomId ?? id);
    setMyPlayerId(res.playerId ?? "1");
    setIsHost(true);
    if (res.slots) setRoomSlots(res.slots);
    if (res.playerOrder) setRoomPlayerOrder(res.playerOrder);
    setStoredRoom(
      res.roomId ?? id,
      res.playerId ?? "1",
      playerName || "Игрок 1",
    );
    setMode("choose");
  };

  const handleJoin = async () => {
    setError("");
    const id = roomId.trim();
    if (!id) {
      setError("Введите код комнаты");
      return;
    }
    const res = await joinRoom(id, playerName || "Игрок 2");
    if (!res.ok) {
      setError(res.error ?? "Не удалось войти");
      return;
    }
    setMyPlayerId(res.playerId ?? null);
    setIsHost(false);
    if (res.slots) setRoomSlots(res.slots);
    if (res.playerOrder) setRoomPlayerOrder(res.playerOrder);
    setStoredRoom(
      res.roomId ?? id,
      res.playerId ?? "2",
      playerName || "Игрок 2",
    );
    setMode("choose");
  };

  const handleQuickPlay = async () => {
    setError("");
    setQuickPlaySearching(true);
    const res = await quickPlayJoin(playerName || "Игрок");
    if (!res.ok) {
      setQuickPlaySearching(false);
      setError("Не удалось встать в очередь");
    }
  };

  const handleStartGame = () => {
    if (!roomId || !isHost) return;
    startGame(roomId, {
      doubleGoSalary,
      speedMode,
      turnTimeLimitSeconds:
        speedMode === "tournament" ? turnTimeLimitSeconds : 0,
    });
  };

  return (
    <div className="min-h-screen bg-page text-text-primary p-6 flex flex-col items-center justify-center">
      <div className="w-full max-w-5xl space-y-6">
        <header className="text-center space-y-1">
          <h1 className="text-2xl font-bold text-accent">
            Монополия Люкс — Лобби
          </h1>
          <p className="text-text-secondary text-sm">
            Соберите друзей, выберите город и начинайте тур.
          </p>
          {!connected && (
            <p className="text-amber-400 text-xs mt-1">
              Подключение к серверу…
            </p>
          )}
        </header>

        <main className="lux-panel p-5 lg:p-7 flex flex-col lg:flex-row gap-6">
          <section className="flex-1 space-y-4">
            <h2 className="text-sm font-semibold tracking-wide text-accent uppercase">
              Комната
            </h2>
            {mode === "choose" && (
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setMode("create")}
                  className="lux-btn-primary"
                >
                  Создать комнату
                </button>
                <button
                  type="button"
                  onClick={() => setMode("join")}
                  className="lux-btn-ghost"
                >
                  Войти по коду
                </button>
                <button
                  type="button"
                  onClick={handleQuickPlay}
                  disabled={quickPlaySearching || !connected}
                  className="lux-btn-ghost border border-amber-500/50"
                >
                  {quickPlaySearching ? "Поиск игры…" : "Быстрый матч"}
                </button>
              </div>
            )}

            {mode === "create" && (
              <form
                className="flex flex-col gap-3 max-w-sm w-full"
                onSubmit={(e) => {
                  e.preventDefault();
                  handleCreate();
                }}
              >
                <input
                  type="text"
                  placeholder="Ваше имя"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  className="rounded-xl px-4 py-2 bg-panel text-text-primary border border-stone-700 focus:outline-none focus:border-amber-400"
                />
                <input
                  type="text"
                  placeholder="Код комнаты (пусто = случайный)"
                  value={roomId}
                  onChange={(e) => setRoomId(e.target.value.toUpperCase())}
                  className="rounded-xl px-4 py-2 bg-panel text-text-primary border border-stone-700 focus:outline-none focus:border-amber-400"
                />
                {error && <p className="text-red-400 text-sm">{error}</p>}
                <div className="flex gap-2">
                  <button type="submit" className="flex-1 lux-btn-primary">
                    Создать
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("choose")}
                    className="lux-btn-ghost"
                  >
                    Назад
                  </button>
                </div>
              </form>
            )}

            {mode === "join" && (
              <form
                className="flex flex-col gap-3 max-w-sm w-full"
                onSubmit={(e) => {
                  e.preventDefault();
                  handleJoin();
                }}
              >
                <input
                  type="text"
                  placeholder="Ваше имя"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  className="rounded-xl px-4 py-2 bg-panel text-text-primary border border-stone-700 focus:outline-none focus:border-amber-400"
                />
                <input
                  type="text"
                  placeholder="Код комнаты"
                  value={roomId}
                  onChange={(e) => setRoomId(e.target.value.toUpperCase())}
                  className="rounded-xl px-4 py-2 bg-panel text-text-primary border border-stone-700 focus:outline-none focus:border-amber-400"
                />
                {error && <p className="text-red-400 text-sm">{error}</p>}
                <div className="flex gap-2">
                  <button type="submit" className="flex-1 lux-btn-primary">
                    Войти
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("choose")}
                    className="lux-btn-ghost"
                  >
                    Назад
                  </button>
                </div>
              </form>
            )}
          </section>

          <section className="flex-1 space-y-3">
            <h2 className="text-sm font-semibold tracking-wide text-accent uppercase">
              Игроки и статус
            </h2>
            <div className="lux-panel-soft p-4 space-y-3">
              {roomId && myPlayerId ? (
                <>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-text-secondary">Код комнаты</p>
                      <p className="text-xl font-mono font-bold text-accent">
                        {roomId}
                      </p>
                    </div>
                    <span className="text-[0.7rem] text-text-secondary">
                      {isHost ? "Вы — хост" : "Вы — гость"}
                    </span>
                  </div>
                  <p className="text-text-secondary text-xs">
                    Поделитесь кодом с друзьями. Они присоединятся к вашей
                    партии.
                  </p>
                  {roomPlayerOrder.length > 0 && (
                    <div className="flex flex-wrap gap-2 items-center">
                      {roomPlayerOrder.map((pid) => {
                        const slot = roomSlots?.[pid];
                        const label = slot?.name || `Игрок ${pid}`;
                        const isBot = slot?.isBot;
                        return (
                          <span
                            key={pid}
                            className="inline-flex items-center gap-1 rounded-full bg-panel px-2 py-0.5 text-xs text-text-primary"
                          >
                            {label}
                            {isBot && (
                              <span className="text-amber-400 text-[0.65rem]">
                                бот
                              </span>
                            )}
                          </span>
                        );
                      })}
                      {isHost && roomPlayerOrder.length < 6 && (
                        <button
                          type="button"
                          onClick={() => roomId && addBot(roomId)}
                          className="text-xs text-amber-400 hover:text-amber-300 border border-amber-500/50 rounded-full px-2 py-0.5"
                        >
                          + Бот
                        </button>
                      )}
                    </div>
                  )}
                  {isHost && (
                    <div className="mb-3 p-3 rounded-lg bg-panel/60 border border-stone-600 space-y-3">
                      <p className="text-[0.65rem] uppercase text-text-secondary mb-2">
                        Домовые правила и режим
                      </p>
                      <label className="flex items-center gap-2 cursor-pointer text-sm text-text-primary">
                        <input
                          type="checkbox"
                          checked={doubleGoSalary}
                          onChange={(e) =>
                            setDoubleGoSalaryState(e.target.checked)
                          }
                          className="rounded border-stone-600 text-amber-500 focus:ring-amber-400"
                        />
                        Двойная сумма за проход Старта (400 ₽)
                      </label>
                      <div>
                        <p className="text-xs text-text-secondary mb-1">
                          Режим скорости
                        </p>
                        <select
                          aria-label="Режим скорости"
                          value={speedMode}
                          onChange={(e) =>
                            setSpeedMode(
                              e.target.value as
                                | "classic"
                                | "fast"
                                | "tournament",
                            )
                          }
                          className="w-full rounded-lg px-3 py-2 bg-panel text-text-primary border border-stone-600 focus:outline-none focus:border-amber-400 text-sm"
                        >
                          <option value="classic">
                            Классика (полные анимации)
                          </option>
                          <option value="fast">
                            Быстрая (больше стартовых денег)
                          </option>
                          <option value="tournament">
                            Турнир (таймер хода)
                          </option>
                        </select>
                      </div>
                      {speedMode === "tournament" && (
                        <div>
                          <p className="text-xs text-text-secondary mb-1">
                            Время на ход (сек)
                          </p>
                          <input
                            type="number"
                            min={10}
                            max={120}
                            value={turnTimeLimitSeconds}
                            aria-label="Время на ход в секундах"
                            placeholder="30"
                            onChange={(e) =>
                              setTurnTimeLimitSeconds(
                                Math.max(
                                  10,
                                  Math.min(120, Number(e.target.value) || 30),
                                ),
                              )
                            }
                            className="w-full rounded-lg px-3 py-2 bg-panel text-text-primary border border-stone-600 focus:outline-none focus:border-amber-400 text-sm"
                          />
                        </div>
                      )}
                    </div>
                  )}
                  {isHost ? (
                    <button
                      type="button"
                      onClick={handleStartGame}
                      className="w-full lux-btn-primary mt-2"
                    >
                      Начать игру
                    </button>
                  ) : (
                    <p className="mt-2 text-text-secondary text-xs">
                      Ожидание начала игры от создателя комнаты…
                    </p>
                  )}
                  <div className="mt-3 pt-3 border-t border-stone-600">
                    <p className="text-[0.65rem] uppercase text-text-secondary mb-2">
                      Чат
                    </p>
                    <ul className="max-h-24 overflow-y-auto space-y-1 text-[0.75rem] text-text-secondary mb-2">
                      {chatMessages.map((msg, i) => (
                        <li key={i}>
                          <strong className="text-text-primary">
                            {msg.playerName}:
                          </strong>{" "}
                          {msg.message}
                        </li>
                      ))}
                    </ul>
                    <form
                      className="flex gap-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const text = chatInput.trim();
                        if (text && roomId) {
                          sendChat(roomId, text, playerName || "Игрок");
                          setChatInput("");
                        }
                      }}
                    >
                      <input
                        type="text"
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        placeholder="Сообщение..."
                        className="flex-1 rounded-lg px-3 py-1.5 text-sm bg-panel text-text-primary border border-stone-600 focus:outline-none focus:border-amber-400"
                        maxLength={200}
                      />
                      <button
                        type="submit"
                        className="lux-btn-ghost text-xs py-1.5 px-3"
                      >
                        Отправить
                      </button>
                    </form>
                  </div>
                </>
              ) : (
                <p className="text-text-secondary text-sm">
                  Сначала создайте комнату или войдите по коду, чтобы увидеть её
                  детали.
                </p>
              )}
            </div>

            <div className="flex items-center justify-between text-xs text-text-secondary">
              <span>Поддерживается игра 2–6 игроков.</span>
              <a href="/" className="hover:text-accent">
                На главную
              </a>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
