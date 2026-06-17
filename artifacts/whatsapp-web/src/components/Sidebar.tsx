import { useState, useContext } from "react";
import { Search, MoreVertical, MessageSquarePlus, CircleDashed, Users } from "lucide-react";
import { AuthContext, Contact, Message } from "../types";

export default function Sidebar({
  contacts,
  messages,
  activeContactId,
  onSelectContact,
}: {
  contacts: Contact[];
  messages: Record<string, Message[]>;
  activeContactId: string | null;
  onSelectContact: (id: string) => void;
}) {
  const { user } = useContext(AuthContext);
  const [search, setSearch] = useState("");

  const filteredContacts = contacts.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase())
  );

  // Real users = all contacts except the bot
  const realUsers = contacts.filter(c => !c.isBot);

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header */}
      <div className="flex items-center justify-between p-3 bg-[#F0F2F5] border-b">
        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm ${user?.avatarColor || "bg-teal-500"}`}
            data-testid="avatar-self"
          >
            {user?.name?.charAt(0).toUpperCase()}
          </div>
          <div>
            <span className="font-semibold text-gray-800 text-sm">{user?.name}</span>
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-green-500"></div>
              <span className="text-xs text-gray-500">Online</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-4 text-gray-500">
          <CircleDashed className="w-5 h-5 cursor-pointer hover:text-gray-700 transition-colors" />
          <MessageSquarePlus className="w-5 h-5 cursor-pointer hover:text-gray-700 transition-colors" />
          <MoreVertical className="w-5 h-5 cursor-pointer hover:text-gray-700 transition-colors" />
        </div>
      </div>

      {/* Search */}
      <div className="p-2 bg-white border-b">
        <div className="bg-[#F0F2F5] rounded-lg flex items-center px-3 py-2">
          <Search className="w-4 h-4 text-gray-500 mr-3 flex-shrink-0" />
          <input
            type="text"
            placeholder="Search or start a new chat"
            className="bg-transparent border-none outline-none flex-1 text-sm text-gray-700 placeholder-gray-400"
            value={search}
            onChange={e => setSearch(e.target.value)}
            data-testid="input-search"
          />
        </div>
      </div>

      {/* Online users count */}
      {realUsers.length > 0 && (
        <div className="px-4 py-2 bg-white border-b flex items-center gap-2">
          <Users className="w-3.5 h-3.5 text-[#128C7E]" />
          <span className="text-xs text-[#128C7E] font-medium">
            {realUsers.length} user{realUsers.length !== 1 ? "s" : ""} online
          </span>
        </div>
      )}

      {/* Contact list */}
      <div className="flex-1 overflow-y-auto">
        {filteredContacts.map(contact => {
          const contactMsgs = messages[contact.id] || [];
          const lastMessage = contactMsgs[contactMsgs.length - 1];
          const isActive = activeContactId === contact.id;

          return (
            <div
              key={contact.id}
              className={`flex items-center p-3 cursor-pointer hover:bg-[#F0F2F5] transition-colors ${
                isActive ? "bg-[#F0F2F5]" : ""
              }`}
              onClick={() => onSelectContact(contact.id)}
              data-testid={`contact-item-${contact.id}`}
            >
              {/* Avatar */}
              <div
                className={`w-12 h-12 rounded-full flex-shrink-0 flex items-center justify-center text-white font-bold text-sm ${contact.avatarColor} relative`}
              >
                {contact.name.charAt(0).toUpperCase()}
                {contact.isOnline && (
                  <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full" />
                )}
              </div>

              {/* Info */}
              <div className="ml-3 flex-1 overflow-hidden border-b border-gray-100 pb-3 pt-1 min-w-0">
                <div className="flex justify-between items-center">
                  <h3 className="font-medium text-gray-900 truncate text-sm">
                    {contact.name}
                  </h3>
                  <span className="text-xs text-gray-400 flex-shrink-0 ml-2">
                    {lastMessage?.timestamp ?? ""}
                  </span>
                </div>
                <div className="text-xs text-gray-500 truncate mt-0.5">
                  {lastMessage
                    ? lastMessage.text
                    : contact.isBot
                    ? "Tap to get support"
                    : (
                      <span className="italic text-gray-400">No messages yet — say hello!</span>
                    )}
                </div>
              </div>
            </div>
          );
        })}

        {/* Empty state: only shown if no real users and search is empty */}
        {realUsers.length === 0 && !search && (
          <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
            <div className="w-14 h-14 rounded-full bg-[#D9FDD3] flex items-center justify-center mb-3">
              <Users className="w-7 h-7 text-[#128C7E]" />
            </div>
            <p className="text-sm font-medium text-gray-600">No one else is online yet</p>
            <p className="text-xs text-gray-400 mt-1 leading-relaxed">
              Share this app link with others. When they log in, they'll appear here instantly.
            </p>
          </div>
        )}

        {/* No search results */}
        {filteredContacts.length === 0 && search && (
          <div className="flex flex-col items-center justify-center py-8 px-6 text-center">
            <p className="text-sm text-gray-400">No contacts match "{search}"</p>
          </div>
        )}
      </div>
    </div>
  );
}
