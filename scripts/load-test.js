/**
 * Нагрузочный тест WebSocket-сервера (Фаза 7).
 * Запуск: node scripts/load-test.js [url] [rooms] [clientsPerRoom]
 * По умолчанию: url=http://localhost:3001, rooms=10, clientsPerRoom=2
 */
import { io } from "socket.io-client";

const url = process.argv[2] || "http://localhost:3001";
const numRooms = parseInt(process.argv[3] || "10", 10);
const clientsPerRoom = parseInt(process.argv[4] || "2", 10);

const sockets = [];
let connected = 0;
let errors = 0;

function connectClient(roomId, playerName) {
  const socket = io(url, { autoConnect: true });
  socket.on("connect", () => {
    connected++;
    socket.emit("join_room", roomId, playerName, (res) => {
      if (res?.ok) {
        if (connected === clientsPerRoom * numRooms) {
          console.log(
            `All ${connected} clients connected to ${numRooms} rooms`,
          );
        }
      } else {
        errors++;
      }
    });
  });
  socket.on("connect_error", () => {
    errors++;
  });
  sockets.push(socket);
  return socket;
}

async function main() {
  console.log(
    `Load test: ${url}, rooms=${numRooms}, clientsPerRoom=${clientsPerRoom}`,
  );
  const roomIds = [];
  for (let r = 0; r < numRooms; r++) {
    const code = "ABCDEF"
      .split("")
      .map(() => Math.random().toString(36)[2])
      .join("")
      .toUpperCase();
    roomIds.push(code);
    const first = io(url, { autoConnect: true });
    await new Promise((resolve) => {
      first.on("connect", () => {
        first.emit("create_room", code, `Player1-R${r}`, (res) => {
          if (res?.ok) {
            sockets.push(first);
            connected++;
            for (let c = 1; c < clientsPerRoom; c++) {
              connectClient(code, `Player${c + 1}-R${r}`);
            }
          }
          resolve();
        });
      });
      first.on("connect_error", () => {
        errors++;
        resolve();
      });
    });
  }

  await new Promise((r) => setTimeout(r, 3000));
  console.log(`Connected: ${connected}, Errors: ${errors}`);
  sockets.forEach((s) => s.disconnect());
  process.exit(errors > 0 ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
