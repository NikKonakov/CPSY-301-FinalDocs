/**
 * Chat Context - Manages chat conversations and messaging state across the application
 * 
 * This context provides centralized state management for chat functionality including:
 * - Active chat selection
 * - Conversation list management with Map-based storage for O(1) lookups
 * - CRUD operations for conversations (get, update, delete)
 * - Integration with Firestore for persistence
 * - Optimized with useCallback and useMemo to prevent unnecessary re-renders
 * 
 * @module ChatContext
 * @see {@link /_examples/explanations/CHAT_CONTEXT_EXPLAINED.md} for detailed implementation guide
 */

import { DB } from '@/firebase/firestoreFunctions';
import { ChatX } from '@/types/messengerTypes';
import { doc, updateDoc } from '@react-native-firebase/firestore';
import { router } from 'expo-router';
import React, { createContext, ReactNode, useContext, useState } from 'react';

/**
 * Type definition for the Chat Context value
 * 
 * @interface ChatContextType
 * @property {ChatX | null} selectedChat - Currently selected/active chat conversation
 * @property {function} setSelectedChat - Function to set the active chat
 * @property {Map<string, ChatX>} conversations - Map of all conversations (chatId -> ChatX)
 * @property {function} setConversations - React state setter for conversations Map
 * @property {function} getConversation - Retrieve a specific conversation by chatId
 * @property {function} updateConversation - Update conversation fields in local state
 * @property {function} deleteChat - Delete a conversation from Firestore and local state
 */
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

/**
 * ChatProvider component - Provides chat context to child components
 * 
 * Manages chat state using:
 * - useState for selectedChat and conversations Map
 * - useCallback for stable function references (prevents re-renders)
 * - useMemo for memoized context value
 * 
 * @component
 * @param {Object} props - Component props
 * @param {ReactNode} props.children - Child components to wrap with context
 * 
 * @example
 * ```tsx
 * import { ChatProvider } from '@/context/chatContext';
 * 
 * function App() {
 *   return (
 *     <ChatProvider>
 *       <MessengerScreen />
 *     </ChatProvider>
 *   );
 * }
 * ```
 */
export function ChatProvider({ children }: { children: ReactNode }) {
  const [selectedChat, setSelectedChat] = useState<ChatX | null>(null);
  const [conversations, setConversations] = useState<Map<string, ChatX>>(new Map());

  /**
   * Get a specific conversation by chatId
   * Memoized with useCallback - only recreates when conversations Map changes
   * 
   * @param {string} chatId - The unique identifier of the conversation
   * @returns {ChatX | undefined} The conversation object or undefined if not found
   */
  const getConversation = React.useCallback(
    (chatId: string): ChatX | undefined => {
      return conversations.get(chatId);
    },
    [conversations]
  );

  /**
   * Update a specific conversation in local state
   * Uses useCallback with empty dependency array because it relies on functional setState pattern
   * 
   * @param {string} chatId - The unique identifier of the conversation to update
   * @param {Partial<ChatX>} updates - Partial conversation object with fields to update
   */
  const updateConversation = React.useCallback((chatId: string, updates: Partial<ChatX>) => {
    setConversations((prev) => {
      const newMap = new Map(prev);
      const existing = newMap.get(chatId);
      if (existing) {
        newMap.set(chatId, { ...existing, ...updates });
      }
      return newMap;
    });
  }, []);

  /**
   * Delete a conversation by marking it as deleted in Firestore
   * Removes from local state and navigates back to previous screen
   * 
   * @param {string} chatId - The unique identifier of the conversation to delete
   * @throws {Error} If Firestore update fails
   */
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
    [selectedChat, conversations, getConversation, updateConversation, deleteChat]
  );

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

/**
 * Custom hook to access the Chat Context
 * 
 * Must be used within a ChatProvider component tree
 * 
 * @hook
 * @returns {ChatContextType} The chat context value with all chat management functions
 * @throws {Error} If used outside of ChatProvider
 * 
 * @example
 * ```tsx
 * import { useChatContext } from '@/context/chatContext';
 * 
 * function ChatComponent() {
 *   const { selectedChat, conversations, getConversation } = useChatContext();
 *   
 *   const currentChat = getConversation('chat-id-123');
 *   return <ChatView chat={currentChat} />;
 * }
 * ```
 */
export function useChatContext() {
  const context = useContext(ChatContext);
  if (!context) throw new Error('useChatContext must be used within ChatProvider');
  return context;
}
