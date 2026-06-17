import { createContext } from "react";

export interface Contact {
  id: string;
  name: string;
  avatarColor: string;
  isOnline: boolean;
  lastSeen?: string;
  isBot?: boolean;
}

export interface Message {
  id: string;
  text: string;
  senderId: string;
  timestamp: string;
  status: "sent" | "delivered" | "read";
}

export interface ChatPreview {
  contact: Contact;
  lastMessage: Message;
  unreadCount: number;
}

export interface AuthUser {
  name: string;
  id: string;
  avatarColor: string;
}

export const AuthContext = createContext<{
  user: AuthUser | null;
  setUser: (user: AuthUser | null) => void;
}>({
  user: null,
  setUser: () => {},
});
