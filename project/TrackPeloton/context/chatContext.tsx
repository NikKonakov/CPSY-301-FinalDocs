// context/ChatContext.tsx
import { ChatX } from "@/types/messengerTypes";
import React, { createContext, ReactNode, useContext, useState } from "react";

interface ChatContextType {
  selectedChat: ChatX | null;
  setSelectedChat: (chat: ChatX | null) => void;
  conversations: Map<string, ChatX>;
  setConversations: React.Dispatch<React.SetStateAction<Map<string, ChatX>>>;
  getConversation: (chatId: string) => ChatX | undefined;
  updateConversation: (chatId: string, updates: Partial<ChatX>) => void;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export function ChatProvider({ children }: { children: ReactNode }) {
  const [selectedChat, setSelectedChat] = useState<ChatX | null>(null);
  const [conversations, setConversations] = useState<Map<string, ChatX>>(
    new Map()
  );

  // Helper to get a specific conversation
  const getConversation = React.useCallback(
    (chatId: string): ChatX | undefined => {
      return conversations.get(chatId);
    },
    [conversations]
  );

  // Helper to update a specific conversation
  const updateConversation = React.useCallback(
    (chatId: string, updates: Partial<ChatX>) => {
      setConversations((prev) => {
        const newMap = new Map(prev);
        const existing = newMap.get(chatId);
        if (existing) {
          newMap.set(chatId, { ...existing, ...updates });
        }
        return newMap;
      });
    },
    []
  );

  const value = React.useMemo(
    () => ({
      selectedChat,
      setSelectedChat,
      conversations,
      setConversations,
      getConversation,
      updateConversation,
    }),
    [selectedChat, conversations, getConversation, updateConversation]
  );

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export function useChatContext() {
  const context = useContext(ChatContext);
  if (!context)
    throw new Error("useChatContext must be used within ChatProvider");
  return context;
}
