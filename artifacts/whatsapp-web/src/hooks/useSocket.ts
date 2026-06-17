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

export function useSocket(userId: string, userName: string, onReceive: OnReceive) {
  const socketRef = useRef<Socket | null>(null);
  // Keep the callback in a ref so the socket listener never goes stale
  const onReceiveRef = useRef<OnReceive>(onReceive);
  useEffect(() => { onReceiveRef.current = onReceive; }, [onReceive]);

  useEffect(() => {
    console.log("[Socket] Initialising connection…");

    const socket = io({
      path: "/api/socket.io",
      transports: ["websocket", "polling"],
      reconnectionAttempts: 10,
      reconnectionDelay: 1500,
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      console.log(`[Socket] Connected ✓  id=${socket.id}`);
      socket.emit("user:join", { userId, name: userName });
    });

    socket.on("connect_error", (err) => {
      console.error("[Socket] Connection error:", err.message);
    });

    socket.on("disconnect", (reason) => {
      console.warn("[Socket] Disconnected:", reason);
      if (reason === "io server disconnect") {
        // Server forced disconnect — try to reconnect manually
        socket.connect();
      }
    });

    socket.on("reconnect", (attempt) => {
      console.log(`[Socket] Reconnected after ${attempt} attempt(s)`);
      // Re-announce ourselves after reconnect
      socket.emit("user:join", { userId, name: userName });
    });

    socket.on("message:receive", (data: IncomingMessage) => {
      console.log(`[Socket] Message received from ${data.fromName} (${data.fromUserId}):`, data.text);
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
      console.warn(`[Socket] Message ${msgId} could not be delivered to ${toUserId} — recipient offline`);
    });

    return () => {
      console.log("[Socket] Disconnecting socket");
      socket.disconnect();
      socketRef.current = null;
    };
  // Only re-run when the user identity changes (new login)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, userName]);

  const sendMessage = useCallback(
    (toUserId: string, text: string, timestamp: string, msgId: string) => {
      const socket = socketRef.current;
      if (!socket?.connected) {
        console.warn("[Socket] Cannot send — not connected");
        return;
      }
      console.log(`[Socket] Sending message to ${toUserId}:`, text);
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
