import { useState, useContext } from "react";
import { Search, MoreVertical, MessageSquarePlus, CircleDashed, Users } from "lucide-react";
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
  const { user } = useContext(AuthContext);
  const [search, setSearch] = useState("");

  const filteredContacts = contacts.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase())
  );

  const realUsers = contacts.filter(c => !c.isBot);

  return (
    <div className="flex flex-col h-full bg-white">

      {/* ── Sidebar Header ──────────────────────────────────────── */}
      <div className="flex items-center justify-between px-4 py-[10px] bg-[#F0F2F5] border-b border-[#E9EDEF] flex-shrink-0">
        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold text-sm flex-shrink-0 ${user?.avatarColor || "bg-teal-600"}`}
            data-testid="avatar-self"
          >
            {user?.name?.charAt(0).toUpperCase()}
          </div>
          <div className="leading-tight">
            <div className="text-[15px] font-medium text-[#111B21] leading-tight">
              {user?.name}
            </div>
            <div className="flex items-center gap-1.5 mt-[1px]">
              <div className="w-[7px] h-[7px] rounded-full bg-[#25D366]" />
              <span className="text-[12px] text-[#667781]">Online</span>
              <span className="text-[#E9EDEF]">·</span>
              <div className={`w-[7px] h-[7px] rounded-full transition-colors ${socketConnected ? "bg-[#128C7E]" : "bg-gray-400"}`} />
              <span className={`text-[11px] transition-colors ${socketConnected ? "text-[#128C7E]" : "text-gray-400"}`}>
                {socketConnected ? "Live" : "Connecting…"}
              </span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-0 text-[#54656F]">
          <button className="p-2 rounded-full hover:bg-black/5 transition-colors" data-testid="button-status">
            <CircleDashed className="w-[18px] h-[18px]" />
          </button>
          <button className="p-2 rounded-full hover:bg-black/5 transition-colors" data-testid="button-new-chat">
            <MessageSquarePlus className="w-[18px] h-[18px]" />
          </button>
          <button className="p-2 rounded-full hover:bg-black/5 transition-colors" data-testid="button-menu">
            <MoreVertical className="w-[18px] h-[18px]" />
          </button>
        </div>
      </div>

      {/* ── Search Bar ──────────────────────────────────────────── */}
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
        </div>
      </div>

      {/* ── Online count pill ───────────────────────────────────── */}
      {realUsers.length > 0 && !search && (
        <div className="px-4 py-[6px] bg-white border-b border-[#E9EDEF] flex items-center gap-1.5 flex-shrink-0">
          <Users className="w-3 h-3 text-[#128C7E]" />
          <span className="text-[11.5px] font-medium text-[#128C7E]">
            {realUsers.length} user{realUsers.length !== 1 ? "s" : ""} online
          </span>
        </div>
      )}

      {/* ── Contact List ────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto">
        {filteredContacts.map((contact, idx) => {
          const contactMsgs = messages[contact.id] || [];
          const lastMessage = contactMsgs[contactMsgs.length - 1];
          const isActive = activeContactId === contact.id;
          const isLast = idx === filteredContacts.length - 1;

          return (
            <div
              key={contact.id}
              className={`
                flex items-center pl-4 pr-3 cursor-pointer transition-colors duration-100
                ${isActive ? "bg-[#F0F2F5]" : "bg-white hover:bg-[#F5F6F6]"}
              `}
              style={{ height: "72px" }}
              onClick={() => onSelectContact(contact.id)}
              data-testid={`contact-item-${contact.id}`}
            >
              {/* Avatar */}
              <div className="relative flex-shrink-0">
                <div
                  className={`w-[49px] h-[49px] rounded-full flex items-center justify-center text-white font-semibold text-[17px] ${contact.avatarColor}`}
                >
                  {contact.name.charAt(0).toUpperCase()}
                </div>
                {contact.isOnline && (
                  <div className="absolute bottom-[1px] right-[1px] w-[13px] h-[13px] bg-[#25D366] border-[2.5px] border-white rounded-full" />
                )}
              </div>

              {/* Text + divider */}
              <div
                className={`ml-3 flex-1 min-w-0 flex flex-col justify-center h-full ${!isLast ? "border-b border-[#E9EDEF]" : ""}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[15px] font-normal text-[#111B21] truncate leading-tight">
                    {contact.name}
                  </span>
                  {lastMessage && (
                    <span className="text-[11.5px] text-[#667781] flex-shrink-0 leading-tight">
                      {lastMessage.timestamp}
                    </span>
                  )}
                </div>
                <div className="mt-[2px] text-[13px] text-[#667781] truncate leading-snug">
                  {lastMessage
                    ? lastMessage.text
                    : contact.isBot
                    ? "Tap to get help"
                    : <span className="italic text-[#8696A0]">No messages yet</span>
                  }
                </div>
              </div>
            </div>
          );
        })}

        {/* Empty state — no real users online */}
        {realUsers.length === 0 && !search && (
          <div className="flex flex-col items-center justify-center py-14 px-8 text-center">
            <div className="w-14 h-14 rounded-full bg-[#D9FDD3] flex items-center justify-center mb-3">
              <Users className="w-6 h-6 text-[#128C7E]" />
            </div>
            <p className="text-[14px] font-medium text-[#111B21]">No one else is online</p>
            <p className="text-[13px] text-[#8696A0] mt-1.5 leading-snug">
              Share this link with others — they'll appear here the moment they log in.
            </p>
          </div>
        )}

        {/* No search results */}
        {filteredContacts.length === 0 && search && (
          <div className="flex flex-col items-center justify-center py-10 px-6 text-center">
            <p className="text-[14px] text-[#8696A0]">No results for "{search}"</p>
          </div>
        )}
      </div>
    </div>
  );
}
