import { Contact, Message } from "../types";

export const BOT_CONTACT: Contact = {
  id: "bot",
  name: "Support Bot 🤖",
  avatarColor: "bg-teal-500",
  isOnline: true,
  isBot: true,
};

export const initialMessages: Record<string, Message[]> = {
  bot: [
    {
      id: "bot_1",
      text: "Hello! I'm your Support Bot. How can I help you today?",
      senderId: "bot",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      status: "read",
    },
  ],
};
