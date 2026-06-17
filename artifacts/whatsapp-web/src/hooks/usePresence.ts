import { useState, useEffect, useRef } from "react";
import { Contact } from "../types";

const STORAGE_KEY = "wa_roster";
const CHANNEL_NAME = "wa_presence";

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

type PresenceMessage =
  | { type: "roster_update"; roster: RosterUser[] }
  | { type: "request_roster" }
  | { type: "ping" };

export function usePresence(myId: string, myName: string, myColor: string) {
  const [roster, setRoster] = useState<RosterUser[]>(() => readRoster());
  const channelRef = useRef<BroadcastChannel | null>(null);
  const myUser: RosterUser = { id: myId, name: myName, avatarColor: myColor };

  useEffect(() => {
    const channel = new BroadcastChannel(CHANNEL_NAME);
    channelRef.current = channel;

    // Register self
    const existing = readRoster();
    const withMe = existing.filter(u => u.id !== myId).concat(myUser);
    writeRoster(withMe);
    setRoster(withMe);

    // Announce to other tabs
    const msg: PresenceMessage = { type: "roster_update", roster: withMe };
    channel.postMessage(msg);

    channel.onmessage = (event: MessageEvent<PresenceMessage>) => {
      const data = event.data;
      if (data.type === "roster_update") {
        setRoster(data.roster);
      } else if (data.type === "request_roster") {
        // Another tab just opened — send them the current roster
        const current = readRoster();
        channel.postMessage({ type: "roster_update", roster: current } as PresenceMessage);
      }
    };

    // Handle tab close / page unload
    const handleUnload = () => {
      const updated = readRoster().filter(u => u.id !== myId);
      writeRoster(updated);
      channel.postMessage({ type: "roster_update", roster: updated } as PresenceMessage);
    };

    window.addEventListener("beforeunload", handleUnload);

    return () => {
      handleUnload();
      window.removeEventListener("beforeunload", handleUnload);
      channel.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myId]);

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
