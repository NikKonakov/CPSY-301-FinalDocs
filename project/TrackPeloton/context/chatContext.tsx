// context/ChatContext.tsx
import { DB } from '@/firebase/firestoreFunctions';
import { ChatX } from '@/types/messengerTypes';
import { doc, updateDoc } from '@react-native-firebase/firestore';
import { router } from 'expo-router';
import React, { createContext, ReactNode, useContext, useState } from 'react';

interface ChatContextType {
  selectedChat: ChatX | null;
  setSelectedChat: (chat: ChatX | null) => void;
  conversations: Map<string, ChatX>;
  setConversations: React.Dispatch<React.SetStateAction<Map<string, ChatX>>>;
  getConversation: (chatId: string) => ChatX | undefined;
  updateConversation: (chatId: string, updates: Partial<ChatX>) => void;
  deleteChat: (chatId: string) => Promise<void>;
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

  // Migrated and adapted ChatHeader by Claude
  // Delete chat by marking as deleted in Firestore
  const deleteChat = React.useCallback(async (chatId: string) => {
    if (!chatId) return;

    try {
      await updateDoc(doc(DB, 'conversations', chatId), { isDeleted: true });

      // Remove from local state
      setConversations((prev) => {
        const newMap = new Map(prev);
        newMap.delete(chatId);
        return newMap;
      });

      // Navigate back to chat list
      router.back();
    } catch (error) {
      console.error(`[ChatContext] Error deleting chat ${chatId}:`, error);
      throw error;
    }
  }, []);

  const value = React.useMemo(
    () => ({
      selectedChat,
      setSelectedChat,
      conversations,
      setConversations,
      getConversation,
      updateConversation,
      deleteChat,
    }),
    [
      selectedChat,
      conversations,
      getConversation,
      updateConversation,
      deleteChat,
    ]
  );

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export function useChatContext() {
  const context = useContext(ChatContext);
  if (!context)
    throw new Error('useChatContext must be used within ChatProvider');
  return context;
}
