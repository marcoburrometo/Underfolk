import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { WebSocketServer, type WebSocket } from "ws";
import { ClientMessage, PROTOCOL_VERSION } from "@underfolk/protocol";
import { LeaseManager } from "./lease.js";
import { ColonyRoom } from "./room.js";

/**
 * Authoritative simulation service (Cloud Run). M1 scope: health endpoint,
 * WebSocket rooms with lease/fencing and versioned deltas for local testing.
 * M2 adds Firestore-backed leases, command ingestion, checkpoints and resync.
 */
const port = Number(process.env.SIMULATION_PORT ?? process.env.PORT ?? 8080);
const workerId = `worker-${randomUUID()}`;
const leases = new LeaseManager();
const rooms = new Map<string, ColonyRoom>();

function getOrCreateRoom(colonyId: string): ColonyRoom | null {
  const existing = rooms.get(colonyId);
  if (existing !== undefined && existing.running) return existing;
  const room = new ColonyRoom({ colonyId, seed: seedFromId(colonyId), workerId }, leases);
  if (!room.start()) return null;
  rooms.set(colonyId, room);
  return room;
}

function seedFromId(id: string): number {
  let hash = 2166136261;
  for (let i = 0; i < id.length; i++) {
    hash ^= id.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

const server = createServer((req, res) => {
  if (req.url === "/healthz") {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ ok: true, workerId, rooms: rooms.size }));
    return;
  }
  res.writeHead(404);
  res.end();
});

const wss = new WebSocketServer({ server });

wss.on("connection", (socket: WebSocket) => {
  let unsubscribe: (() => void) | null = null;

  socket.on("message", (raw: Buffer) => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw.toString());
    } catch {
      socket.close(1003, "invalid json");
      return;
    }
    const result = ClientMessage.safeParse(parsed);
    if (!result.success) {
      socket.send(
        JSON.stringify({
          v: PROTOCOL_VERSION,
          type: "error",
          code: "internal",
          message: "invalid message",
        }),
      );
      return;
    }
    const message = result.data;
    if (message.type === "subscribe") {
      const room = getOrCreateRoom(message.colonyId);
      if (room === null) {
        socket.send(
          JSON.stringify({
            v: PROTOCOL_VERSION,
            type: "error",
            code: "staleEpoch",
            message: "another worker holds the lease for this colony",
          }),
        );
        return;
      }
      unsubscribe?.();
      unsubscribe = room.subscribe((delta) => {
        if (socket.readyState === socket.OPEN) socket.send(JSON.stringify(delta));
      });
    }
  });

  socket.on("close", () => {
    unsubscribe?.();
  });
});

server.listen(port, () => {
  console.log(`[underfolk-simulation] ${workerId} listening on :${port}`);
});

const shutdown = () => {
  for (const room of rooms.values()) room.stop();
  wss.close();
  server.close(() => process.exit(0));
};
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
