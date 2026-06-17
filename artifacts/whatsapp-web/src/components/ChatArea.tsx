import { useState, useRef, useEffect, useContext } from "react";
import {
  Search, MoreVertical, Paperclip, Smile, Send, Mic, ArrowLeft, CheckCheck,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Contact, Message, AuthContext } from "../types";

const EMOJI_LIST = [
  "😀","😂","😍","🥰","😎","🤔","😅","😭","🥺","😡","🤯","😴",
  "👍","👎","👏","🙌","🤝","👋","🙏","❤️","💔","🔥","✨","🎉",
  "🎊","💯","🚀","⭐","🌟","💪","🤙","✌️","🫡","🫶","😇","🤩",
];

export default function ChatArea({
  contact,
  messages,
  onSendMessage,
  onBack,
  onBotReply,
}: {
  contact: Contact;
  messages: Message[];
  onSendMessage: (id: string, text: string) => void;
  onBack: () => void;
  onBotReply: (id: string, msg: Message) => void;
}) {
  const { user } = useContext(AuthContext);
  const [inputText, setInputText] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [showEmoji, setShowEmoji] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const emojiRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (emojiRef.current && !emojiRef.current.contains(e.target as Node)) {
        setShowEmoji(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleSend = () => {
    if (!inputText.trim()) return;
    onSendMessage(contact.id, inputText.trim());
    const sentText = inputText.trim();
    setInputText("");
    setShowEmoji(false);

    if (contact.isBot) {
      setIsTyping(true);
      setTimeout(() => {
        setIsTyping(false);
        const botReply: Message = {
          id: Date.now().toString(),
          text: `Hi ${user?.name}! 👋 I'm here to help you troubleshoot any platform issues.\n\n**Common connection & messaging fixes:**\n\n• Step 1 — Refresh your browser: Press Ctrl+Shift+R (Windows) or Cmd+Shift+R (Mac) to do a hard reload.\n• Step 2 — Check your internet connection: Ensure you have a stable connection. Try switching between Wi-Fi and mobile data.\n• Step 3 — Clear browser cache: Go to Settings → Privacy → Clear browsing data → Cached images & files.\n• Step 4 — Log out & log back in: Signing out refreshes your session token and resolves most sync issues.\n• Step 5 — Disable browser extensions: Some ad blockers and privacy extensions can block WebSocket connections.\n• Step 6 — Try a different browser: If issues persist, try Chrome, Firefox, or Edge.\n\nIf the problem continues, reply with a description and I'll dig deeper. 🔧`,
          senderId: contact.id,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          status: "read",
        };
        onBotReply(contact.id, botReply);
      }, 3000);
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

      {/* ── Chat Header ─────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-[#F0F2F5] border-b border-[#E9EDEF] z-10 flex-shrink-0">
        <div className="flex items-center gap-3">
          <button
            className="md:hidden p-1 rounded-full hover:bg-black/5 text-[#54656F] transition-colors mr-1"
            onClick={onBack}
            data-testid="button-back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div
            className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold text-sm flex-shrink-0 ${contact.avatarColor}`}
          >
            {contact.name.charAt(0).toUpperCase()}
          </div>
          <div className="leading-tight">
            <h2 className="text-[15px] font-medium text-[#111B21] leading-tight">
              {contact.name}
            </h2>
            <p className={`text-[13px] leading-tight ${isTyping ? "text-[#128C7E]" : "text-[#667781]"}`}>
              {isTyping ? "typing…" : contact.isOnline ? "online" : "offline"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 text-[#54656F]">
          <button className="p-2 rounded-full hover:bg-black/5 transition-colors" data-testid="button-search-chat">
            <Search className="w-[18px] h-[18px]" />
          </button>
          <button className="p-2 rounded-full hover:bg-black/5 transition-colors" data-testid="button-chat-menu">
            <MoreVertical className="w-[18px] h-[18px]" />
          </button>
        </div>
      </div>

      {/* ── Message Area ────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto px-[6%] py-4 flex flex-col gap-[2px]">
        <AnimatePresence initial={false}>
          {messages.map((msg) => {
            const isMe = msg.senderId === "me";
            return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.15, ease: "easeOut" }}
                className={`flex ${isMe ? "justify-end" : "justify-start"} mb-[1px]`}
              >
                <div
                  className={`
                    relative max-w-[65%] min-w-[80px] px-[9px] pt-[6px] pb-[8px]
                    shadow-[0_1px_0.5px_rgba(11,20,26,0.13)]
                    ${isMe
                      ? "bg-[#D9FDD3] bubble-sent ml-[10%]"
                      : "bg-white bubble-received mr-[10%]"
                    }
                  `}
                >
                  <p className="text-[14.2px] text-[#111B21] leading-[19px] whitespace-pre-wrap break-words pr-[46px]">
                    {msg.text}
                  </p>
                  <div className="absolute bottom-[5px] right-[8px] flex items-center gap-[3px]">
                    <span className="text-[11px] text-[#667781] leading-none whitespace-nowrap">
                      {msg.timestamp}
                    </span>
                    {isMe && (
                      <CheckCheck
                        className={`w-[14px] h-[14px] flex-shrink-0 ${
                          msg.status === "read" ? "text-[#53BDEB]" : "text-[#667781]"
                        }`}
                      />
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {/* Typing indicator */}
        {isTyping && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex justify-start mb-1"
          >
            <div className="bg-white bubble-received px-4 py-3 shadow-[0_1px_0.5px_rgba(11,20,26,0.13)] flex items-center gap-[5px]">
              <span className="typing-dot w-[7px] h-[7px] bg-[#8696A0] rounded-full block" />
              <span className="typing-dot w-[7px] h-[7px] bg-[#8696A0] rounded-full block" />
              <span className="typing-dot w-[7px] h-[7px] bg-[#8696A0] rounded-full block" />
            </div>
          </motion.div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* ── Emoji Picker ────────────────────────────────────────── */}
      {showEmoji && (
        <div
          ref={emojiRef}
          className="absolute bottom-[72px] left-4 z-50 bg-white rounded-xl shadow-[0_4px_24px_rgba(0,0,0,0.18)] border border-[#E9EDEF] p-3 w-72"
        >
          <div className="grid grid-cols-9 gap-1">
            {EMOJI_LIST.map((emoji) => (
              <button
                key={emoji}
                onClick={() => appendEmoji(emoji)}
                className="text-xl leading-none p-1 rounded hover:bg-[#F0F2F5] transition-colors"
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── Input Bar ───────────────────────────────────────────── */}
      <div className="flex-shrink-0 bg-[#F0F2F5] px-4 py-[10px] flex items-center gap-3 z-10">
        {/* Left icons */}
        <button
          onClick={() => setShowEmoji(v => !v)}
          className={`p-1.5 rounded-full hover:bg-black/5 transition-colors flex-shrink-0 ${showEmoji ? "text-[#128C7E]" : "text-[#54656F]"}`}
          data-testid="button-emoji"
        >
          <Smile className="w-[22px] h-[22px]" />
        </button>
        <button
          className="p-1.5 rounded-full hover:bg-black/5 transition-colors flex-shrink-0 text-[#54656F]"
          data-testid="button-attach"
        >
          <Paperclip className="w-[22px] h-[22px]" />
        </button>

        {/* Text field */}
        <div className="flex-1 bg-white rounded-lg overflow-hidden">
          <input
            ref={inputRef}
            type="text"
            value={inputText}
            onChange={e => setInputText(e.target.value)}
            onKeyDown={e => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Type a message"
            className="w-full px-4 py-[9px] text-[15px] text-[#111B21] placeholder-[#8696A0] outline-none bg-transparent leading-[21px]"
            data-testid="input-message"
          />
        </div>

        {/* Send / Mic */}
        <button
          onClick={handleSend}
          className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 transition-all text-[#54656F] hover:bg-black/5"
          data-testid="button-send"
        >
          {inputText.trim() ? (
            <Send className="w-[20px] h-[20px] text-[#128C7E]" />
          ) : (
            <Mic className="w-[20px] h-[20px]" />
          )}
        </button>
      </div>
    </div>
  );
}
