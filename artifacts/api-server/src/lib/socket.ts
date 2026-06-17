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
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
  });

  io.on("connection", (socket) => {
    logger.info({ socketId: socket.id }, "[Socket] Client connected");

    socket.on("user:join", ({ userId, name }: JoinPayload) => {
      // Remove any stale mapping for this userId
      userSocketMap.set(userId, socket.id);
      logger.info({ userId, name, socketId: socket.id }, "[Socket] User joined");
    });

    socket.on("message:send", (payload: SendPayload) => {
      const { toUserId, fromUserId, fromName, text, timestamp, msgId } = payload;
      const recipientSocketId = userSocketMap.get(toUserId);

      logger.info(
        { fromUserId, toUserId, msgId, recipientFound: !!recipientSocketId },
        "[Socket] Relaying message"
      );

      if (recipientSocketId) {
        io.to(recipientSocketId).emit("message:receive", {
          fromUserId,
          fromName,
          text,
          timestamp,
          msgId,
        });
        logger.info({ toUserId, msgId }, "[Socket] Message delivered to recipient");
      } else {
        logger.warn({ toUserId }, "[Socket] Recipient not connected — message not delivered");
        // Notify sender that delivery failed
        socket.emit("message:undelivered", { msgId, toUserId });
      }
    });

    socket.on("disconnect", (reason) => {
      for (const [userId, sid] of userSocketMap.entries()) {
        if (sid === socket.id) {
          userSocketMap.delete(userId);
          logger.info({ userId, reason }, "[Socket] User disconnected");
          break;
        }
      }
    });

    socket.on("error", (err) => {
      logger.error({ err, socketId: socket.id }, "[Socket] Socket error");
    });
  });

  logger.info("[Socket] Socket.io server initialised on path /api/socket.io");
  return io;
}
