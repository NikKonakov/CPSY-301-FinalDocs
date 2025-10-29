import { IS_TEST_LOGGING_ENABLED } from "@/constants/constants";
import { useSession } from "@/context/authContext";
import { useChatContext } from "@/context/chatContext";
import { addDocumentWithQuery, DB } from "@/firebase/firestoreFunctions";
import { FirebaseAuthUser } from "@/types/authTypes";
import { Message } from "@/types/messengerTypes";
import {
  collection,
  doc,
  query,
  Timestamp,
  updateDoc,
} from "@react-native-firebase/firestore";
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import * as Sentry from "@sentry/react-native";
import { Image } from "expo-image";
import { useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

// Default avatar URL for users without profile pictures
const DEFAULT_AVATAR_URL =
  "https://lh3.googleusercontent.com/a/ACg8ocJgytMzdZvESr0KDP3QjiPknQzwarrJCfLenW81CTnMAmBW62S6=s96-c";

// ChatScreen main component for displaying and managing chat messages.
export default function ChatScreen() {
  const { chatId } = useLocalSearchParams();
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const sessionUser = useSession().userData as FirebaseAuthUser;

  // Get conversation data from context
  const { getConversation } = useChatContext();
  const currentChat = chatId ? getConversation(chatId as string) : null;

  // Get messages from the context conversation
  const messages = currentChat?.messages || [];

  // Update loading state when conversation is available
  useEffect(() => {
    if (currentChat !== undefined) {
      setLoading(false);
    }
  }, [currentChat]);

  if (IS_TEST_LOGGING_ENABLED) {
    console.log(`[chatId: ${chatId}] Current chat from context:`, currentChat);
    console.log(`[chatId: ${chatId}] Messages count:`, messages.length);
  }

  // Send a new message to Firestore.
  const sendMessage = async () => {
    if (input.trim() === "" || !chatId) return;
    try {
      const user = GoogleSignin.getCurrentUser();
      await addDocumentWithQuery<Message>(
        {
          id: "", //ID will be auto-generated
          senderName: sessionUser.name as string,
          chatId: chatId as string,
          senderId: sessionUser.id as string,
          content: input,
          createdAt: Timestamp.now(),
          updatedAt: Timestamp.now(),
          senderAvatarUrl: user?.user.photo as string,
        },
        query(collection(DB, "conversations", chatId as string, "messages"))
      );

      // Update conversation's updatedAt timestamp to trigger re-sort
      await updateDoc(doc(DB, "conversations", chatId as string), {
        updatedAt: Timestamp.now(),
      });

      setInput("");
    } catch (error) {
      console.error("Error sending message:", error);
      Sentry.captureException(error, {
        tags: {
          feature: "messenger",
          action: "send-message",
          role: "coach",
        },
        extra: {
          chatId: chatId as string,
          messageLength: input.length,
        },
      });
      setError("Failed to send message");
    }
  };

  // if (IS_TEST_LOGGING_ENABLED) {
  //   console.log(`[chatId: ${chatId}] Messages state:`, messages);
  // }

  return (
    <View className="flex-1 bg-gray-50">
      {/* Messages */}
      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#4B7B7C" />
        </View>
      ) : error ? (
        <View className="flex-1 items-center justify-center">
          <Text className="text-red-600 text-base">{error}</Text>
        </View>
      ) : (
        <ScrollView
          className="flex-1 px-4 pt-3"
          contentContainerStyle={{ paddingBottom: 80 }}
        >
          {messages.length === 0 ? (
            <View className="items-center mt-10">
              <Text className="text-gray-400 text-base">No messages yet</Text>
            </View>
          ) : (
            messages.map((msg: Message) => {
              const isSelf = msg.senderId === sessionUser?.id;
              return (
                <View
                  key={msg.id}
                  className={`mb-4 flex-row items-end ${isSelf ? "justify-end" : "justify-start"}`}
                >
                  {!isSelf && (
                    <Image
                      source={{
                        uri: msg.senderAvatarUrl || DEFAULT_AVATAR_URL,
                      }}
                      style={{ width: 32, height: 32, borderRadius: 16 }}
                    />
                  )}
                  <View
                    className={`max-w-[70%] py-2 px-3 rounded-2xl shadow-sm mb-0.5 ${isSelf ? "bg-teal-700 ml-2 rounded-br-none" : "bg-blue-100 mr-2 rounded-tl-none"}`}
                  >
                    {!isSelf && (
                      <Text className="text-xs font-bold text-gray-500 mb-0.5">
                        {msg.senderName}
                      </Text>
                    )}
                    <Text
                      className={
                        isSelf
                          ? "text-white text-base"
                          : "text-gray-900 text-base"
                      }
                    >
                      {msg.content || "Error loading message"}
                    </Text>
                    <Text className="text-xs text-gray-400 mt-1 text-right">
                      {msg.createdAt?.toDate().toLocaleString() || ""}
                    </Text>
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>
      )}
      {/* Input */}
      <View className="flex-row items-center bg-white px-4 py-2 border-t border-gray-200 mb-4">
        <TextInput
          className="flex-1 border border-gray-200 rounded-full px-3 py-2 bg-gray-100 text-base mr-2"
          placeholder="Type a message..."
          value={input}
          onChangeText={setInput}
        />
        <TouchableOpacity
          className="bg-teal-700 rounded-full px-4 py-2"
          onPress={sendMessage}
        >
          <Text className="text-white font-bold text-base">Send</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
