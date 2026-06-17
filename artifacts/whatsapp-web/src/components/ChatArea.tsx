import { useState, useRef, useEffect, useContext } from "react";
import { Search, MoreVertical, Paperclip, Smile, Send, Mic, ArrowLeft, Check, CheckCheck } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Contact, Message, AuthContext } from "../types";

export default function ChatArea({ 
  contact, 
  messages, 
  onSendMessage,
  onBack,
  onBotReply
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
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  const handleSend = () => {
    if (!inputText.trim()) return;
    onSendMessage(contact.id, inputText);
    const sentText = inputText;
    setInputText("");

    if (contact.isBot) {
      setIsTyping(true);
      setTimeout(() => {
        setIsTyping(false);
        const botReply: Message = {
          id: Date.now().toString(),
          text: `Hi ${user?.name}! 👋 I'm here to help you troubleshoot any platform issues.\n\n**Common connection & messaging fixes:**\n\n• **Step 1 — Refresh your browser**: Press Ctrl+Shift+R (Windows) or Cmd+Shift+R (Mac) to do a hard reload.\n• **Step 2 — Check your internet connection**: Ensure you have a stable connection. Try switching between Wi-Fi and mobile data.\n• **Step 3 — Clear browser cache**: Go to Settings → Privacy → Clear browsing data → Cached images & files.\n• **Step 4 — Log out & log back in**: Signing out refreshes your session token and resolves most sync issues.\n• **Step 5 — Disable browser extensions**: Some ad blockers and privacy extensions can block WebSocket connections.\n• **Step 6 — Try a different browser**: If issues persist, try Chrome, Firefox, or Edge.\n\nIf the problem continues, reply with a description and I'll dig deeper. 🔧`,
          senderId: contact.id,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          status: "read"
        };
        onBotReply(contact.id, botReply);
      }, 3000);
    }
  };

  return (
    <div className="flex flex-col h-full bg-chat-pattern relative">
      <div className="flex items-center justify-between p-3 bg-[#F0F2F5] border-b z-10 shadow-sm">
        <div className="flex items-center gap-3">
          <button className="md:hidden text-gray-600" onClick={onBack}>
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold ${contact.avatarColor}`}>
            {contact.name.charAt(0)}
          </div>
          <div>
            <h2 className="font-medium text-gray-800">{contact.name}</h2>
            <p className="text-xs text-gray-500">
              {isTyping ? "Typing..." : (contact.isOnline ? "Online" : "Offline")}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4 text-gray-500">
          <Search className="w-5 h-5 cursor-pointer" />
          <MoreVertical className="w-5 h-5 cursor-pointer" />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 z-10 flex flex-col gap-2">
        <AnimatePresence>
          {messages.map(msg => {
            const isMe = msg.senderId === "me";
            return (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                key={msg.id} 
                className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-[80%] rounded-lg p-2 px-3 relative shadow-sm whitespace-pre-wrap ${isMe ? 'bg-[#DCF8C6] rounded-tr-none' : 'bg-white rounded-tl-none'}`}>
                  <p className="text-sm text-gray-800 leading-relaxed">{msg.text}</p>
                  <div className="flex items-center justify-end gap-1 mt-1">
                    <span className="text-[10px] text-gray-500">{msg.timestamp}</span>
                    {isMe && <CheckCheck className="w-3 h-3 text-blue-500" />}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
        {isTyping && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex justify-start"
          >
            <div className="bg-white rounded-lg rounded-tl-none p-3 px-4 shadow-sm flex items-center gap-1">
              <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          </motion.div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-3 bg-[#F0F2F5] flex items-center gap-3 z-10">
        <Smile className="w-6 h-6 text-gray-500 cursor-pointer" />
        <Paperclip className="w-6 h-6 text-gray-500 cursor-pointer" />
        <input 
          type="text" 
          value={inputText}
          onChange={e => setInputText(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSend()}
          placeholder="Type a message"
          className="flex-1 bg-white rounded-lg px-4 py-2 outline-none text-sm shadow-sm"
        />
        <button onClick={handleSend} className="text-gray-500 hover:text-gray-700">
          {inputText.trim() ? <Send className="w-6 h-6 text-gray-500" /> : <Mic className="w-6 h-6" />}
        </button>
      </div>
    </div>
  );
}
