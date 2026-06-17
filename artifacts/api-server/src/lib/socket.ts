import { Server as SocketIOServer } from "socket.io";
import type { Server as HttpServer } from "http";
import { logger } from "./logger";

// userId → socketId for message routing
const userSocketMap = new Map<string, string>();

interface JoinPayload {
  userId: string;
  name: string;
}

interface SendPayload {
  toUserId: string;
  fromUserId: string;
  fromName: string;
  text: string;
  timestamp: string;
  msgId: string;
}

export function setupSocket(httpServer: HttpServer) {
  const io = new SocketIOServer(httpServer, {
    path: "/api/socket.io",
    // Only serve polling — Replit's reverse proxy does not forward WebSocket
    // upgrade headers for backend service paths, so WS transport fails silently.
    // Polling works reliably through any HTTP proxy.
    transports: ["polling"],
    allowUpgrades: false,
    cors: {
      origin: "*",
      methods: ["GET", "POST", "OPTIONS"],
      credentials: false,
    },
  });

  io.on("connection", (socket) => {
    logger.info({ socketId: socket.id }, "[Socket] Client connected");

    socket.on("user:join", ({ userId, name }: JoinPayload) => {
      // Evict any prior socket for this userId (reconnect/refresh)
      const old = [...userSocketMap.entries()].find(([, sid]) => sid === socket.id);
      if (old) userSocketMap.delete(old[0]);
      userSocketMap.set(userId, socket.id);
      logger.info({ userId, name, socketId: socket.id, total: userSocketMap.size }, "[Socket] user:join registered");
    });

    socket.on("message:send", (payload: SendPayload) => {
      const { toUserId, fromUserId, fromName, text, timestamp, msgId } = payload;
      const recipientSocketId = userSocketMap.get(toUserId);
      logger.info(
        { fromUserId, toUserId, msgId, recipientFound: !!recipientSocketId, mapSize: userSocketMap.size },
        "[Socket] message:send received — relaying"
      );

      if (recipientSocketId) {
        io.to(recipientSocketId).emit("message:receive", {
          fromUserId,
          fromName,
          text,
          timestamp,
          msgId,
        });
        logger.info({ toUserId, msgId }, "[Socket] message:receive emitted to recipient");
      } else {
        logger.warn({ toUserId, mapSize: userSocketMap.size }, "[Socket] Recipient not in map — undelivered");
        socket.emit("message:undelivered", { msgId, toUserId });
      }
    });

    socket.on("disconnect", (reason) => {
      for (const [userId, sid] of userSocketMap.entries()) {
        if (sid === socket.id) {
          userSocketMap.delete(userId);
          logger.info({ userId, reason, remaining: userSocketMap.size }, "[Socket] User disconnected");
          break;
        }
      }
    });

    socket.on("error", (err) => {
      logger.error({ err, socketId: socket.id }, "[Socket] Socket error");
    });
  });

  logger.info("[Socket] Socket.io ready on path /api/socket.io (polling only)");
  return io;
}
