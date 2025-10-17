import { IS_TEST_LOGGING_ENABLED } from "@/constants/constants";
import {
  addDocument,
  DB,
  listenToCollection,
} from "@/firebase/firestoreFunctions";
import { Chat } from "@/types/messenger";
import { FontAwesome } from "@expo/vector-icons";
import {
  collection,
  onSnapshot,
  orderBy,
  query,
  Timestamp,
} from "@react-native-firebase/firestore";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

// Returns a pastel color based on the hash of the name.
export function getAvatarColor(name: string) {
  const normalized = (typeof name === "string" ? name : "")
    .trim()
    .toLowerCase();
  let hash = 0;
  for (let i = 0; i < normalized.length; i++) hash += normalized.charCodeAt(i);
  const hue = hash % 360;
  const color = `hsl(${hue}, 70%, 85%)`;
  console.log(
    `[getAvatarColor] name: "${name}", normalized: "${normalized}", color: "${color}"`
  );
  return color;
}

// Generates a random pastel color.
export function getRandomPastelColor() {
  const hue = Math.floor(Math.random() * 360);
  const color = `hsl(${hue}, 70%, 85%)`;
  console.log(`[getRandomPastelColor] hue: ${hue}, color: "${color}"`);
  return color;
}

// Avatar component for displaying user icon with a colored background.
function Avatar({ name }: { name: string }) {
  const color = getAvatarColor(name);
  console.log(`[Avatar] Rendering avatar for "${name}" with color "${color}"`);
  return (
    <View
      className="w-11 h-11 rounded-full justify-center items-center"
      style={{ backgroundColor: color }}
    >
      <FontAwesome name="user" size={24} color="#fff" />
    </View>
  );
}

// Redirects to the chat screen with the given chatId and optional chatName.
export function redirectToChat(
  chatId: string,
  chatName: string = "",
  isTest: boolean = false
) {
  if (isTest) {
    console.log(
      `[redirectToChat] Test mode: Navigating to chat ${chatId} with name "${chatName}"`
    );
    return;
  }
  router.push({
    pathname: `./chat/${chatId}`, // navigate to the dynamic [chatId] route in the same folder
    params: { name: chatName },
  });
  if (isTest) {
    console.log(
      `[redirectToChat] Navigating to chat ${chatId} with name "${chatName}"`
    );
  }
}

// Messenger main component for chat list and chat creation.
export default function Messenger() {
  // Popup state and input
  const [showInput, setShowInput] = useState(false);
  const [chatName, setChatName] = useState("");
  const [conversations, setConversations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Sanitizes chat name to prevent injection and limit length.
  const sanitizeChatName = (input: string) => {
    // Allow only letters, numbers, spaces, and basic punctuation, max 32 chars
    const safeInput = input.replace(/[^a-zA-Z0-9\s.,!?@#-]/g, "");
    const sanitized = safeInput.substring(0, 32);
    console.log(
      `[sanitizeChatName] input: "${input}", sanitized: "${sanitized}"`
    );
    return sanitized;
  };

<<<<<<<< HEAD:project/TrackPeloton/app/(app)/(app-coach)/chat/index.tsx
  // Handles adding a new chat or redirecting to an existing one.
  const handleAddChat = async (
    memberIds: string[],
    isGroupChat: boolean,
    chatname: string = ""
  ) => {
========
  //TODO: Remove old function after presentation
  const handleAddChatOld = async () => {
>>>>>>>> master:project/TrackPeloton/app/(app)/(app-athlete)/chat/index.tsx
    console.log(
      `[handleAddChat] Attempting to add chat with name: "${chatname}"`
    );
    // Sanitize user input before using it
    //TODO: Create normal sanitization function, instead of just trimming
    const trimmedName = sanitizeChatName(chatname.trim());
    if (memberIds.length < 2) {
      return alert("Please select at least one member to start a chat.");
    }
    if (trimmedName) {
      // Check if a chat with this name already exists (case-insensitive)
      const existingChat = conversations.find(
        (conv) => conv.name && conv.name.trim() === trimmedName
      );
      if (existingChat) {
        if (IS_TEST_LOGGING_ENABLED) {
          console.log(`[handleAddChat] Chat already exists:`, existingChat);
        }
        // Redirect to existing chat
        setChatName("");
        setShowInput(false);
        redirectToChat(existingChat.id, existingChat.name);
        return;
      }
      try {
        const avatarColor = getRandomPastelColor();
        if (IS_TEST_LOGGING_ENABLED) {
          console.log(
            `[handleAddChat] Creating new chat with name: "${trimmedName}", avatarColor: "${avatarColor}"`
          );
        }
        const chatId = await addDocument<Chat>(
          {
            id: "",
            name: trimmedName,
            memberIds: memberIds, // Initially empty, can be populated later
            createdAt: Timestamp.now(),
            updatedAt: Timestamp.now(),
            avatarColor: avatarColor, // Store the generated color with the chat
<<<<<<<< HEAD:project/TrackPeloton/app/(app)/(app-coach)/chat/index.tsx
            isGroupChat: isGroupChat,
========
            isGroupChat: false,
>>>>>>>> master:project/TrackPeloton/app/(app)/(app-athlete)/chat/index.tsx
          },
          "conversations"
        );
        if (IS_TEST_LOGGING_ENABLED) {
          console.log(`[handleAddChat] New chat created with id: "${chatId}"`);
        }
        setChatName("");
        setShowInput(false);
        // Navigate to the real chat
        //TODO: Fix docRef parsing
        redirectToChat(chatId);
      } catch (error) {
        console.error("[handleAddChat] Error adding chat:", error);
      }
    } else {
      console.log("[handleAddChat] Chat name is empty after sanitization.");
    }
  };

  // Handles adding a new chat or redirecting to an existing one.
  const handleAddChat = async (
    memberIds: string[],
    isGroupChat: boolean,
    chatname: string = ""
  ) => {
    console.log(
      `[handleAddChat] Attempting to add chat with name: "${chatname}"`
    );
    // Sanitize user input before using it
    //TODO: Create normal sanitization function, instead of just trimming
    const trimmedName = sanitizeChatName(chatname.trim());
    if (memberIds.length < 2) {
      return alert("Please select at least one member to start a chat.");
    }
    if (trimmedName) {
      // Check if a chat with this name already exists (case-insensitive)
      const existingChat = conversations.find(
        (conv) => conv.name && conv.name.trim() === trimmedName
      );
      if (existingChat) {
        if (IS_TEST_LOGGING_ENABLED) {
          console.log(`[handleAddChat] Chat already exists:`, existingChat);
        }
        // Redirect to existing chat
        setChatName("");
        setShowInput(false);
        redirectToChat(existingChat.id, existingChat.name);
        return;
      }
      try {
        const avatarColor = getRandomPastelColor();
        if (IS_TEST_LOGGING_ENABLED) {
          console.log(
            `[handleAddChat] Creating new chat with name: "${trimmedName}", avatarColor: "${avatarColor}"`
          );
        }
        const chatId = await addDocument<Chat>(
          {
            id: "",
            name: trimmedName,
            memberIds: memberIds, // Initially empty, can be populated later
            createdAt: Timestamp.now(),
            updatedAt: Timestamp.now(),
            avatarColor: avatarColor, // Store the generated color with the chat
            isGroupChat: isGroupChat,
          },
          "conversations"
        );
        if (IS_TEST_LOGGING_ENABLED) {
          console.log(`[handleAddChat] New chat created with id: "${chatId}"`);
        }
        setChatName("");
        setShowInput(false);
        // Navigate to the real chat
        //TODO: Fix docRef parsing
        redirectToChat(chatId);
      } catch (error) {
        console.error("[handleAddChat] Error adding chat:", error);
      }
    } else {
      console.log("[handleAddChat] Chat name is empty after sanitization.");
    }
  };

  // Listen for Firestore updates
  useEffect(() => {
    console.log("[Messenger] useEffect: Setting up Firestore listeners.");
    let messageUnsubscribers: (() => void)[] = [];
    const db_collection = "conversations";

    // Use generic listenToCollection for conversations
    const unsubscribe = listenToCollection((convsSnapshot) => {
      console.log(
        `[Messenger] listenToCollection: Received conversations snapshot. Length: ${convsSnapshot.length}`
      );
      // Clean up previous message listeners
      messageUnsubscribers.forEach((unsub) => unsub());
      messageUnsubscribers = [];
      if (!convsSnapshot.length) {
        setConversations([]);
        setLoading(false);
        console.log("[Messenger] No conversations found.");
        return;
      }
      const convs = [];
      convsSnapshot.forEach((chatData) => {
        console.log(`[Messenger] Processing chatData:`, chatData);
        // Use Firestore generics for messages query
        const messagesQuery = query(
          collection(DB, db_collection, chatData.id, "messages"),
          orderBy("createdAt", "desc")
        );
        const unsubMsg = onSnapshot(messagesQuery, (msgSnap) => {
          console.log(
            `[Messenger] onSnapshot: Received messages for chatId "${chatData.id}". Message count: ${msgSnap.size}`
          );
          let lastMessage = "No messages yet";
          let lastMessageTime = null;
          if (!msgSnap.empty) {
            const lastMsgDoc = msgSnap.docs[0];
            lastMessage = lastMsgDoc.data().text || lastMessage;
            lastMessageTime = lastMsgDoc.data().createdAt;
            console.log(
              `[Messenger] Last message for chatId "${chatData.id}": "${lastMessage}" at`,
              lastMessageTime
            );
          } else {
            lastMessageTime = chatData.createdAt
              ? chatData.createdAt
              : new Date();
            if (IS_TEST_LOGGING_ENABLED) {
              console.log(
                `[Messenger] No messages for chatId "${chatData.id}". Using createdAt:`,
                lastMessageTime
              );
            }
          }
          const idx = convs.findIndex((c) => c.id === chatData.id);
          const convObj = { ...chatData, lastMessage, lastMessageTime };
          if (idx >= 0) {
            convs[idx] = convObj;
          } else {
            convs.push(convObj);
          }
          // Sort by most recent activity
          const sortedConvs = [...convs].sort((a, b) => {
            const getTime = (conv: any) => {
              let msgTime = 0;
              if (conv.lastMessageTime) {
                if (conv.lastMessageTime.seconds)
                  msgTime = conv.lastMessageTime.seconds * 1000;
                else if (conv.lastMessageTime instanceof Date)
                  msgTime = conv.lastMessageTime.getTime();
              }
              let createdTime = 0;
              if (conv.createdAt) {
                if (conv.createdAt.seconds)
                  createdTime = conv.createdAt.seconds * 1000;
                else if (conv.createdAt instanceof Date)
                  createdTime = conv.createdAt.getTime();
              }
              return Math.max(msgTime, createdTime);
            };
            return getTime(b) - getTime(a);
          });
          if (IS_TEST_LOGGING_ENABLED) {
            console.log(
              `[Messenger] Sorted conversations:`,
              sortedConvs.map((c) => ({
                id: c.id,
                name: c.name,
                lastMessage: c.lastMessage,
              }))
            );
          }
          setConversations(sortedConvs);
          setLoading(false);
        });
        messageUnsubscribers.push(unsubMsg);
      });
    }, db_collection);

    return () => {
      if (IS_TEST_LOGGING_ENABLED) {
        console.log("[Messenger] useEffect cleanup: Unsubscribing listeners.");
      }
      unsubscribe();
      messageUnsubscribers.forEach((unsub) => unsub());
    };
  }, []);

  if (IS_TEST_LOGGING_ENABLED) {
    console.log(
      `[Messenger] Rendering. loading: ${loading}, conversations: ${conversations.length}, showInput: ${showInput}`
    );
  }

  return (
    <View className="flex-1 bg-gray-50 mt-12">
      {/* Header */}
      <View className="flex-row items-center justify-between px-5 py-4 bg-white border-b border-gray-200">
        <Text className="text-xl font-bold text-gray-900">Messenger</Text>
        {/* Always show edit button */}
        <TouchableOpacity
          onPress={() => {
            console.log(
              "[Messenger] Edit button pressed. Showing input popup."
            );
            setShowInput(true);
          }}
        >
          <FontAwesome name="edit" size={22} color="#4B7B7C" />
        </TouchableOpacity>
      </View>
      {/* Conversation List */}
      {loading ? (
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" color="#4B7B7C" />
        </View>
      ) : conversations.length === 0 ? (
        <View className="flex-1 justify-center items-center">
          <Text className="text-base text-gray-400">No messages</Text>
        </View>
      ) : (
        <ScrollView className="flex-1">
          {conversations.map((conv) => (
            <TouchableOpacity
              key={conv.id}
              className="flex-row items-center px-5 py-4 bg-white border-b border-gray-100"
              onPress={() => {
                console.log(
                  `[Messenger] Conversation pressed. id: "${conv.id}", name: "${conv.name}"`
                );
                redirectToChat(conv.id, conv.name);
              }}
            >
              <Avatar name={conv.name} />
              <View className="flex-1 ml-4">
                <Text className="font-semibold text-base text-gray-900 mb-0.5">
                  {conv.name}
                </Text>
                <Text className="text-sm text-gray-500" numberOfLines={1}>
                  {conv.lastMessage}
                </Text>
              </View>
              <View className="items-end ml-3">
                <Text className="text-xs text-gray-400 mb-1">
                  {conv.createdAt
                    ? new Date(
                        conv.createdAt.seconds
                          ? conv.createdAt.seconds * 1000
                          : conv.createdAt
                      ).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : ""}
                </Text>
                {conv.unreadCount > 0 && (
                  <View className="min-w-[18px] px-1.5 h-[18px] rounded-full bg-blue-600 items-center justify-center mt-0.5">
                    <Text className="text-white font-bold text-xs">
                      {conv.unreadCount}
                    </Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {
        //TODO: Rework this popup
      }
      {/* New Chat Popup */}
      {showInput && (
        <View className="absolute inset-0 bg-white/50 backdrop-blur-xl justify-center items-center">
          <View className="bg-white rounded-xl border p-6 w-72 items-center shadow">
            <TextInput
              value={chatName}
              onChangeText={(text) => {
                console.log(`[Messenger] Chat name input changed: "${text}"`);
                setChatName(sanitizeChatName(text));
              }}
              placeholder="Search for people"
              className="border border-gray-300 rounded-lg p-2.5 w-full bg-gray-100 mb-3"
              autoFocus
            />
            <TouchableOpacity
              onPress={() => {
                if (IS_TEST_LOGGING_ENABLED) {
                  console.log("[Messenger] Add button pressed in popup.");
                }
<<<<<<<< HEAD:project/TrackPeloton/app/(app)/(app-coach)/chat/index.tsx
                handleAddChat();
========
                //TODO: Change to new handleAddChat
                handleAddChatOld();
>>>>>>>> master:project/TrackPeloton/app/(app)/(app-athlete)/chat/index.tsx
              }}
              className="bg-blue-600 py-2 px-8 rounded-lg mb-2"
            >
              <Text className="text-white font-bold">Add</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                if (IS_TEST_LOGGING_ENABLED) {
                  console.log("[Messenger] Cancel button pressed in popup.");
                }
                setShowInput(false);
              }}
              className="py-1.5 px-6"
            >
              <Text className="text-blue-600">Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}
