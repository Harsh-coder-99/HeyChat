import { Server as SocketIOServer } from "socket.io";
import type { Server as HttpServer } from "http";
import { logger } from "./logger";

// ── Types ────────────────────────────────────────────────────────────────────

interface UserInfo {
  userId: string;
  name: string;
  avatarColor: string;
  online: boolean;
  socketId: string | null;
}

interface StoredMessage {
  msgId: string;
  fromUserId: string;
  fromName: string;
  toUserId: string;
  text: string;
  timestamp: string;
  sentAt: number;
}

interface JoinPayload {
  userId: string;
  name: string;
  avatarColor: string;
}

interface SendPayload {
  toUserId: string;
  fromUserId: string;
  fromName: string;
  text: string;
  timestamp: string;
  msgId: string;
}

interface HistoryPayload {
  myUserId: string;
  contactId: string;
}

interface TypingPayload {
  toUserId: string;
  fromUserId: string;
  fromName: string;
}

// ── In-memory stores ─────────────────────────────────────────────────────────
// userId → UserInfo (persists across reconnects; online flag toggled on dis/connect)
const userRegistry = new Map<string, UserInfo>();
// socketId → userId (for fast disconnect lookup)
const socketToUser = new Map<string, string>();
// conversationId ("ua:ub" sorted) → messages (capped)
const messageStore = new Map<string, StoredMessage[]>();
const MAX_MSGS = 200;

// ── Helpers ──────────────────────────────────────────────────────────────────

function convId(a: string, b: string): string {
  return [a, b].sort().join(":");
}

function getUserList(): Omit<UserInfo, "socketId">[] {
  return [...userRegistry.values()]
    .map(({ userId, name, avatarColor, online }) => ({ userId, name, avatarColor, online }))
    .sort((a, b) => {
      if (a.online !== b.online) return a.online ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
}

function storeMessage(msg: StoredMessage) {
  const key = convId(msg.fromUserId, msg.toUserId);
  const msgs = messageStore.get(key) ?? [];
  if (msgs.some(m => m.msgId === msg.msgId)) return; // deduplicate
  messageStore.set(key, [...msgs, msg].slice(-MAX_MSGS));
}

// ── Setup ────────────────────────────────────────────────────────────────────

export function setupSocket(httpServer: HttpServer) {
  const io = new SocketIOServer(httpServer, {
    path: "/api/socket.io",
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

    // ── user:join ──────────────────────────────────────────────
    socket.on("user:join", ({ userId, name, avatarColor }: JoinPayload) => {
      // Evict any stale registry entry with the same display name but different session
      for (const [uid, info] of userRegistry.entries()) {
        if (uid !== userId && info.name.toLowerCase() === name.toLowerCase()) {
          if (info.socketId) socketToUser.delete(info.socketId);
          userRegistry.delete(uid);
          logger.info({ evicted: uid }, "[Socket] Evicted stale same-name session");
        }
      }

      // Register (or update on reconnect)
      userRegistry.set(userId, { userId, name, avatarColor, online: true, socketId: socket.id });
      socketToUser.set(socket.id, userId);

      logger.info(
        { userId, name, socketId: socket.id, totalUsers: userRegistry.size },
        "[Socket] user:join — broadcasting user:list",
      );

      // Push updated user list to EVERY connected client
      io.emit("user:list", { users: getUserList() });
    });

    // ── user:list (on-demand pull) ─────────────────────────────
    socket.on("user:list", () => {
      socket.emit("user:list", { users: getUserList() });
    });

    // ── message:send ───────────────────────────────────────────
    socket.on("message:send", (payload: SendPayload) => {
      const { toUserId, fromUserId, fromName, text, timestamp, msgId } = payload;

      // Persist
      storeMessage({ msgId, fromUserId, fromName, toUserId, text, timestamp, sentAt: Date.now() });

      const recipient = userRegistry.get(toUserId);
      logger.info(
        { fromUserId, toUserId, msgId, recipientOnline: !!recipient?.online },
        "[Socket] message:send",
      );

      if (recipient?.online && recipient.socketId) {
        io.to(recipient.socketId).emit("message:receive", {
          fromUserId,
          fromName,
          text,
          timestamp,
          msgId,
        });
        // ACK to sender
        socket.emit("message:delivered", { msgId });
        logger.info({ msgId, toUserId }, "[Socket] message:receive delivered");
      } else {
        socket.emit("message:undelivered", { msgId, toUserId });
        logger.warn({ msgId, toUserId }, "[Socket] Recipient offline — stored for history");
      }
    });

    // ── messages:history ───────────────────────────────────────
    socket.on("messages:history", ({ myUserId, contactId }: HistoryPayload) => {
      const key = convId(myUserId, contactId);
      const msgs = messageStore.get(key) ?? [];
      logger.info({ myUserId, contactId, count: msgs.length }, "[Socket] messages:history");
      socket.emit("messages:history", { contactId, messages: msgs });
    });

    // ── typing:start ───────────────────────────────────────────
    socket.on("typing:start", ({ toUserId, fromUserId, fromName }: TypingPayload) => {
      const rec = userRegistry.get(toUserId);
      if (rec?.online && rec.socketId) {
        io.to(rec.socketId).emit("typing:start", { fromUserId, fromName });
      }
    });

    // ── typing:stop ────────────────────────────────────────────
    socket.on("typing:stop", ({ toUserId, fromUserId }: Omit<TypingPayload, "fromName">) => {
      const rec = userRegistry.get(toUserId);
      if (rec?.online && rec.socketId) {
        io.to(rec.socketId).emit("typing:stop", { fromUserId });
      }
    });

    // ── disconnect ─────────────────────────────────────────────
    socket.on("disconnect", (reason) => {
      const userId = socketToUser.get(socket.id);
      if (userId) {
        const user = userRegistry.get(userId);
        if (user && user.socketId === socket.id) {
          user.online = false;
          user.socketId = null;
        }
        socketToUser.delete(socket.id);
        logger.info({ userId, reason, remaining: socketToUser.size }, "[Socket] User disconnected");
        io.emit("user:list", { users: getUserList() });
      }
    });

    socket.on("error", (err) => {
      logger.error({ err, socketId: socket.id }, "[Socket] Socket error");
    });
  });

  logger.info("[Socket] Socket.io ready — polling only, with user registry + message store");
  return io;
}
