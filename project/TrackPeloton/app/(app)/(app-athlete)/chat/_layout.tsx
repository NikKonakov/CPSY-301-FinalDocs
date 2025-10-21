import { getAvatarColor } from "@/app/(app)/(app-coach)/chat/index";
import { ChatProvider, useChatContext } from "@/context/chatContext";
import { FontAwesome } from "@expo/vector-icons";
import { PortalHost } from "@rn-primitives/portal";
import { Stack } from "expo-router";
import React, { useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";

// Chat header component with info button
function ChatHeader({ chatId, name }: { chatId: string; name: string }) {
  const { getConversation, deleteChat } = useChatContext();
  const [infoVisible, setInfoVisible] = useState(false);

  const currentChat = chatId ? getConversation(chatId) : null;
  const members = currentChat?.memberIds.length || 2;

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

      {
        //TODO: Fix button
      }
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

export default function ChatLayout() {
  return (
    <ChatProvider>
      <Stack>
        <Stack.Screen name="index" options={{ headerShown: false }} />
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
      <PortalHost />
    </ChatProvider>
  );
}
