import { useState, useContext, useEffect, useCallback } from "react";
import Sidebar from "../components/Sidebar";
import ChatArea from "../components/ChatArea";
import { BOT_CONTACT, initialMessages } from "../data/contacts";
import { Contact, Message, AuthContext } from "../types";
import { useSocket } from "../hooks/useSocket";

export default function MainApp() {
  const { user } = useContext(AuthContext);
  const [activeContactId, setActiveContactId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Record<string, Message[]>>(initialMessages);
  const [isMobileChatOpen, setIsMobileChatOpen] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);

  // ── Incoming real-time message ────────────────────────────────────────────
  const handleMessageReceived = useCallback(
    (fromUserId: string, message: Message) => {
      setMessages(prev => ({
        ...prev,
        [fromUserId]: [...(prev[fromUserId] ?? []), message],
      }));
    },
    [],
  );

  // ── Conversation history from server ──────────────────────────────────────
  // Replaces local state for that conversation with the server truth
  const handleHistoryReceived = useCallback(
    (contactId: string, msgs: Message[]) => {
      setMessages(prev => ({ ...prev, [contactId]: msgs }));
    },
    [],
  );

  // ── Socket ────────────────────────────────────────────────────────────────
  const {
    contacts: socketContacts,
    typingUsers,
    sendMessage: socketSend,
    requestHistory,
    sendTypingStart,
    sendTypingStop,
  } = useSocket(
    user!.id,
    user!.name,
    user!.avatarColor,
    handleMessageReceived,
    handleHistoryReceived,
    setSocketConnected,
  );

  // Support Bot is always pinned first; real users come from the server
  const contacts: Contact[] = [BOT_CONTACT, ...socketContacts];

  // Initialise an empty thread the first time a contact is seen
  useEffect(() => {
    socketContacts.forEach(c => {
      setMessages(prev => (prev[c.id] ? prev : { ...prev, [c.id]: [] }));
    });
  }, [socketContacts]);

  const activeContact = contacts.find(c => c.id === activeContactId) ?? null;

  // ── Actions ───────────────────────────────────────────────────────────────

  const handleSelectContact = (id: string) => {
    setActiveContactId(id);
    setIsMobileChatOpen(true);
    // Load conversation history from server (skip bot — handled locally)
    if (id !== "bot") requestHistory(id);
  };

  const handleSendMessage = (contactId: string, text: string) => {
    const msgId = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const timestamp = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    // Optimistic local update
    const outgoing: Message = { id: msgId, text, senderId: "me", timestamp, status: "sent" };
    setMessages(prev => ({
      ...prev,
      [contactId]: [...(prev[contactId] ?? []), outgoing],
    }));

    if (contactId !== "bot") {
      const contact = contacts.find(c => c.id === contactId);
      socketSend(contactId, contact?.name ?? contactId, text, timestamp, msgId);
    }
  };

  const handleBotReply = (contactId: string, replyMsg: Message) => {
    setMessages(prev => ({
      ...prev,
      [contactId]: [...(prev[contactId] ?? []), replyMsg],
    }));
  };

  const handleTypingChange = useCallback(
    (isTyping: boolean) => {
      if (!activeContactId || activeContactId === "bot") return;
      if (isTyping) sendTypingStart(activeContactId);
      else sendTypingStop(activeContactId);
    },
    [activeContactId, sendTypingStart, sendTypingStop],
  );

  // Whether the currently active contact is typing to us
  const contactIsTyping = activeContact
    ? !activeContact.isBot && typingUsers.has(activeContact.id)
    : false;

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
            messages={messages[activeContact.id] ?? []}
            onSendMessage={handleSendMessage}
            onBack={() => setIsMobileChatOpen(false)}
            onBotReply={handleBotReply}
            contactIsTyping={contactIsTyping}
            onTypingChange={handleTypingChange}
          />
        ) : (
          <EmptyState socketConnected={socketConnected} />
        )}
      </div>
    </div>
  );
}

function EmptyState({ socketConnected }: { socketConnected: boolean }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center bg-[#F0F2F5]">
      <div className="w-20 h-20 rounded-full bg-[#D9FDD3] flex items-center justify-center mb-5 shadow-sm">
        <svg viewBox="0 0 64 64" className="w-11 h-11 text-[#008069]" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="32" cy="32" r="26" />
          <path d="M20 28 Q32 16 44 28" />
          <path d="M20 36 Q32 48 44 36" />
        </svg>
      </div>
      <h2 className="text-[22px] font-light text-[#41525D] tracking-tight">HeyChat</h2>
      <p className="text-[#667781] mt-2 text-[13.5px] text-center max-w-[280px] leading-relaxed">
        Select a contact to start messaging.<br />Others appear the moment they sign in.
      </p>
      <div className={`mt-5 flex items-center gap-2 text-[12px] px-3.5 py-1.5 rounded-full font-medium transition-all
        ${socketConnected ? "bg-[#D9FDD3] text-[#008069]" : "bg-gray-100 text-gray-400"}`}>
        <div className={`w-2 h-2 rounded-full ${socketConnected ? "bg-[#25D366] animate-pulse" : "bg-gray-400"}`} />
        {socketConnected ? "Live connection active" : "Connecting…"}
      </div>
    </div>
  );
}
