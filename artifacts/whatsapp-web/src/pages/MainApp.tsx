import { useState, useMemo } from "react";
import Sidebar from "../components/Sidebar";
import ChatArea from "../components/ChatArea";
import { contactsData, initialMessages } from "../data/contacts";
import { Contact, Message } from "../types";

export default function MainApp() {
  const [activeContactId, setActiveContactId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Record<string, Message[]>>(initialMessages);
  const [isMobileChatOpen, setIsMobileChatOpen] = useState(false);

  const activeContact = useMemo(() => 
    contactsData.find(c => c.id === activeContactId) || null
  , [activeContactId]);

  const handleSelectContact = (id: string) => {
    setActiveContactId(id);
    setIsMobileChatOpen(true);
  };

  const handleSendMessage = (contactId: string, text: string) => {
    const newMsg: Message = {
      id: Date.now().toString(),
      text,
      senderId: "me",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status: "sent"
    };
    
    setMessages(prev => ({
      ...prev,
      [contactId]: [...(prev[contactId] || []), newMsg]
    }));
  };

  const handleBotReply = (contactId: string, replyMsg: Message) => {
    setMessages(prev => ({
      ...prev,
      [contactId]: [...(prev[contactId] || []), replyMsg]
    }));
  };

  return (
    <div className="flex h-screen w-full bg-[#F0F2F5] overflow-hidden overflow-x-hidden">
      {/* Mobile view logic */}
      <div className={`w-full md:w-[35%] h-full border-r border-gray-200 bg-white ${isMobileChatOpen ? 'hidden md:block' : 'block'}`}>
        <Sidebar 
          contacts={contactsData}
          messages={messages}
          activeContactId={activeContactId} 
          onSelectContact={handleSelectContact} 
        />
      </div>
      <div className={`w-full md:w-[65%] h-full ${!isMobileChatOpen ? 'hidden md:flex' : 'flex'} flex-col bg-[#E5DDD5]`}>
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
            <h2 className="text-3xl font-light text-gray-500">WhatsApp Web</h2>
            <p className="text-gray-400 mt-4">Send and receive messages without keeping your phone online.</p>
          </div>
        )}
      </div>
    </div>
  );
}
