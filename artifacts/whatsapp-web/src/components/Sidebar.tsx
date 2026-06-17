import { useState, useContext } from "react";
import { Search, MoreVertical, MessageSquarePlus, CircleDashed } from "lucide-react";
import { AuthContext, Contact, Message } from "../types";

export default function Sidebar({ 
  contacts, 
  messages, 
  activeContactId, 
  onSelectContact 
}: { 
  contacts: Contact[];
  messages: Record<string, Message[]>;
  activeContactId: string | null;
  onSelectContact: (id: string) => void;
}) {
  const { user } = useContext(AuthContext);
  const [search, setSearch] = useState("");

  const filteredContacts = contacts.filter(c => c.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="flex flex-col h-full bg-white">
      <div className="flex items-center justify-between p-3 bg-[#F0F2F5] border-b">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center text-white font-bold">
            {user?.name?.charAt(0).toUpperCase()}
          </div>
          <span className="font-semibold text-gray-800">{user?.name}</span>
        </div>
        <div className="flex items-center gap-4 text-gray-500">
          <CircleDashed className="w-5 h-5 cursor-pointer" />
          <MessageSquarePlus className="w-5 h-5 cursor-pointer" />
          <MoreVertical className="w-5 h-5 cursor-pointer" />
        </div>
      </div>
      <div className="p-2 bg-white border-b">
        <div className="bg-[#F0F2F5] rounded-lg flex items-center px-3 py-1.5">
          <Search className="w-4 h-4 text-gray-500 mr-3" />
          <input 
            type="text" 
            placeholder="Search or start a new chat"
            className="bg-transparent border-none outline-none flex-1 text-sm text-gray-700"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      </div>
      <div className="flex-1 overflow-y-auto">
        {filteredContacts.map(contact => {
          const contactMsgs = messages[contact.id] || [];
          const lastMessage = contactMsgs[contactMsgs.length - 1];
          return (
            <div 
              key={contact.id} 
              className={`flex items-center p-3 cursor-pointer hover:bg-[#F0F2F5] transition-colors ${activeContactId === contact.id ? 'bg-[#F0F2F5]' : ''}`}
              onClick={() => onSelectContact(contact.id)}
            >
              <div className={`w-12 h-12 rounded-full flex-shrink-0 flex items-center justify-center text-white font-bold ${contact.avatarColor} relative`}>
                {contact.name.charAt(0)}
                {contact.isOnline && <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>}
              </div>
              <div className="ml-3 flex-1 overflow-hidden border-b border-gray-100 pb-3 pt-1">
                <div className="flex justify-between items-center">
                  <h3 className="font-medium text-gray-900 truncate">{contact.name}</h3>
                  <span className="text-xs text-gray-500 flex-shrink-0">
                    {lastMessage ? lastMessage.timestamp : ''}
                  </span>
                </div>
                <div className="text-sm text-gray-500 truncate mt-1">
                  {lastMessage ? lastMessage.text : 'No messages yet'}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
