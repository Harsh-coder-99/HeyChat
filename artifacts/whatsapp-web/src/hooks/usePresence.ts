import { useState, useEffect, useRef } from "react";
import { Contact } from "../types";

const STORAGE_KEY = "wa_roster";
const CHANNEL_NAME = "wa_presence";
// Entries older than 90 minutes are considered stale from crashed/closed sessions
const STALE_TTL_MS = 90 * 60 * 1000;

const AVATAR_COLORS = [
  "bg-red-400", "bg-blue-400", "bg-orange-400", "bg-green-500",
  "bg-purple-500", "bg-yellow-500", "bg-pink-500", "bg-indigo-500",
  "bg-teal-400", "bg-cyan-500", "bg-rose-400", "bg-emerald-500",
  "bg-violet-500", "bg-fuchsia-500", "bg-lime-500", "bg-sky-500",
  "bg-amber-500", "bg-orange-600", "bg-blue-600", "bg-green-600",
];

export function getAvatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

export interface RosterUser {
  id: string;
  name: string;
  avatarColor: string;
  joinedAt: number; // unix ms — used to expire orphaned entries
}

function readRoster(): RosterUser[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function writeRoster(roster: RosterUser[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(roster));
}

/** Remove entries that are older than STALE_TTL_MS and have no active heartbeat */
function pruneStale(roster: RosterUser[]): RosterUser[] {
  const now = Date.now();
  return roster.filter(u => now - u.joinedAt < STALE_TTL_MS);
}

type PresenceMessage =
  | { type: "roster_update"; roster: RosterUser[] }
  | { type: "heartbeat"; userId: string }
  | { type: "request_roster" };

export function usePresence(myId: string, myName: string, myColor: string) {
  const myUser: RosterUser = { id: myId, name: myName, avatarColor: myColor, joinedAt: Date.now() };
  const [roster, setRoster] = useState<RosterUser[]>([]);
  const channelRef = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    const channel = new BroadcastChannel(CHANNEL_NAME);
    channelRef.current = channel;

    // Build clean roster:
    // 1. Prune stale (crashed) sessions
    // 2. Remove any entry with the same ID (our own old entry)
    // 3. Remove any entry with the same name (old session of same person)
    // 4. Add ourselves fresh
    const existing = pruneStale(readRoster());
    const clean = existing.filter(
      u => u.id !== myId && u.name.toLowerCase() !== myName.toLowerCase()
    );
    const withMe = [...clean, myUser];
    writeRoster(withMe);
    setRoster(withMe);

    // Tell everyone we joined
    channel.postMessage({ type: "roster_update", roster: withMe } as PresenceMessage);

    channel.onmessage = (event: MessageEvent<PresenceMessage>) => {
      const data = event.data;
      if (data.type === "roster_update") {
        // Refresh our joinedAt when we receive an update that includes us, 
        // so we don't get pruned by others
        const refreshed = data.roster.map(u =>
          u.id === myId ? { ...u, joinedAt: Date.now() } : u
        );
        writeRoster(refreshed);
        setRoster(refreshed);
      } else if (data.type === "request_roster") {
        const current = readRoster();
        channel.postMessage({ type: "roster_update", roster: current } as PresenceMessage);
      } else if (data.type === "heartbeat") {
        // Another tab is still alive — refresh their joinedAt
        const current = readRoster();
        const refreshed = current.map(u =>
          u.id === data.userId ? { ...u, joinedAt: Date.now() } : u
        );
        writeRoster(refreshed);
        setRoster(refreshed);
      }
    };

    // Heartbeat: keep our entry fresh every 30s so others don't prune us
    const heartbeat = setInterval(() => {
      const current = readRoster();
      const refreshed = current.map(u =>
        u.id === myId ? { ...u, joinedAt: Date.now() } : u
      );
      writeRoster(refreshed);
      channel.postMessage({ type: "heartbeat", userId: myId } as PresenceMessage);
    }, 30_000);

    // Cleanup on tab close / component unmount
    const handleUnload = () => {
      const updated = readRoster().filter(u => u.id !== myId);
      writeRoster(updated);
      channel.postMessage({ type: "roster_update", roster: updated } as PresenceMessage);
    };

    window.addEventListener("beforeunload", handleUnload);

    return () => {
      handleUnload();
      clearInterval(heartbeat);
      window.removeEventListener("beforeunload", handleUnload);
      channel.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myId]);

  // Contacts = everyone except ourselves
  const contacts: Contact[] = roster
    .filter(u => u.id !== myId)
    .map(u => ({
      id: u.id,
      name: u.name,
      avatarColor: u.avatarColor,
      isOnline: true,
    }));

  return { contacts, roster };
}
