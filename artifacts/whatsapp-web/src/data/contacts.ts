import { Contact, Message } from "../types";

export const contactsData: Contact[] = [
  { id: "bot", name: "Support Bot 🤖", avatarColor: "bg-teal-500", isOnline: true, isBot: true },
  { id: "1", name: "Emma Wilson", avatarColor: "bg-red-400", isOnline: true },
  { id: "2", name: "Liam Johnson", avatarColor: "bg-blue-400", isOnline: false, lastSeen: "10:42 AM" },
  { id: "3", name: "Olivia Brown", avatarColor: "bg-orange-400", isOnline: true },
  { id: "4", name: "Noah Davis", avatarColor: "bg-green-500", isOnline: false, lastSeen: "Yesterday" },
  { id: "5", name: "Ava Martinez", avatarColor: "bg-purple-500", isOnline: true },
  { id: "6", name: "William Garcia", avatarColor: "bg-yellow-500", isOnline: false, lastSeen: "Monday" },
  { id: "7", name: "Sophia Anderson", avatarColor: "bg-pink-500", isOnline: true },
  { id: "8", name: "James Taylor", avatarColor: "bg-indigo-500", isOnline: false, lastSeen: "11:20 AM" },
  { id: "9", name: "Isabella Thomas", avatarColor: "bg-teal-400", isOnline: true },
  { id: "10", name: "Oliver Jackson", avatarColor: "bg-cyan-500", isOnline: false, lastSeen: "Tuesday" },
  { id: "11", name: "Mia White", avatarColor: "bg-rose-400", isOnline: true },
  { id: "12", name: "Benjamin Harris", avatarColor: "bg-emerald-500", isOnline: true },
  { id: "13", name: "Charlotte Thompson", avatarColor: "bg-violet-500", isOnline: false, lastSeen: "09:15 AM" },
  { id: "14", name: "Lucas Lee", avatarColor: "bg-fuchsia-500", isOnline: true },
  { id: "15", name: "Amelia Walker", avatarColor: "bg-lime-500", isOnline: false, lastSeen: "Yesterday" },
  { id: "16", name: "Mason Hall", avatarColor: "bg-sky-500", isOnline: true },
  { id: "17", name: "Evelyn Allen", avatarColor: "bg-amber-500", isOnline: false, lastSeen: "Sunday" },
  { id: "18", name: "Ethan Young", avatarColor: "bg-orange-500", isOnline: true },
  { id: "19", name: "Harper King", avatarColor: "bg-red-500", isOnline: true },
  { id: "20", name: "Aiden Wright", avatarColor: "bg-blue-500", isOnline: false, lastSeen: "12:00 PM" },
  { id: "21", name: "Ella Scott", avatarColor: "bg-green-400", isOnline: true },
  { id: "22", name: "Sebastian Green", avatarColor: "bg-purple-400", isOnline: false, lastSeen: "Wednesday" },
  { id: "23", name: "Grace Baker", avatarColor: "bg-yellow-400", isOnline: true },
  { id: "24", name: "Carter Adams", avatarColor: "bg-pink-400", isOnline: true },
  { id: "25", name: "Zoey Nelson", avatarColor: "bg-indigo-400", isOnline: false, lastSeen: "Yesterday" },
  { id: "26", name: "Julian Carter", avatarColor: "bg-teal-500", isOnline: true },
  { id: "27", name: "Lily Mitchell", avatarColor: "bg-cyan-600", isOnline: false, lastSeen: "08:30 AM" }
];

export const initialMessages: Record<string, Message[]> = {
  bot: [
    { id: "bot_1", text: "Hello! I am your Support Bot. How can I help you today?", senderId: "bot", timestamp: "10:00 AM", status: "read" }
  ],
  "1": [
    { id: "1_1", text: "Hey, are we still on for today?", senderId: "1", timestamp: "09:30 AM", status: "read" },
    { id: "1_2", text: "Yes, see you at 5!", senderId: "me", timestamp: "09:35 AM", status: "read" },
    { id: "1_3", text: "Perfect, I'll bring the documents.", senderId: "1", timestamp: "09:36 AM", status: "read" }
  ],
  "2": [
    { id: "2_1", text: "Did you check the latest email?", senderId: "2", timestamp: "10:40 AM", status: "read" },
    { id: "2_2", text: "Not yet, I'll look into it now.", senderId: "me", timestamp: "10:42 AM", status: "sent" }
  ],
  "3": [
    { id: "3_1", text: "Happy birthday!!! 🎉", senderId: "3", timestamp: "12:00 AM", status: "read" }
  ],
  "4": [
    { id: "4_1", text: "Let's catch up later this week.", senderId: "4", timestamp: "Yesterday", status: "read" }
  ],
  "5": [
    { id: "5_1", text: "Can you send me the photos?", senderId: "5", timestamp: "11:15 AM", status: "read" },
    { id: "5_2", text: "Sure, uploading them right now.", senderId: "me", timestamp: "11:20 AM", status: "read" },
    { id: "5_3", text: "Thanks a lot!", senderId: "5", timestamp: "11:22 AM", status: "read" }
  ]
};

// Auto-seed empty chats for the rest
contactsData.forEach(c => {
  if (!initialMessages[c.id]) {
    initialMessages[c.id] = [
      { id: `${c.id}_1`, text: "Hey there! How's it going?", senderId: c.id, timestamp: "Yesterday", status: "read" }
    ];
  }
});
