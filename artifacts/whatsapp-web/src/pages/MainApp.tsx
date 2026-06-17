import { useState, useContext, useEffect, useRef, useCallback } from "react";
import Sidebar from "../components/Sidebar";
import ChatArea from "../components/ChatArea";
import { BOT_CONTACT, initialMessages } from "../data/contacts";
import { Contact, Message, AuthContext } from "../types";
import { usePresence } from "../hooks/usePresence";
import { useSocket } from "../hooks/useSocket";

export default function MainApp() {
  const { user } = useContext(AuthContext);
  const [activeContactId, setActiveContactId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Record<string, Message[]>>(initialMessages);
  const [isMobileChatOpen, setIsMobileChatOpen] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);

  // ── Presence ──────────────────────────────────────────────────────────
  const { contacts: presenceContacts } = usePresence(
    user!.id,
    user!.name,
    user!.avatarColor,
  );
  const contacts: Contact[] = [BOT_CONTACT, ...presenceContacts];

  // Initialise an empty thread when a new user joins
  const seenIds = useRef<Set<string>>(new Set(["bot"]));
  useEffect(() => {
    presenceContacts.forEach((c) => {
      if (!seenIds.current.has(c.id)) {
        seenIds.current.add(c.id);
        setMessages((prev) => prev[c.id] ? prev : { ...prev, [c.id]: [] });
      }
    });
  }, [presenceContacts]);

  // ── Incoming message handler ───────────────────────────────────────────
  const handleMessageReceived = useCallback(
    (fromUserId: string, message: Message) => {
      setMessages((prev) => ({
        ...prev,
        [fromUserId]: [...(prev[fromUserId] || []), message],
      }));
    },
    [],
  );

  // ── Socket ────────────────────────────────────────────────────────────
  const { sendMessage: socketSend } = useSocket(
    user!.id,
    user!.name,
    handleMessageReceived,
    setSocketConnected,
  );

  const activeContact = contacts.find((c) => c.id === activeContactId) ?? null;

  const handleSelectContact = (id: string) => {
    setActiveContactId(id);
    setIsMobileChatOpen(true);
  };

  const handleSendMessage = (contactId: string, text: string) => {
    const msgId = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const timestamp = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    // Optimistic local update
    const newMsg: Message = { id: msgId, text, senderId: "me", timestamp, status: "sent" };
    setMessages((prev) => ({
      ...prev,
      [contactId]: [...(prev[contactId] || []), newMsg],
    }));

    // Relay via socket (skip bot — it replies locally)
    if (contactId !== "bot") {
      socketSend(contactId, text, timestamp, msgId);
    }
  };

  const handleBotReply = (contactId: string, replyMsg: Message) => {
    setMessages((prev) => ({
      ...prev,
      [contactId]: [...(prev[contactId] || []), replyMsg],
    }));
  };

  return (
    <div className="flex h-screen w-full bg-[#F0F2F5] overflow-hidden">
      {/* Sidebar */}
      <div className={`w-full md:w-[35%] h-full border-r border-[#E9EDEF] bg-white ${isMobileChatOpen ? "hidden md:block" : "block"}`}>
        <Sidebar
          contacts={contacts}
          messages={messages}
          activeContactId={activeContactId}
          onSelectContact={handleSelectContact}
          socketConnected={socketConnected}
        />
      </div>

      {/* Chat pane */}
      <div className={`w-full md:w-[65%] h-full ${!isMobileChatOpen ? "hidden md:flex" : "flex"} flex-col`}>
        {activeContact ? (
          <ChatArea
            contact={activeContact}
            messages={messages[activeContact.id] || []}
            onSendMessage={handleSendMessage}
            onBack={() => setIsMobileChatOpen(false)}
            onBotReply={handleBotReply}
          />
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center bg-[#F0F2F5]">
            <div className="w-16 h-16 rounded-full bg-[#D9FDD3] flex items-center justify-center mb-4">
              <svg viewBox="0 0 64 64" className="w-10 h-10 text-[#128C7E]" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="32" cy="32" r="28" />
                <path d="M20 32 Q32 20 44 32 Q32 44 20 32" />
              </svg>
            </div>
            <h2 className="text-2xl font-light text-[#41525D]">WhatsApp Web</h2>
            <p className="text-[#667781] mt-2 text-sm text-center max-w-xs leading-relaxed">
              Select a chat to start messaging. Other users appear as they log in.
            </p>
            <div className={`mt-4 flex items-center gap-2 text-xs px-3 py-1.5 rounded-full ${socketConnected ? "bg-[#D9FDD3] text-[#128C7E]" : "bg-gray-100 text-gray-400"}`}>
              <div className={`w-2 h-2 rounded-full ${socketConnected ? "bg-[#25D366]" : "bg-gray-400"}`} />
              {socketConnected ? "Live connection active" : "Connecting…"}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
