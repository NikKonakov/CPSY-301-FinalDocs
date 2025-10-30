/**
 * @fileoverview Chat Layout - Navigation structure for messaging screens
 *
 * Features:
 * - Stack navigation for chat list and individual conversations
 * - Custom header with avatar, member count, and info button
 * - ChatProvider context wrapper for real-time messaging state
 * - Delete chat functionality
 * - Popup menu with chat actions (TODO: Implement group chat, media, search)
 *
 * Components:
 * - ChatHeader: Custom header for individual chat screens
 * - ChatLayout: Stack navigator with ChatProvider wrapper
 *
 * Context: Uses ChatProvider for conversation management and real-time updates
 */

import { getAvatarColor } from "@/app/(app)/(app-coach)/chat/index";
import { ChatProvider, useChatContext } from "@/context/chatContext";
import { FontAwesome } from "@expo/vector-icons";
import { Stack } from "expo-router";
import React, { useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";

/**
 * ChatHeader - Custom header component for individual chat screens
 *
 * Displays:
 * - Colored avatar circle with user icon
 * - Chat name with truncation
 * - Member count
 * - Info button with popup menu
 *
 * Actions:
 * - Delete chat (implemented)
 * - Create group chat (TODO)
 * - View shared media (TODO)
 * - Search conversation (TODO)
 *
 * @param {Object} props
 * @param {string} props.chatId - Firestore conversation document ID
 * @param {string} props.name - Chat display name (user or team name)
 */
function ChatHeader({ chatId, name }: { chatId: string; name: string }) {
  const { getConversation, deleteChat } = useChatContext();
  const [infoVisible, setInfoVisible] = useState(false);

  // Get conversation metadata from context
  const currentChat = chatId ? getConversation(chatId) : null;
  const members = currentChat?.memberIds.length || 2;

  /**
   * Delete chat conversation
   * Removes conversation document and navigates back
   */
  const handleDeleteChat = async () => {
    if (chatId) {
      try {
        await deleteChat(chatId);
        setInfoVisible(false);
      } catch (error) {
        console.error("Failed to delete chat:", error);
      }
    }
  };

  return (
    <View className="flex-1 flex-row items-center justify-between max-w-full">
      {/* Avatar and Info */}
      <View className="flex-row items-center flex-1 min-w-0">
        <View
          className="w-9 h-9 rounded-full items-center justify-center mr-2.5"
          style={{ backgroundColor: getAvatarColor(name as string) }}
        >
          <FontAwesome name="user" size={20} color="#fff" />
        </View>
        <View className="flex-1 min-w-0">
          <Text
            className="text-base font-semibold text-gray-900"
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {name || "Team"}
          </Text>
          <Text className="text-xs text-gray-500 mt-0.5">
            {members} member{members > 1 ? "s" : ""}
          </Text>
        </View>
      </View>

      {/* Info Button */}
      <TouchableOpacity
        onPress={() => setInfoVisible(!infoVisible)}
        className="ml-2"
      >
        <View className="w-8 h-8 rounded-full bg-gray-200 items-center justify-center">
          <Text className="text-teal-700 font-bold text-base">i</Text>
        </View>
      </TouchableOpacity>

      {/* Info Popup */}
      {infoVisible && (
        <View
          className="absolute top-12 right-4 z-50"
          style={{ elevation: 10 }}
        >
          <View className="bg-white rounded-xl p-4 min-w-[260px] shadow-lg border border-gray-200">
            <TouchableOpacity
              className="w-full py-2 px-3 rounded-lg bg-gray-100 mb-2 items-center"
              onPress={() => setInfoVisible(false)}
            >
              <Text className="text-base text-gray-900">
                Create group chat with {name}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              className="w-full py-2 px-3 rounded-lg bg-gray-100 mb-2 items-center"
              onPress={() => setInfoVisible(false)}
            >
              <Text className="text-base text-gray-900">View shared media</Text>
            </TouchableOpacity>
            <TouchableOpacity
              className="w-full py-2 px-3 rounded-lg bg-gray-100 mb-2 items-center"
              onPress={() => setInfoVisible(false)}
            >
              <Text className="text-base text-gray-900">
                Search in conversation
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              className="w-full py-2 px-3 rounded-lg bg-red-100 items-center"
              onPress={handleDeleteChat}
            >
              <Text className="text-base text-red-700 font-bold">
                Delete chat
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

/**
 * ChatLayout - Stack navigator with chat context
 *
 * Wraps navigation in ChatProvider for real-time messaging state
 *
 * Routes:
 * - index: Chat list/messenger main screen
 * - [chatId]: Individual conversation screen
 *
 * @returns {JSX.Element} Chat navigation with provider wrapper
 */
export default function ChatLayout() {
  return (
    <ChatProvider>
      <Stack>
        {/* Chat list screen (no header) */}
        <Stack.Screen name="index" options={{ headerShown: false }} />

        {/* Individual chat screen with custom header */}
        <Stack.Screen
          name="[chatId]"
          options={({ route }: any) => {
            const chatId = route.params?.chatId || "";
            const name = route.params?.name || "Chat";

            return {
              headerShown: true,
              headerTitle: () => <ChatHeader chatId={chatId} name={name} />,
              headerBackTitle: "Back",
              headerShadowVisible: false,
              headerStyle: {
                backgroundColor: "#fff",
              },
            };
          }}
        />
      </Stack>
    </ChatProvider>
  );
}
