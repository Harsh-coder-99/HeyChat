import { Server as SocketIOServer } from "socket.io";
import type { Server as HttpServer } from "http";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { logger } from "./logger";

// ── Types ─────────────────────────────────────────────────────────────────────

interface UserInfo {
  userId: string;
  name: string;
  avatarColor: string;
  online: boolean;
  socketId: string | null;
}

export interface StoredMessage {
  msgId: string;
  fromUserId: string;
  fromName: string;
  toUserId: string;
  toName: string;
  text: string;
  timestamp: string;  // human-readable "HH:MM"
  sentAt: number;     // epoch ms — used for ordering
}

interface JoinPayload {
  userId: string;
  name: string;
  avatarColor: string;
}

interface SendPayload {
  toUserId: string;
  toName: string;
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

// ── Persistence ───────────────────────────────────────────────────────────────

const DATA_DIR = join(process.cwd(), "data");
const MESSAGES_FILE = join(DATA_DIR, "messages.json");
const USERS_FILE    = join(DATA_DIR, "users.json");

function ensureDataDir() {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
}

/** Load message store from disk.  Returns empty Map on missing / corrupt file. */
function loadMessages(): Map<string, StoredMessage[]> {
  try {
    ensureDataDir();
    if (existsSync(MESSAGES_FILE)) {
      const raw  = readFileSync(MESSAGES_FILE, "utf-8");
      const data = JSON.parse(raw) as Record<string, StoredMessage[]>;
      const map  = new Map(Object.entries(data));
      const total = [...map.values()].reduce((s, v) => s + v.length, 0);
      logger.info({ conversations: map.size, messages: total }, "[Storage] Message history loaded from disk");
      return map;
    }
  } catch (err) {
    logger.warn({ err }, "[Storage] Could not load messages.json — starting with empty store");
  }
  return new Map();
}

/** Load known-user registry from disk (online = false for all; they re-join on connect). */
function loadUsers(): Map<string, UserInfo> {
  try {
    ensureDataDir();
    if (existsSync(USERS_FILE)) {
      const raw  = readFileSync(USERS_FILE, "utf-8");
      const data = JSON.parse(raw) as Omit<UserInfo, "online" | "socketId">[];
      const map  = new Map<string, UserInfo>();
      for (const u of data) {
        map.set(u.userId, { ...u, online: false, socketId: null });
      }
      logger.info({ users: map.size }, "[Storage] User registry loaded from disk");
      return map;
    }
  } catch (err) {
    logger.warn({ err }, "[Storage] Could not load users.json — starting with empty registry");
  }
  return new Map();
}

let _msgSaveTimer: ReturnType<typeof setTimeout> | undefined;

/** Debounce disk writes — max one write per second under heavy load. */
function scheduleSaveMessages() {
  clearTimeout(_msgSaveTimer);
  _msgSaveTimer = setTimeout(() => {
    try {
      ensureDataDir();
      const data = Object.fromEntries(messageStore.entries());
      writeFileSync(MESSAGES_FILE, JSON.stringify(data), "utf-8");
    } catch (err) {
      logger.error({ err }, "[Storage] Failed to write messages.json");
    }
  }, 1_000);
}

function saveUsers() {
  try {
    ensureDataDir();
    const data = [...userRegistry.values()].map(
      ({ userId, name, avatarColor }) => ({ userId, name, avatarColor }),
    );
    writeFileSync(USERS_FILE, JSON.stringify(data), "utf-8");
  } catch (err) {
    logger.error({ err }, "[Storage] Failed to write users.json");
  }
}

// ── In-memory stores (seeded from disk) ──────────────────────────────────────

const userRegistry  = loadUsers();                // userId → UserInfo
const socketToUser  = new Map<string, string>();  // socketId → userId
const messageStore  = loadMessages();             // convId → StoredMessage[]
const MAX_MSGS      = 500;

// ── Helpers ───────────────────────────────────────────────────────────────────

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
  const key  = convId(msg.fromUserId, msg.toUserId);
  const msgs = messageStore.get(key) ?? [];
  if (msgs.some(m => m.msgId === msg.msgId)) return; // idempotent
  messageStore.set(key, [...msgs, msg].slice(-MAX_MSGS));
  scheduleSaveMessages(); // async disk write
}

// ── Socket setup ──────────────────────────────────────────────────────────────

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

    // ── user:join ────────────────────────────────────────────────
    socket.on("user:join", ({ userId, name, avatarColor }: JoinPayload) => {
      // Evict any stale entry with the same display name (different session id)
      for (const [uid, info] of userRegistry.entries()) {
        if (uid !== userId && info.name.toLowerCase() === name.toLowerCase()) {
          if (info.socketId) socketToUser.delete(info.socketId);
          userRegistry.delete(uid);
          logger.info({ evicted: uid }, "[Socket] Evicted stale same-name session");
        }
      }

      userRegistry.set(userId, { userId, name, avatarColor, online: true, socketId: socket.id });
      socketToUser.set(socket.id, userId);
      saveUsers(); // persist new user immediately

      logger.info({ userId, name, total: userRegistry.size }, "[Socket] user:join");
      io.emit("user:list", { users: getUserList() });
    });

    // ── user:list (on-demand pull) ───────────────────────────────
    socket.on("user:list", () => {
      socket.emit("user:list", { users: getUserList() });
    });

    // ── message:send ─────────────────────────────────────────────
    socket.on("message:send", (payload: SendPayload) => {
      const { toUserId, toName, fromUserId, fromName, text, timestamp, msgId } = payload;

      storeMessage({ msgId, fromUserId, fromName, toUserId, toName, text, timestamp, sentAt: Date.now() });

      const recipient = userRegistry.get(toUserId);
      logger.info({ fromUserId, toUserId, msgId, online: !!recipient?.online }, "[Socket] message:send");

      if (recipient?.online && recipient.socketId) {
        io.to(recipient.socketId).emit("message:receive", { fromUserId, fromName, text, timestamp, msgId });
        socket.emit("message:delivered", { msgId });
      } else {
        socket.emit("message:undelivered", { msgId, toUserId });
        logger.warn({ msgId, toUserId }, "[Socket] Recipient offline — queued in history");
      }
    });

    // ── messages:history ─────────────────────────────────────────
    socket.on("messages:history", ({ myUserId, contactId }: HistoryPayload) => {
      const key  = convId(myUserId, contactId);
      const msgs = messageStore.get(key) ?? [];
      logger.info({ myUserId, contactId, count: msgs.length }, "[Socket] messages:history");
      socket.emit("messages:history", { contactId, messages: msgs });
    });

    // ── typing:start ─────────────────────────────────────────────
    socket.on("typing:start", ({ toUserId, fromUserId, fromName }: TypingPayload) => {
      const rec = userRegistry.get(toUserId);
      if (rec?.online && rec.socketId) {
        io.to(rec.socketId).emit("typing:start", { fromUserId, fromName });
      }
    });

    // ── typing:stop ──────────────────────────────────────────────
    socket.on("typing:stop", ({ toUserId, fromUserId }: Omit<TypingPayload, "fromName">) => {
      const rec = userRegistry.get(toUserId);
      if (rec?.online && rec.socketId) {
        io.to(rec.socketId).emit("typing:stop", { fromUserId });
      }
    });

    // ── disconnect ───────────────────────────────────────────────
    socket.on("disconnect", (reason) => {
      const userId = socketToUser.get(socket.id);
      if (userId) {
        const user = userRegistry.get(userId);
        if (user && user.socketId === socket.id) {
          user.online  = false;
          user.socketId = null;
        }
        socketToUser.delete(socket.id);
        logger.info({ userId, reason }, "[Socket] User disconnected");
        io.emit("user:list", { users: getUserList() });
        // No need to save users — online flag is runtime-only
      }
    });

    socket.on("error", (err) => {
      logger.error({ err, socketId: socket.id }, "[Socket] Socket error");
    });
  });

  logger.info("[Socket] Ready — polling transport, persistent message store, user registry");
  return io;
}
