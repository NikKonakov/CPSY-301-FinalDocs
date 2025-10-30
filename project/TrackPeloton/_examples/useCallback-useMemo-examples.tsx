//@ts-nocheck
/* eslint-disable */

// ============================================
// EXAMPLE 1: Chat Context with useCallback & useMemo
// ============================================

import { ChatX, Message } from "@/types/messengerTypes";
import React, { useCallback, useMemo, useState } from "react";

export function ChatContextExample() {
  const [conversations, setConversations] = useState<Map<string, ChatX>>(
    new Map()
  );
  const [searchTerm, setSearchTerm] = useState("");

  // ✅ useCallback: Function reference stays same unless conversations changes
  const getConversation = useCallback(
    (chatId: string): ChatX | undefined => {
      return conversations.get(chatId);
    },
    [conversations] // Only recreate when conversations Map changes
  );

  // ✅ useCallback: Update function that never changes
  const updateConversation = useCallback(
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
    [] // No dependencies - uses functional update
  );

  // ✅ useMemo: Only recalculate filtered chats when needed
  const filteredConversations = useMemo(() => {
    console.log("Filtering conversations..."); // Will only log when deps change
    const convArray = Array.from(conversations.values());
    if (!searchTerm) return convArray;

    return convArray.filter((conv) =>
      conv.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [conversations, searchTerm]); // Recalculate only if these change

  // ✅ useMemo: Expensive sort operation
  const sortedConversations = useMemo(() => {
    console.log("Sorting conversations...");
    return filteredConversations.sort((a, b) => {
      const aTime = a.lastMessageTime || a.updatedAt;
      const bTime = b.lastMessageTime || b.updatedAt;
      return (bTime?.toMillis() || 0) - (aTime?.toMillis() || 0);
    });
  }, [filteredConversations]);

  return { getConversation, updateConversation, sortedConversations };
}

// ============================================
// EXAMPLE 2: Message List Component
// ============================================

interface MessageListProps {
  messages: Message[];
  currentUserId: string;
}

export function MessageListExample({
  messages,
  currentUserId,
}: MessageListProps) {
  const [filter, setFilter] = useState<"all" | "mine" | "others">("all");

  // ✅ useMemo: Filter messages only when messages or filter changes
  const filteredMessages = useMemo(() => {
    console.log("Filtering messages...");
    switch (filter) {
      case "mine":
        return messages.filter((msg) => msg.senderId === currentUserId);
      case "others":
        return messages.filter((msg) => msg.senderId !== currentUserId);
      default:
        return messages;
    }
  }, [messages, filter, currentUserId]);

  // ✅ useMemo: Count statistics (expensive calculation)
  const stats = useMemo(() => {
    console.log("Calculating stats...");
    return {
      total: messages.length,
      mine: messages.filter((m) => m.senderId === currentUserId).length,
      others: messages.filter((m) => m.senderId !== currentUserId).length,
    };
  }, [messages, currentUserId]);

  // ✅ useCallback: Handler function for child components
  const handleMessageClick = useCallback(
    (messageId: string) => {
      console.log("Message clicked:", messageId);
      // Do something with the message
    },
    [] // No dependencies
  );

  return (
    <div>
      <div>
        Total: {stats.total}, Mine: {stats.mine}, Others: {stats.others}
      </div>
      {filteredMessages.map((msg) => (
        <MessageItem key={msg.id} message={msg} onClick={handleMessageClick} />
      ))}
    </div>
  );
}

// ============================================
// EXAMPLE 3: Performance Comparison
// ============================================

function PerformanceExample() {
  const [count, setCount] = useState(0);
  const [items] = useState(Array.from({ length: 10000 }, (_, i) => i));

  // ❌ WITHOUT useMemo - Runs on EVERY render (even when count changes)
  const slowCalculationBad = () => {
    console.log("❌ Calculating without useMemo...");
    return items.reduce((sum, item) => sum + item, 0);
  };
  const resultBad = slowCalculationBad(); // Runs every render!

  // ✅ WITH useMemo - Only runs when items change
  const resultGood = useMemo(() => {
    console.log("✅ Calculating with useMemo...");
    return items.reduce((sum, item) => sum + item, 0);
  }, [items]); // Only recalculates if items change

  return (
    <div>
      <button onClick={() => setCount(count + 1)}>Count: {count}</button>
      <p>Result: {resultGood}</p>
      {/* Try clicking the button - useMemo prevents recalculation! */}
    </div>
  );
}

// ============================================
// EXAMPLE 4: Context Value Memoization
// ============================================

export function ContextExample() {
  const [user, setUser] = useState(null);
  const [theme, setTheme] = useState("dark");

  // ❌ Bad - New object on every render, causes all consumers to re-render
  const valueBad = {
    user,
    setUser,
    theme,
    setTheme,
  };

  // ✅ Good - Same object reference unless dependencies change
  const valueGood = useMemo(
    () => ({
      user,
      setUser,
      theme,
      setTheme,
    }),
    [user, theme] // Only recreate if user or theme changes
    // setUser and setTheme are stable (from useState), so we don't include them
  );

  // Even better: Separate into stable and changing values
  const stableValue = useMemo(
    () => ({
      setUser,
      setTheme,
    }),
    [] // These never change
  );

  const dynamicValue = useMemo(
    () => ({
      user,
      theme,
    }),
    [user, theme]
  );

  return null; // <Context.Provider value={valueGood}>...</Context.Provider>
}

// ============================================
// EXAMPLE 5: Real Chat Application Optimization
// ============================================

export function ChatScreenOptimized({ chatId }: { chatId: string }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [searchQuery, setSearchQuery] = useState("");

  // ✅ useCallback: Stable function reference for Firestore listener
  const handleNewMessage = useCallback((newMessage: Message) => {
    setMessages((prev) => [...prev, newMessage]);
  }, []);

  // ✅ useMemo: Search messages only when query or messages change
  const searchResults = useMemo(() => {
    if (!searchQuery) return messages;
    return messages.filter((msg) =>
      msg.content.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [messages, searchQuery]);

  // ✅ useMemo: Group messages by date
  const messagesByDate = useMemo(() => {
    const grouped = new Map<string, Message[]>();
    searchResults.forEach((msg) => {
      const date = msg.createdAt?.toDate().toLocaleDateString() || "Unknown";
      if (!grouped.has(date)) {
        grouped.set(date, []);
      }
      grouped.get(date)!.push(msg);
    });
    return grouped;
  }, [searchResults]);

  // ✅ useCallback: Handler to pass to child components
  const handleSendMessage = useCallback(
    (content: string) => {
      // Send message logic
      console.log("Sending message:", content);
    },
    [chatId]
  );

  return null; // Your JSX here
}

// ============================================
// 🎯 KEY RULES
// ============================================

/*
1. useCallback for FUNCTIONS:
   - Passing callbacks to child components
   - Functions in useEffect dependencies
   - Event handlers used in multiple places

2. useMemo for VALUES:
   - Expensive calculations (filtering, sorting, reducing)
   - Derived state
   - Object/array references passed to children
   - Context values

3. Don't overuse!
   - Simple calculations don't need memoization
   - Only optimize when you have performance issues
   - Memoization has its own cost

4. Dependencies matter!
   - Include all values used inside the callback/calculation
   - Empty array [] = never changes
   - Missing deps = stale closures (bugs!)
*/

// ============================================
// 📊 PERFORMANCE IMPACT
// ============================================

/*
BEFORE optimization:
- Every state change → All child components re-render
- Expensive calculations run on every render
- New function/object references → useEffect reruns

AFTER optimization:
- Only affected components re-render
- Calculations cached and reused
- Stable references → predictable behavior
*/
