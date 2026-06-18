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
  timestamp: string;
  sentAt: number;
}

interface JoinPayload   { userId: string; name: string; avatarColor: string; }
interface SendPayload   { toUserId: string; toName: string; fromUserId: string; fromName: string; text: string; timestamp: string; msgId: string; }
interface HistoryPayload { myUserId: string; contactId: string; }
interface TypingPayload  { toUserId: string; fromUserId: string; fromName: string; }

// ── Persistence ───────────────────────────────────────────────────────────────

const DATA_DIR      = join(process.cwd(), "data");
const MESSAGES_FILE = join(DATA_DIR, "messages.json");
const USERS_FILE    = join(DATA_DIR, "users.json");

function ensureDataDir() {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
}

function loadMessages(): Map<string, StoredMessage[]> {
  try {
    ensureDataDir();
    if (existsSync(MESSAGES_FILE)) {
      const data = JSON.parse(readFileSync(MESSAGES_FILE, "utf-8")) as Record<string, StoredMessage[]>;
      const map  = new Map(Object.entries(data));
      const n    = [...map.values()].reduce((s, v) => s + v.length, 0);
      logger.info({ conversations: map.size, messages: n }, "[Storage] Messages loaded");
      return map;
    }
  } catch (err) { logger.warn({ err }, "[Storage] Could not load messages.json"); }
  return new Map();
}

/** Load known users from disk. All start as offline — they come online via user:join. */
function loadUsers(): Map<string, UserInfo> {
  try {
    ensureDataDir();
    if (existsSync(USERS_FILE)) {
      const data = JSON.parse(readFileSync(USERS_FILE, "utf-8")) as Omit<UserInfo, "online" | "socketId">[];
      const map  = new Map<string, UserInfo>();
      for (const u of data) map.set(u.userId, { ...u, online: false, socketId: null });
      logger.info({ users: map.size }, "[Storage] User registry loaded");
      return map;
    }
  } catch (err) { logger.warn({ err }, "[Storage] Could not load users.json"); }
  return new Map();
}

let _saveTimer: ReturnType<typeof setTimeout> | undefined;

function scheduleSaveMessages() {
  clearTimeout(_saveTimer);
  _saveTimer = setTimeout(() => {
    try {
      ensureDataDir();
      writeFileSync(MESSAGES_FILE, JSON.stringify(Object.fromEntries(messageStore.entries())), "utf-8");
    } catch (err) { logger.error({ err }, "[Storage] Failed to write messages.json"); }
  }, 1_000);
}

function saveUsers() {
  try {
    ensureDataDir();
    const data = [...userRegistry.values()].map(({ userId, name, avatarColor }) => ({ userId, name, avatarColor }));
    writeFileSync(USERS_FILE, JSON.stringify(data), "utf-8");
  } catch (err) { logger.error({ err }, "[Storage] Failed to write users.json"); }
}

// ── In-memory stores (seeded from disk on startup) ────────────────────────────

const userRegistry = loadUsers();
const socketToUser = new Map<string, string>();   // socketId → userId
const messageStore = loadMessages();              // convId → StoredMessage[]
const MAX_MSGS     = 500;

// Grace-period timers: when a user disconnects, we wait this many ms before
// actually marking them offline. Handles frequent transport-error reconnects.
const offlineTimers = new Map<string, ReturnType<typeof setTimeout>>();
const OFFLINE_GRACE_MS = 8_000; // 8 seconds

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
  scheduleSaveMessages();
}

// ── Socket setup ──────────────────────────────────────────────────────────────

export function setupSocket(httpServer: HttpServer) {
  const io = new SocketIOServer(httpServer, {
    path: "/api/socket.io",
    transports: ["polling"],
    allowUpgrades: false,
    cors: { origin: "*", methods: ["GET", "POST", "OPTIONS"], credentials: false },
  });

  io.on("connection", (socket) => {
    logger.info({ socketId: socket.id }, "[Socket] Client connected");

    // ── user:join ────────────────────────────────────────────────
    socket.on("user:join", ({ userId, name, avatarColor }: JoinPayload) => {
      // Cancel any pending offline timer (user reconnected in time)
      const pendingTimer = offlineTimers.get(userId);
      if (pendingTimer) {
        clearTimeout(pendingTimer);
        offlineTimers.delete(userId);
        logger.info({ userId }, "[Socket] Cancelled offline grace timer — user reconnected");
      }

      // Evict stale session with the same display name (different tab / old session)
      for (const [uid, info] of userRegistry.entries()) {
        if (uid !== userId && info.name.toLowerCase() === name.toLowerCase()) {
          if (info.socketId) socketToUser.delete(info.socketId);
          // Also cancel their offline timer
          const t = offlineTimers.get(uid);
          if (t) { clearTimeout(t); offlineTimers.delete(uid); }
          userRegistry.delete(uid);
          logger.info({ evicted: uid }, "[Socket] Evicted stale same-name session");
        }
      }

      // Also clean up old socket mapping for this userId (reconnect case)
      const oldEntry = userRegistry.get(userId);
      if (oldEntry?.socketId && oldEntry.socketId !== socket.id) {
        socketToUser.delete(oldEntry.socketId);
      }

      // Register / update
      userRegistry.set(userId, { userId, name, avatarColor, online: true, socketId: socket.id });
      socketToUser.set(socket.id, userId);
      saveUsers();

      logger.info({ userId, name, total: userRegistry.size }, "[Socket] user:join — broadcasting user:list");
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
        logger.info({ msgId, toUserId }, "[Socket] Delivered to online recipient");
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

    // ── typing ───────────────────────────────────────────────────
    socket.on("typing:start", ({ toUserId, fromUserId, fromName }: TypingPayload) => {
      const rec = userRegistry.get(toUserId);
      if (rec?.online && rec.socketId) io.to(rec.socketId).emit("typing:start", { fromUserId, fromName });
    });

    socket.on("typing:stop", ({ toUserId, fromUserId }: Omit<TypingPayload, "fromName">) => {
      const rec = userRegistry.get(toUserId);
      if (rec?.online && rec.socketId) io.to(rec.socketId).emit("typing:stop", { fromUserId });
    });

    // ── disconnect ───────────────────────────────────────────────
    socket.on("disconnect", (reason) => {
      const userId = socketToUser.get(socket.id);
      if (!userId) return;

      const user = userRegistry.get(userId);
      if (user && user.socketId === socket.id) {
        // Null out the socket reference immediately but don't mark offline yet.
        // Give the client OFFLINE_GRACE_MS to reconnect (handles transport errors).
        user.socketId = null;
        logger.info({ userId, reason, grace: `${OFFLINE_GRACE_MS}ms` }, "[Socket] Disconnect — starting grace timer");

        const timer = setTimeout(() => {
          const u = userRegistry.get(userId);
          if (u && !u.socketId) {
            // User didn't reconnect within the grace period — mark truly offline
            u.online = false;
            io.emit("user:list", { users: getUserList() });
            logger.info({ userId }, "[Socket] User marked offline after grace period");
          }
          offlineTimers.delete(userId);
        }, OFFLINE_GRACE_MS);

        offlineTimers.set(userId, timer);
      }

      socketToUser.delete(socket.id);
    });

    socket.on("error", (err) => {
      logger.error({ err, socketId: socket.id }, "[Socket] Socket error");
    });
  });

  logger.info("[Socket] Ready — polling, persistent store, 8s offline grace period");
  return io;
}
