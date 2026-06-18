import { useState, useRef, useEffect, useContext } from "react";
import {
  Search, MoreVertical, Paperclip, Smile, Send, Mic, ArrowLeft, Check, CheckCheck,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Contact, Message, AuthContext } from "../types";

const EMOJI_LIST = [
  "😀","😂","😍","🥰","😎","🤔","😅","😭","🥺","😡","🤯","😴",
  "👍","👎","👏","🙌","🤝","👋","🙏","❤️","💔","🔥","✨","🎉",
  "🎊","💯","🚀","⭐","🌟","💪","🤙","✌️","🫡","🫶","😇","🤩",
];

const BOT_REPLIES = [
  (name: string) =>
    `Hey ${name}! 👋 Welcome to HeyChat.\n\nTo chat with another person:\n• Open this app in a second browser tab\n• Sign in with a different name\n• You'll see each other in the sidebar instantly\n• Click a name → start chatting in real time!\n\nNeed more help? Just ask! 🚀`,
  (name: string) =>
    `Hi ${name}! 😊 Quick troubleshooting tips:\n\n• Refresh: Ctrl+Shift+R (Win) / Cmd+Shift+R (Mac)\n• Check your network connection\n• Try a different browser or incognito mode\n• Clear browser cache if connection seems stale\n\nThe teal "Live" dot in the header = server connected. If it shows "Connecting…", wait a moment and it should reconnect automatically. 🔧`,
  (name: string) =>
    `${name}, HeyChat features at a glance:\n\n✅ Real-time messaging via Socket.io\n✅ Automatic user discovery (no contacts to add!)\n✅ Online/offline status indicators\n✅ Typing indicators\n✅ Message history loaded on open\n✅ End-to-end session security\n\nAnything specific you'd like help with?`,
  (name: string) =>
    `Got your message, ${name}! ✅\n\nFun fact: HeyChat uses HTTP long-polling to deliver messages reliably even through strict network proxies. Your messages are stored server-side so they're available when a recipient comes online.\n\nSend me another message to keep the conversation going! 💬`,
];
let botIdx = 0;
function nextBotReply(name: string) { return BOT_REPLIES[botIdx++ % BOT_REPLIES.length](name); }

export default function ChatArea({
  contact,
  messages,
  onSendMessage,
  onBack,
  onBotReply,
  contactIsTyping = false,
  onTypingChange,
}: {
  contact: Contact;
  messages: Message[];
  onSendMessage: (id: string, text: string) => void;
  onBack: () => void;
  onBotReply: (id: string, msg: Message) => void;
  contactIsTyping?: boolean;
  onTypingChange?: (typing: boolean) => void;
}) {
  const { user } = useContext(AuthContext);
  const [inputText, setInputText] = useState("");
  const [isBotTyping, setIsBotTyping] = useState(false);
  const [showEmoji, setShowEmoji] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const emojiRef = useRef<HTMLDivElement>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Combined typing indicator: bot simulation OR remote user typing
  const showTyping = contact.isBot ? isBotTyping : contactIsTyping;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, showTyping]);

  // Close emoji picker on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (emojiRef.current && !emojiRef.current.contains(e.target as Node)) {
        setShowEmoji(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Reset typing timer on contact change
  useEffect(() => {
    return () => {
      clearTimeout(typingTimerRef.current);
    };
  }, [contact.id]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputText(e.target.value);
    if (!contact.isBot && onTypingChange) {
      onTypingChange(true);
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = setTimeout(() => onTypingChange(false), 2000);
    }
  };

  const handleSend = () => {
    const text = inputText.trim();
    if (!text) return;
    onSendMessage(contact.id, text);
    setInputText("");
    setShowEmoji(false);
    // Stop typing indicator
    clearTimeout(typingTimerRef.current);
    if (!contact.isBot) onTypingChange?.(false);

    if (contact.isBot) {
      setIsBotTyping(true);
      setTimeout(() => {
        setIsBotTyping(false);
        onBotReply(contact.id, {
          id: `bot_${Date.now()}`,
          text: nextBotReply(user?.name ?? "there"),
          senderId: contact.id,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          status: "read",
        });
      }, 1500);
    }
  };

  const appendEmoji = (emoji: string) => {
    setInputText(prev => prev + emoji);
    inputRef.current?.focus();
  };

  return (
    <div
      className="flex flex-col h-full relative overflow-hidden"
      style={{
        backgroundColor: "#EFE7DD",
        backgroundImage:
          "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80'%3E%3Cg fill='none' stroke='%23C8B9A8' stroke-width='0.6' stroke-opacity='0.55'%3E%3Crect x='5' y='5' width='12' height='12' rx='2'/%3E%3Crect x='63' y='5' width='12' height='12' rx='2'/%3E%3Crect x='5' y='63' width='12' height='12' rx='2'/%3E%3Crect x='63' y='63' width='12' height='12' rx='2'/%3E%3Crect x='34' y='34' width='12' height='12' rx='2'/%3E%3Ccircle cx='40' cy='11' r='4'/%3E%3Ccircle cx='40' cy='69' r='4'/%3E%3Ccircle cx='11' cy='40' r='4'/%3E%3Ccircle cx='69' cy='40' r='4'/%3E%3Cline x1='17' y1='11' x2='36' y2='11'/%3E%3Cline x1='44' y1='11' x2='63' y2='11'/%3E%3Cline x1='17' y1='69' x2='36' y2='69'/%3E%3Cline x1='44' y1='69' x2='63' y2='69'/%3E%3Cline x1='11' y1='17' x2='11' y2='36'/%3E%3Cline x1='11' y1='44' x2='11' y2='63'/%3E%3Cline x1='69' y1='17' x2='69' y2='36'/%3E%3Cline x1='69' y1='44' x2='69' y2='63'/%3E%3C/g%3E%3C/svg%3E\")",
      }}
    >
      {/* ── Chat Header ────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-[#F0F2F5] border-b border-[#E9EDEF] z-10 flex-shrink-0">
        <div className="flex items-center gap-3">
          <button
            className="md:hidden p-1 rounded-full hover:bg-black/5 text-[#54656F] transition-colors mr-1"
            onClick={onBack}
            data-testid="button-back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold text-sm flex-shrink-0 shadow-sm ${contact.avatarColor}`}>
            {contact.name.charAt(0).toUpperCase()}
          </div>
          <div className="leading-tight">
            <h2 className="text-[15px] font-semibold text-[#111B21] leading-tight">{contact.name}</h2>
            <p className={`text-[12.5px] leading-tight transition-colors ${showTyping ? "text-[#008069] font-medium" : "text-[#667781]"}`}>
              {showTyping
                ? "typing…"
                : contact.isOnline
                ? "online"
                : "last seen recently"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 text-[#54656F]">
          <button className="p-2 rounded-full hover:bg-black/5 transition-colors">
            <Search className="w-[18px] h-[18px]" />
          </button>
          <button className="p-2 rounded-full hover:bg-black/5 transition-colors">
            <MoreVertical className="w-[18px] h-[18px]" />
          </button>
        </div>
      </div>

      {/* ── Messages ─────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto px-[6%] py-4 flex flex-col gap-[2px]">
        <AnimatePresence initial={false}>
          {messages.map((msg) => {
            const isMe = msg.senderId === "me";
            return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
                className={`flex ${isMe ? "justify-end" : "justify-start"} mb-[2px]`}
              >
                <div
                  className={`relative max-w-[65%] min-w-[80px] px-[9px] pt-[6px] pb-[8px]
                    shadow-[0_1px_0.5px_rgba(11,20,26,0.13)]
                    ${isMe ? "bg-[#D9FDD3] bubble-sent ml-[10%]" : "bg-white bubble-received mr-[10%]"}`}
                >
                  <p className="text-[14.2px] text-[#111B21] leading-[19px] whitespace-pre-wrap break-words pr-[46px]">
                    {msg.text}
                  </p>
                  <div className="absolute bottom-[5px] right-[8px] flex items-center gap-[3px]">
                    <span className="text-[11px] text-[#667781] leading-none whitespace-nowrap">{msg.timestamp}</span>
                    {isMe && (
                      msg.status === "sent"
                        ? <Check className="w-[14px] h-[14px] text-[#667781] flex-shrink-0" />
                        : <CheckCheck className={`w-[14px] h-[14px] flex-shrink-0 ${msg.status === "read" ? "text-[#53BDEB]" : "text-[#667781]"}`} />
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {/* Typing indicator */}
        <AnimatePresence>
          {showTyping && (
            <motion.div
              key="typing"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              className="flex justify-start mb-1"
            >
              <div className="bg-white bubble-received px-4 py-3 shadow-[0_1px_0.5px_rgba(11,20,26,0.13)] flex items-center gap-[5px]">
                <span className="typing-dot w-[7px] h-[7px] bg-[#8696A0] rounded-full block" />
                <span className="typing-dot w-[7px] h-[7px] bg-[#8696A0] rounded-full block" />
                <span className="typing-dot w-[7px] h-[7px] bg-[#8696A0] rounded-full block" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div ref={messagesEndRef} />
      </div>

      {/* ── Emoji Picker ─────────────────────────────────────────── */}
      <AnimatePresence>
        {showEmoji && (
          <motion.div
            key="emoji"
            ref={emojiRef}
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className="absolute bottom-[72px] left-4 z-50 bg-white rounded-xl shadow-[0_4px_24px_rgba(0,0,0,0.18)] border border-[#E9EDEF] p-3 w-72"
          >
            <div className="grid grid-cols-9 gap-1">
              {EMOJI_LIST.map(emoji => (
                <button
                  key={emoji}
                  onClick={() => appendEmoji(emoji)}
                  className="text-xl leading-none p-1 rounded hover:bg-[#F0F2F5] transition-colors"
                >
                  {emoji}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Input Bar ────────────────────────────────────────────── */}
      <div className="flex-shrink-0 bg-[#F0F2F5] px-4 py-[10px] flex items-center gap-3 z-10">
        <button
          onClick={() => setShowEmoji(v => !v)}
          className={`p-1.5 rounded-full hover:bg-black/5 transition-colors flex-shrink-0 ${showEmoji ? "text-[#008069]" : "text-[#54656F]"}`}
        >
          <Smile className="w-[22px] h-[22px]" />
        </button>
        <button className="p-1.5 rounded-full hover:bg-black/5 transition-colors flex-shrink-0 text-[#54656F]">
          <Paperclip className="w-[22px] h-[22px]" />
        </button>
        <div className="flex-1 bg-white rounded-lg overflow-hidden shadow-sm">
          <input
            ref={inputRef}
            type="text"
            value={inputText}
            onChange={handleInputChange}
            onKeyDown={e => {
              if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
            }}
            placeholder="Type a message"
            className="w-full px-4 py-[9px] text-[15px] text-[#111B21] placeholder-[#8696A0] outline-none bg-transparent leading-[21px]"
            data-testid="input-message"
          />
        </div>
        <button
          onClick={handleSend}
          className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 transition-all
            ${inputText.trim() ? "bg-[#008069] text-white shadow-md hover:bg-[#007060] active:scale-95" : "text-[#54656F] hover:bg-black/5"}`}
          data-testid="button-send"
        >
          {inputText.trim()
            ? <Send className="w-[18px] h-[18px]" />
            : <Mic className="w-[20px] h-[20px]" />}
        </button>
      </div>
    </div>
  );
}
