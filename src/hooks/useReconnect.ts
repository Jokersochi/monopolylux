import { getSocket, joinRoom, rejoinRoom } from "@/api/socket";
import { useGameStore } from "@/store/gameStore";
import { useCallback, useEffect, useRef } from "react";

const STORAGE_KEY_ROOM = "monopolylux_roomId";
const STORAGE_KEY_PLAYER = "monopolylux_playerId";
const STORAGE_KEY_NAME = "monopolylux_playerName";

export function getStoredRoom(): {
  roomId: string;
  playerId: string;
  playerName: string;
} | null {
  try {
    const roomId = sessionStorage.getItem(STORAGE_KEY_ROOM);
    const playerId = sessionStorage.getItem(STORAGE_KEY_PLAYER);
    const playerName = sessionStorage.getItem(STORAGE_KEY_NAME) || "Игрок";
    if (roomId && playerId) return { roomId, playerId, playerName };
  } catch {
    // ignore
  }
  return null;
}

export function setStoredRoom(
  roomId: string,
  playerId: string,
  playerName?: string,
) {
  try {
    sessionStorage.setItem(STORAGE_KEY_ROOM, roomId);
    sessionStorage.setItem(STORAGE_KEY_PLAYER, playerId);
    if (playerName != null)
      sessionStorage.setItem(STORAGE_KEY_NAME, playerName);
  } catch {
    // ignore
  }
}

export function clearStoredRoom() {
  try {
    sessionStorage.removeItem(STORAGE_KEY_ROOM);
    sessionStorage.removeItem(STORAGE_KEY_PLAYER);
    sessionStorage.removeItem(STORAGE_KEY_NAME);
  } catch {
    // ignore
  }
}

/**
 * При переподключении сокета пытается снова войти в комнату по сохранённым roomId/playerId
 * и применить полученное состояние. Вызывать на экране игры.
 */
export function useReconnect(
  roomId: string | undefined,
  playerId: string | undefined,
  playerName: string | undefined,
  onRejoined?: () => void,
) {
  const setStateFromServer = useGameStore((s) => s.setStateFromServer);
  const triedRef = useRef(false);

  const tryRejoin = useCallback(() => {
    const stored = getStoredRoom();
    const rid = roomId ?? stored?.roomId;
    const pid = playerId ?? stored?.playerId;
    const name = playerName ?? stored?.playerName ?? "Игрок";
    if (!rid || triedRef.current) return;
    triedRef.current = true;
    const promise = pid ? rejoinRoom(rid, pid, name) : joinRoom(rid, name);
    promise
      .then((res) => {
        if (res.ok && res.state) {
          setStateFromServer(res.state);
          onRejoined?.();
        }
        triedRef.current = false;
      })
      .catch(() => {
        triedRef.current = false;
      });
  }, [roomId, playerId, playerName, setStateFromServer, onRejoined]);

  useEffect(() => {
    const s = getSocket();
    if (s.connected && (roomId || getStoredRoom())) {
      tryRejoin();
    }
    s.on("connect", tryRejoin);
    return () => {
      s.off("connect", tryRejoin);
    };
  }, [tryRejoin, roomId]);
}
