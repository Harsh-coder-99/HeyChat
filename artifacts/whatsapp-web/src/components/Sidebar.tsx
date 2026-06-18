import { useState, useContext, useRef, useEffect } from "react";
import {
  Search, MessageSquarePlus, CircleDashed, Users,
  LogOut, Settings, User, ChevronDown, Bot,
} from "lucide-react";
import { AuthContext, Contact, Message } from "../types";

export default function Sidebar({
  contacts,
  messages,
  activeContactId,
  onSelectContact,
  socketConnected = false,
}: {
  contacts: Contact[];
  messages: Record<string, Message[]>;
  activeContactId: string | null;
  onSelectContact: (id: string) => void;
  socketConnected?: boolean;
}) {
  const { user, setUser } = useContext(AuthContext);
  const [search, setSearch] = useState("");
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setShowMenu(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleLogout = () => {
    setShowMenu(false);
    setUser(null);
  };

  const query = search.trim().toLowerCase();
  const filteredContacts = query
    ? contacts.filter(c => c.name.toLowerCase().includes(query))
    : contacts;

  // Separate bot from real users for stats
  const realUsers = contacts.filter(c => !c.isBot);
  const onlineCount = realUsers.filter(c => c.isOnline).length;

  return (
    <div className="flex flex-col h-full bg-white">

      {/* ── Header ───────────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-4 py-[10px] bg-[#F0F2F5] border-b border-[#E9EDEF] flex-shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold text-sm flex-shrink-0 shadow-sm ${user?.avatarColor || "bg-teal-600"}`}
          >
            {user?.name?.charAt(0).toUpperCase()}
          </div>
          <div className="leading-tight min-w-0">
            <div className="text-[15px] font-semibold text-[#111B21] leading-tight truncate">{user?.name}</div>
            <div className="flex items-center gap-1.5 mt-[2px] flex-wrap">
              <div className="w-[7px] h-[7px] rounded-full bg-[#25D366] flex-shrink-0" />
              <span className="text-[11.5px] text-[#667781]">Online</span>
              <span className="text-[#D4D9DD]">·</span>
              <div className={`w-[7px] h-[7px] rounded-full flex-shrink-0 transition-colors ${socketConnected ? "bg-[#008069]" : "bg-gray-400"}`} />
              <span className={`text-[11px] transition-colors ${socketConnected ? "text-[#008069] font-medium" : "text-gray-400"}`}>
                {socketConnected ? "Live" : "Connecting…"}
              </span>
            </div>
          </div>
        </div>

        {/* Right icons */}
        <div className="flex items-center gap-0.5 text-[#54656F] flex-shrink-0">
          <button className="p-2 rounded-full hover:bg-black/5 transition-colors">
            <CircleDashed className="w-[18px] h-[18px]" />
          </button>
          <button className="p-2 rounded-full hover:bg-black/5 transition-colors">
            <MessageSquarePlus className="w-[18px] h-[18px]" />
          </button>

          {/* Profile / Logout dropdown */}
          <div ref={menuRef} className="relative">
            <button
              onClick={() => setShowMenu(v => !v)}
              className={`p-2 rounded-full transition-colors flex items-center gap-0.5 ${showMenu ? "bg-black/10" : "hover:bg-black/5"}`}
              data-testid="button-menu"
            >
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-white text-[12px] font-semibold ${user?.avatarColor || "bg-teal-600"}`}>
                {user?.name?.charAt(0).toUpperCase()}
              </div>
              <ChevronDown className={`w-3 h-3 transition-transform ml-0.5 ${showMenu ? "rotate-180" : ""}`} />
            </button>

            {showMenu && (
              <div className="absolute right-0 top-full mt-1 w-56 bg-white rounded-xl shadow-[0_8px_32px_rgba(0,0,0,0.16)] border border-[#E9EDEF] z-50 overflow-hidden">
                <div className="px-4 py-3.5 bg-[#F0F2F5] border-b border-[#E9EDEF]">
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center text-white font-semibold text-sm ${user?.avatarColor || "bg-teal-600"}`}>
                      {user?.name?.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="text-[14px] font-semibold text-[#111B21]">{user?.name}</div>
                      <div className="text-[11.5px] text-[#667781]">My Account</div>
                    </div>
                  </div>
                </div>
                <div className="py-1">
                  <button className="w-full flex items-center gap-3 px-4 py-2.5 text-[14px] text-[#3B4A54] hover:bg-[#F5F6F6] transition-colors">
                    <User className="w-4 h-4 text-[#54656F]" /> Profile
                  </button>
                  <button className="w-full flex items-center gap-3 px-4 py-2.5 text-[14px] text-[#3B4A54] hover:bg-[#F5F6F6] transition-colors">
                    <Settings className="w-4 h-4 text-[#54656F]" /> Settings
                  </button>
                  <div className="border-t border-[#E9EDEF] my-1" />
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-[14px] text-red-500 hover:bg-red-50 transition-colors"
                    data-testid="button-logout"
                  >
                    <LogOut className="w-4 h-4" /> Log Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Search ───────────────────────────────────────────────── */}
      <div className="px-3 py-2 bg-white border-b border-[#E9EDEF] flex-shrink-0">
        <div className="bg-[#F0F2F5] rounded-lg flex items-center px-3 py-[7px] gap-3">
          <Search className="w-[15px] h-[15px] text-[#8696A0] flex-shrink-0" />
          <input
            type="text"
            placeholder="Search or start new chat"
            className="bg-transparent border-none outline-none flex-1 text-[14px] text-[#111B21] placeholder-[#8696A0] leading-none"
            value={search}
            onChange={e => setSearch(e.target.value)}
            data-testid="input-search"
          />
          {search && (
            <button onClick={() => setSearch("")} className="text-[#8696A0] hover:text-[#54656F] text-xs">✕</button>
          )}
        </div>
      </div>

      {/* ── Online count pill ────────────────────────────────────── */}
      {realUsers.length > 0 && !query && (
        <div className="px-4 py-[6px] bg-white border-b border-[#E9EDEF] flex items-center gap-1.5 flex-shrink-0">
          <Users className="w-3 h-3 text-[#008069]" />
          <span className="text-[11.5px] font-medium text-[#008069]">
            {onlineCount} online · {realUsers.length} total
          </span>
        </div>
      )}

      {/* ── Contact List ─────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto">

        {/* No search results */}
        {filteredContacts.length === 0 && query && (
          <div className="flex flex-col items-center justify-center py-10 px-6 text-center">
            <p className="text-[14px] text-[#8696A0]">No results for "{query}"</p>
          </div>
        )}

        {filteredContacts.map((contact, idx) => {
          const msgs = messages[contact.id] ?? [];
          const last = msgs[msgs.length - 1];
          const isActive = activeContactId === contact.id;
          const isLast = idx === filteredContacts.length - 1;

          return (
            <div
              key={contact.id}
              className={`flex items-center pl-4 pr-3 cursor-pointer transition-colors duration-100
                ${isActive ? "bg-[#F0F2F5]" : "bg-white hover:bg-[#F5F6F6]"}`}
              style={{ height: "72px" }}
              onClick={() => onSelectContact(contact.id)}
              data-testid={`contact-item-${contact.id}`}
            >
              {/* Avatar */}
              <div className="relative flex-shrink-0">
                <div className={`w-[49px] h-[49px] rounded-full flex items-center justify-center text-white font-semibold text-[17px] shadow-sm ${contact.avatarColor}`}>
                  {contact.isBot
                    ? <Bot className="w-5 h-5" />
                    : contact.name.charAt(0).toUpperCase()}
                </div>
                {/* Online dot — green = online, grey ring = offline */}
                {contact.isBot ? (
                  <div className="absolute bottom-[1px] right-[1px] w-[13px] h-[13px] bg-[#25D366] border-[2.5px] border-white rounded-full" />
                ) : contact.isOnline ? (
                  <div className="absolute bottom-[1px] right-[1px] w-[13px] h-[13px] bg-[#25D366] border-[2.5px] border-white rounded-full" />
                ) : (
                  <div className="absolute bottom-[1px] right-[1px] w-[13px] h-[13px] bg-white border-[2.5px] border-[#B0BEC5] rounded-full" />
                )}
              </div>

              {/* Info */}
              <div className={`ml-3 flex-1 min-w-0 flex flex-col justify-center h-full ${!isLast ? "border-b border-[#E9EDEF]" : ""}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[15px] font-normal text-[#111B21] truncate leading-tight">
                    {contact.name}
                    {!contact.isBot && !contact.isOnline && (
                      <span className="ml-1.5 text-[11px] text-[#8696A0] font-normal">(offline)</span>
                    )}
                  </span>
                  {last && (
                    <span className="text-[11.5px] text-[#667781] flex-shrink-0">{last.timestamp}</span>
                  )}
                </div>
                <div className="mt-[2px] text-[13px] text-[#667781] truncate leading-snug">
                  {last
                    ? last.senderId === "me" ? `You: ${last.text}` : last.text
                    : contact.isBot
                    ? "Tap for support"
                    : <span className="italic text-[#8696A0]">No messages yet</span>}
                </div>
              </div>
            </div>
          );
        })}

        {/* Empty state — no other users registered yet */}
        {realUsers.length === 0 && !query && (
          <div className="flex flex-col items-center pt-10 pb-8 px-6 text-center">
            <div className="w-16 h-16 rounded-full bg-[#D9FDD3] flex items-center justify-center mb-4">
              <Users className="w-7 h-7 text-[#008069]" />
            </div>
            <p className="text-[15px] font-semibold text-[#111B21]">No conversations yet</p>
            <p className="text-[13px] text-[#8696A0] mt-2 leading-relaxed max-w-[220px]">
              Open this app in another tab and sign in with a different name to start chatting.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
