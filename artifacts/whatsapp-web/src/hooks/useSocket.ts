import { useEffect, useRef, useCallback } from "react";
import { io, Socket } from "socket.io-client";
import { Message } from "../types";

interface IncomingMessage {
  fromUserId: string;
  fromName: string;
  text: string;
  timestamp: string;
  msgId: string;
}

type OnReceive = (fromUserId: string, message: Message) => void;
type OnStatusChange = (connected: boolean) => void;

export function useSocket(
  userId: string,
  userName: string,
  onReceive: OnReceive,
  onStatusChange?: OnStatusChange,
) {
  const socketRef = useRef<Socket | null>(null);
  const onReceiveRef = useRef<OnReceive>(onReceive);
  const onStatusRef = useRef<OnStatusChange | undefined>(onStatusChange);
  useEffect(() => { onReceiveRef.current = onReceive; }, [onReceive]);
  useEffect(() => { onStatusRef.current = onStatusChange; }, [onStatusChange]);

  useEffect(() => {
    console.log("[Socket] Initialising connection to /api/socket.io …");

    // Explicitly use the current origin so the Replit proxy can route /api correctly.
    // Force HTTP long-polling only — Replit's reverse proxy does not upgrade WebSocket
    // connections for backend service paths, so the WS transport silently fails.
    const socket = io(window.location.origin, {
      path: "/api/socket.io",
      transports: ["polling"],   // polling only — reliable through any HTTP proxy
      upgrade: false,            // never attempt WS upgrade
      timeout: 10_000,
      reconnectionAttempts: 20,
      reconnectionDelay: 2_000,
      reconnectionDelayMax: 10_000,
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      console.log(`[Socket] ✅ Connected  id=${socket.id}`);
      onStatusRef.current?.(true);
      socket.emit("user:join", { userId, name: userName });
      console.log(`[Socket] user:join emitted  userId=${userId}  name=${userName}`);
    });

    socket.on("connect_error", (err) => {
      console.error("[Socket] ❌ Connection error:", err.message, err.cause ?? "");
      onStatusRef.current?.(false);
    });

    socket.on("disconnect", (reason) => {
      console.warn("[Socket] ⚠️ Disconnected:", reason);
      onStatusRef.current?.(false);
      // "io server disconnect" means the server intentionally closed it — reconnect manually
      if (reason === "io server disconnect") socket.connect();
    });

    socket.on("reconnect", (n) => {
      console.log(`[Socket] ♻️ Reconnected after ${n} attempt(s)`);
      onStatusRef.current?.(true);
      socket.emit("user:join", { userId, name: userName });
    });

    socket.on("reconnect_error", (err) => {
      console.error("[Socket] Reconnect error:", err.message);
    });

    socket.on("reconnect_failed", () => {
      console.error("[Socket] ❌ All reconnect attempts exhausted");
    });

    socket.on("message:receive", (data: IncomingMessage) => {
      console.log(
        `[Socket] 📨 Message from ${data.fromName} (${data.fromUserId}):`,
        data.text.slice(0, 60),
      );
      const message: Message = {
        id: data.msgId,
        text: data.text,
        senderId: data.fromUserId,
        timestamp: data.timestamp,
        status: "delivered",
      };
      onReceiveRef.current(data.fromUserId, message);
    });

    socket.on("message:undelivered", ({ msgId, toUserId }: { msgId: string; toUserId: string }) => {
      console.warn(`[Socket] ⚠️ Message ${msgId} undelivered — ${toUserId} not connected`);
    });

    return () => {
      console.log("[Socket] Cleaning up — disconnecting");
      socket.disconnect();
      socketRef.current = null;
      onStatusRef.current?.(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, userName]);

  const sendMessage = useCallback(
    (toUserId: string, text: string, timestamp: string, msgId: string) => {
      const socket = socketRef.current;
      if (!socket?.connected) {
        console.warn("[Socket] ⚠️ send() called but socket is not connected — message dropped");
        return;
      }
      console.log(`[Socket] 📤 Sending to ${toUserId}:`, text.slice(0, 60));
      socket.emit("message:send", {
        toUserId,
        fromUserId: userId,
        fromName: userName,
        text,
        timestamp,
        msgId,
      });
    },
    [userId, userName],
  );

  return { sendMessage };
}
