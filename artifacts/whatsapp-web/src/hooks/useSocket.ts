import { useEffect, useRef, useCallback, useState } from "react";
import { io, Socket } from "socket.io-client";
import { Contact, Message } from "../types";

// ── Incoming types (from server) ─────────────────────────────────────────────

interface ServerUser {
  userId: string;
  name: string;
  avatarColor: string;
  online: boolean;
}

interface IncomingMessage {
  fromUserId: string;
  fromName: string;
  text: string;
  timestamp: string;
  msgId: string;
}

interface StoredMessage {
  msgId: string;
  fromUserId: string;
  fromName: string;
  toUserId: string;
  text: string;
  timestamp: string;
}

// ── Callback types ───────────────────────────────────────────────────────────

type OnReceive = (fromUserId: string, message: Message) => void;
type OnHistoryReceived = (contactId: string, messages: Message[]) => void;
type OnStatusChange = (connected: boolean) => void;

// ── Hook ─────────────────────────────────────────────────────────────────────

export function useSocket(
  userId: string,
  userName: string,
  userAvatarColor: string,
  onReceive: OnReceive,
  onHistoryReceived: OnHistoryReceived,
  onStatusChange?: OnStatusChange,
) {
  const socketRef = useRef<Socket | null>(null);

  // Server-authoritative contact list (everyone except self)
  const [contacts, setContacts] = useState<Contact[]>([]);
  // Set of userIds currently typing to me
  const [typingUsers, setTypingUsers] = useState<Set<string>>(new Set());

  // Stable refs so socket callbacks always call the latest version
  const onReceiveRef = useRef(onReceive);
  const onHistoryRef = useRef(onHistoryReceived);
  const onStatusRef = useRef(onStatusChange);
  useEffect(() => { onReceiveRef.current = onReceive; }, [onReceive]);
  useEffect(() => { onHistoryRef.current = onHistoryReceived; }, [onHistoryReceived]);
  useEffect(() => { onStatusRef.current = onStatusChange; }, [onStatusChange]);

  useEffect(() => {
    console.log("[Socket] Initialising connection…");

    const socket = io(window.location.origin, {
      path: "/api/socket.io",
      transports: ["polling"],   // polling only — reliable through Replit's reverse proxy
      upgrade: false,
      timeout: 10_000,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1_500,
      reconnectionDelayMax: 8_000,
    });
    socketRef.current = socket;

    // ── Connection events ────────────────────────────────────────

    socket.on("connect", () => {
      console.log(`[Socket] ✅ Connected  id=${socket.id}`);
      onStatusRef.current?.(true);
      // Announce ourselves — server registers and broadcasts user:list
      socket.emit("user:join", { userId, name: userName, avatarColor: userAvatarColor });
    });

    socket.on("connect_error", (err) => {
      console.error("[Socket] ❌ Connection error:", err.message);
      onStatusRef.current?.(false);
    });

    socket.on("disconnect", (reason) => {
      console.warn("[Socket] ⚠️ Disconnected:", reason);
      onStatusRef.current?.(false);
      if (reason === "io server disconnect") socket.connect();
    });

    socket.on("reconnect", (attempts) => {
      console.log(`[Socket] ♻️ Reconnected after ${attempts} attempt(s)`);
      onStatusRef.current?.(true);
      socket.emit("user:join", { userId, name: userName, avatarColor: userAvatarColor });
    });

    socket.on("reconnect_error", (err) => {
      console.error("[Socket] Reconnect error:", err.message);
    });

    // ── User list (authoritative roster from server) ──────────────

    socket.on("user:list", ({ users }: { users: ServerUser[] }) => {
      const others: Contact[] = users
        .filter(u => u.userId !== userId)
        .map(u => ({
          id: u.userId,
          name: u.name,
          avatarColor: u.avatarColor,
          isOnline: u.online,
          isBot: false,
        }));
      setContacts(others); // already sorted by server (online-first, then alpha)
    });

    // ── Messaging ────────────────────────────────────────────────

    socket.on("message:receive", (data: IncomingMessage) => {
      console.log(`[Socket] 📨 ${data.fromName}: ${data.text.slice(0, 50)}`);
      const message: Message = {
        id: data.msgId,
        text: data.text,
        senderId: data.fromUserId,
        timestamp: data.timestamp,
        status: "delivered",
      };
      onReceiveRef.current(data.fromUserId, message);
    });

    socket.on("messages:history", ({ contactId, messages: stored }: { contactId: string; messages: StoredMessage[] }) => {
      console.log(`[Socket] 📜 History for ${contactId}: ${stored.length} messages`);
      const msgs: Message[] = stored.map(m => ({
        id: m.msgId,
        text: m.text,
        senderId: m.fromUserId === userId ? "me" : m.fromUserId,
        timestamp: m.timestamp,
        status: (m.fromUserId === userId ? "sent" : "delivered") as Message["status"],
      }));
      onHistoryRef.current(contactId, msgs);
    });

    socket.on("message:delivered", ({ msgId }: { msgId: string }) => {
      console.log(`[Socket] ✓✓ Delivered: ${msgId}`);
    });

    socket.on("message:undelivered", ({ msgId, toUserId: to }: { msgId: string; toUserId: string }) => {
      console.warn(`[Socket] ⚠️ Stored (offline): ${msgId} → ${to}`);
    });

    // ── Typing ───────────────────────────────────────────────────

    socket.on("typing:start", ({ fromUserId }: { fromUserId: string }) => {
      setTypingUsers(prev => new Set([...prev, fromUserId]));
    });

    socket.on("typing:stop", ({ fromUserId }: { fromUserId: string }) => {
      setTypingUsers(prev => {
        const next = new Set(prev);
        next.delete(fromUserId);
        return next;
      });
    });

    // ── Cleanup ──────────────────────────────────────────────────

    return () => {
      console.log("[Socket] Cleanup — disconnecting");
      socket.disconnect();
      socketRef.current = null;
      onStatusRef.current?.(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, userName, userAvatarColor]);

  // ── Exported actions ─────────────────────────────────────────────────────

  const sendMessage = useCallback(
    (toUserId: string, toName: string, text: string, timestamp: string, msgId: string) => {
      const s = socketRef.current;
      if (!s?.connected) {
        console.warn("[Socket] Not connected — message dropped");
        return;
      }
      console.log(`[Socket] 📤 Sending to ${toName} (${toUserId}): ${text.slice(0, 50)}`);
      s.emit("message:send", { toUserId, toName, fromUserId: userId, fromName: userName, text, timestamp, msgId });
    },
    [userId, userName],
  );

  const requestHistory = useCallback(
    (contactId: string) => {
      console.log(`[Socket] Requesting history for ${contactId}`);
      socketRef.current?.emit("messages:history", { myUserId: userId, contactId });
    },
    [userId],
  );

  const sendTypingStart = useCallback(
    (toUserId: string) => {
      socketRef.current?.emit("typing:start", { toUserId, fromUserId: userId, fromName: userName });
    },
    [userId, userName],
  );

  const sendTypingStop = useCallback(
    (toUserId: string) => {
      socketRef.current?.emit("typing:stop", { toUserId, fromUserId: userId });
    },
    [userId],
  );

  return { contacts, typingUsers, sendMessage, requestHistory, sendTypingStart, sendTypingStop };
}
