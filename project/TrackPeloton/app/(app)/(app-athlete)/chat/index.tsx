/**
 * @fileoverview Athlete Messenger - Chat list and creation screen
 *
 * Features:
 * - Real-time chat list with latest messages
 * - Create new chats with coaches or teammates
 * - Avatar colors based on name hash
 * - Unread message indicators (TODO)
 * - Search/filter chats (TODO)
 *
 * Similar to coach messenger but athlete-focused:
 * - Chat with assigned coaches
 * - Chat with teammates
 * - Team-based conversations
 *
 * Data Sources:
 * - Firestore: chats collection (real-time listeners)
 * - Firestore: users collection (for chat creation)
 *
 * TODO: Add unread message counts
 * TODO: Implement chat search
 * TODO: Add chat archiving
 * TODO: Show online status indicators
 * TODO: Extract utility functions to shared file
 *
 * Navigation: Accessed from athlete chat tab
 */

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SkeletonPreview } from "@/components/ui/skeletonUserPrevuiew";
import { IS_TEST_LOGGING_ENABLED } from "@/constants/constants";
import { useSession } from "@/context/authContext";
import { useChatContext } from "@/context/chatContext";
import {
  addDocument,
  DB,
  getDocuments,
  listenToCollection,
} from "@/firebase/firestoreFunctions";
import { FirebaseAuthUser } from "@/types/authTypes";
import { Chat, ChatX, Message } from "@/types/messengerTypes";
import { FontAwesome } from "@expo/vector-icons";
import {
  collection,
  onSnapshot,
  orderBy,
  query,
  Timestamp,
  where,
} from "@react-native-firebase/firestore";
import * as Sentry from "@sentry/react-native";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/context/themeContext";

/**
 * getAvatarColor - Generates consistent pastel color from name hash
 *
 * Creates deterministic color for each unique name
 * Same name always produces same color
 *
 * TODO: Move to shared utilities file
 *
 * @param name - User or team name
 * @returns HSL color string (pastel)
 */
export function getAvatarColor(name: string): string {
  const normalized = (typeof name === "string" ? name : "")
    .trim()
    .toLowerCase();

  let hash = 0;
  for (let i = 0; i < normalized.length; i++) {
    hash += normalized.charCodeAt(i);
  }

  const hue = hash % 360;
  return `hsl(${hue}, 70%, 85%)`;
}

/**
 * getRandomPastelColor - Generates random pastel color
 *
 * Used for fallback when name is unavailable
 *
 * TODO: Move to shared utilities file
 *
 * @returns HSL color string (pastel)
 */
export function getRandomPastelColor(): string {
  const hue = Math.floor(Math.random() * 360);
  return `hsl(${hue}, 70%, 85%)`;
}

/**
 * Avatar - User/team avatar with colored background
 *
 * Displays user icon with consistent color based on name
 *
 * @param name - User or team name for color generation
 */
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

/**
 * redirectToChat - Navigates to individual chat screen
 *
 * Opens chat conversation with specified ID
 * Passes chat name as parameter for header display
 *
 * @param chatId - Firestore chat document ID
 * @param chatName - Display name for chat header
 * @param isTest - Test mode flag (prevents actual navigation)
 */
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
    pathname: `./chat/${chatId}`,
    params: { name: chatName },
  });
  if (IS_TEST_LOGGING_ENABLED) {
    console.log(
      `[redirectToChat] Navigating to chat ${chatId} with name "${chatName}"`
    );
  }
}

/**
 * Messenger - Main chat list component
 *
 * State:
 * - showInput: Controls visibility of chat creation modal
 * - users: Available users for chat creation
 * - chats: All chat conversations (real-time from Firestore)
 */
export default function Messenger() {
  /** Controls chat creation modal visibility */
  const [showInput, setShowInput] = useState(false);
  const [isLoading, setLoading] = useState(true);
  const [selectedTeamOrUser, setSelectedTeamOrUser] = useState<
    FirebaseAuthUser[] | null
  >(null);

  // Use context state instead of local state
  const { selectedChat, setSelectedChat, conversations, setConversations } =
    useChatContext();

  // Firestore user management
  const sessionUser = useSession().userData as FirebaseAuthUser;

  const { theme } = useTheme();
  const isDark = theme === "dark";

  // Helper function to get conversations as sorted array
  const getConversationsArray = (): ChatX[] => {
    return Array.from(conversations.values()).sort((a, b) => {
      const aTime = a.lastMessageTime || a.updatedAt;
      const bTime = b.lastMessageTime || b.updatedAt;
      return (bTime?.toMillis() || 0) - (aTime?.toMillis() || 0);
    });
  };

  //Chat refresh state
  const [refreshChats, setRefreshChats] = useState(0);
  const handleChatRefresh = () => {
    setRefreshChats((prev) => prev + 1);
  };
  const handleLocalReroute = (chatId: string, chatName: string) => {
    handleChatRefresh();
    setSelectedChat(conversations.get(chatId) as ChatX);
    if (IS_TEST_LOGGING_ENABLED) {
      console.log(`[handleLocalReroute] Selected chat set:`, selectedChat);
      console.log(
        `[handleLocalReroute] Actual chat object:`,
        conversations.get(chatId)
      );
    }
    redirectToChat(chatId, chatName);
  };

  // Select component stuff
  const insets = useSafeAreaInsets();
  const contentInsets = {
    top: insets.top,
    bottom: Platform.select({
      ios: insets.bottom,
      android: insets.bottom + 24,
    }),
    left: 12,
    right: 12,
  };

  // Get all coaches for select
  const [userQueryResults, setUserQueryResults] = useState<FirebaseAuthUser[]>(
    []
  );

  // Sanitizes chat name to prevent injection and limit length.
  const sanitizeChatName = (input: string): string => {
    // Allow only letters, numbers, spaces, and basic punctuation, max 32 chars
    const safeInput = input.replace(/[^a-zA-Z0-9\s.,!?@#-]/g, "");
    return safeInput.substring(0, 32);
  };

  const handleExistingChat = async (
    targetUserIds: string[],
    isGroupChat: boolean
  ): Promise<Chat | null> => {
    // Guard check for sessionUser
    if (!sessionUser?.id) {
      console.error("[handleExistingChat] sessionUser is not available");
      return null;
    }

    // Get all conversations where the current user is a member
    const returnedConversations = await getDocuments<Chat>(
      "",
      query(
        collection(DB, "conversations"),
        where("isGroupChat", "==", isGroupChat),
        where("memberIds", "array-contains", sessionUser.id)
      ),
      IS_TEST_LOGGING_ENABLED
    );

    // For direct messages (1-on-1), check if a chat exists with exactly these 2 users
    if (!isGroupChat && targetUserIds.length === 1) {
      const existingChat = returnedConversations.find((chat) => {
        // Chat should have exactly 2 members: current user + target user
        return (
          chat.memberIds.length === 2 &&
          chat.memberIds.includes(targetUserIds[0])
        );
      });
      return existingChat || null;
    }

    // For group chats, check if a chat exists with the exact same members
    if (isGroupChat) {
      const allMemberIds = [sessionUser?.id, ...targetUserIds].sort();
      const existingChat = returnedConversations.find((chat) => {
        const chatMemberIds = [...chat.memberIds].sort();
        return (
          chatMemberIds.length === allMemberIds.length &&
          chatMemberIds.every((id, index) => id === allMemberIds[index])
        );
      });
      return existingChat || null;
    }

    return null;
  };

  // Handles adding a new chat or redirecting to an existing one.
  const handleAddChat = async (
    inputObject: FirebaseAuthUser[] | null,
    chatname: string = ""
  ) => {
    const isGroupChat = false; // Athletes only create 1-on-1 chats with coaches

    // Validate input
    if (!inputObject || inputObject.length === 0) {
      Alert.alert("No Coach Selected", "Please select a coach.");
      if (IS_TEST_LOGGING_ENABLED) {
        console.error("[handleAddChat] No coach selected.", inputObject);
      }
      return;
    }

    // Sanitize user input before using it
    let trimmedName;
    try {
      trimmedName = sanitizeChatName(chatname.trim());
    } catch (error) {
      console.warn("[handleAddChat] Error sanitizing chat name:", error);
      trimmedName = "";
    }
    let userIds: string[] = [];
    console.log(`[handleAddChat] P1:`, inputObject);

    // Create chat name with athlete & coach names
    trimmedName = `${sessionUser?.name} & ${inputObject[0]?.name}`;
    inputObject.forEach((member) => {
      userIds.push(member.id);
    });

    const existingChat = await handleExistingChat(userIds, isGroupChat);
    if (existingChat !== null) {
      Alert.alert("Chat Exists", "Redirecting to existing chat.");
      handleLocalReroute(existingChat.id, existingChat.name);
      return;
    }
    try {
      const avatarColor = getRandomPastelColor();
      if (IS_TEST_LOGGING_ENABLED)
        console.log(
          `[handleAddChat] Creating new chat with name: "${trimmedName}", avatarColor: "${avatarColor}"`
        );

      const chatId = await addDocument<Chat>(
        {
          id: "", // Firestore will auto-generate the ID
          name: trimmedName,
          memberIds: [...userIds, sessionUser?.id as string],
          createdAt: Timestamp.now(),
          updatedAt: Timestamp.now(),
          avatarColor: avatarColor, // Store the generated color with the chat
          isGroupChat: isGroupChat,
          isDeleted: false,
        },
        "conversations"
      );
      if (IS_TEST_LOGGING_ENABLED) {
        console.log(`[handleAddChat] New chat created with id: "${chatId}"`);
      }
      setShowInput(false);
      // Navigate to the real chat
      handleLocalReroute(chatId, trimmedName);
    } catch (error) {
      console.error("[handleAddChat] Error adding chat:", error);
      Sentry.captureException(error, {
        tags: {
          feature: "messenger",
          action: "add-chat",
          role: "athlete",
        },
        extra: {
          targetUserCount: inputObject?.length || 0,
        },
      });
      Alert.alert("Error", "Failed to create chat. Please try again.");
    }
  };

  // Fetch coaches for select dropdown
  useEffect(() => {
    const fetchUsers = async () => {
      setUserQueryResults(
        await getDocuments<FirebaseAuthUser>(
          "",
          query(collection(DB, "authUsers"), where("role", "==", "coach"))
        )
      );
    };
    fetchUsers();
  }, []);

  // Listen for Firestore updates
  useEffect(() => {
    // Guard: Don't set up listeners if sessionUser is not available
    if (!sessionUser?.id) {
      if (IS_TEST_LOGGING_ENABLED) {
        console.log(
          "[Messenger] useEffect: Skipping - sessionUser not available yet"
        );
      }
      setLoading(false);
      return;
    }

    if (IS_TEST_LOGGING_ENABLED) {
      console.log("[Messenger] useEffect: Setting up Firestore listeners.");
    }

    let messageUnsubscribers: (() => void)[] = [];

    // Listen to conversations using optimized listenToCollection
    const conversationsUnsubscribe = listenToCollection<Chat>(
      (conversations: Chat[]) => {
        if (IS_TEST_LOGGING_ENABLED) {
          console.log(
            "[Messenger] Conversations update received:",
            conversations
          );
        }

        // Sort conversations by updatedAt in-memory (avoids composite index requirement)
        const sortedConversations = [...conversations].sort((a, b) => {
          const aTime = a.updatedAt?.toMillis() || 0;
          const bTime = b.updatedAt?.toMillis() || 0;
          return bTime - aTime; // descending order (newest first)
        });

        // Initialize conversations in Map with empty messages
        sortedConversations.forEach((conv: Chat) => {
          setConversations((prev) => {
            const newMap = new Map(prev);
            newMap.set(conv.id, {
              ...conv,
              messages: [],
              lastMessageTime: conv.updatedAt,
            });
            return newMap;
          });
        });

        // Clean up old message listeners
        messageUnsubscribers.forEach((unsub) => unsub());

        // Set up message listeners for each conversation
        messageUnsubscribers = sortedConversations.map((conv: Chat) => {
          return onSnapshot(
            query(
              collection(DB, "conversations", conv.id, "messages"),
              orderBy("createdAt", "asc")
            ),
            (msgSnapshot) => {
              const messages = msgSnapshot.docs.map(
                (doc: any) => ({ ...doc.data(), id: doc.id }) as Message
              );

              // Update messages for this specific conversation
              setConversations((prev) => {
                const newMap = new Map(prev);
                const existing = newMap.get(conv.id);
                if (existing) {
                  const sortedMessages = messages.sort(
                    (a: Message, b: Message) =>
                      (a.createdAt?.toMillis() || 0) -
                      (b.createdAt?.toMillis() || 0)
                  );
                  newMap.set(conv.id, {
                    ...existing,
                    messages: sortedMessages,
                    lastMessageTime:
                      sortedMessages[sortedMessages.length - 1]?.createdAt ||
                      existing.updatedAt,
                  });
                }
                return newMap;
              });

              if (IS_TEST_LOGGING_ENABLED) {
                console.log(
                  `[chatId: ${conv.id}] Updated with ${messages.length} messages.`
                );
              }
            },
            (error) => {
              console.error(
                `[chatId: ${conv.id}] Error listening to messages:`,
                error
              );
              Sentry.captureException(error, {
                tags: {
                  feature: "messenger",
                  action: "listen-messages",
                  role: "athlete",
                },
                extra: {
                  chatId: conv.id,
                  chatName: conv.name,
                },
              });
            }
          );
        });

        setLoading(false);
      },
      "conversations",
      query(
        collection(DB, "conversations"),
        where("memberIds", "array-contains", sessionUser.id),
        where("isDeleted", "==", false)
      ),
      IS_TEST_LOGGING_ENABLED
    );

    return () => {
      if (IS_TEST_LOGGING_ENABLED) {
        console.log("[Messenger] useEffect cleanup: Unsubscribing listeners.");
      }
      conversationsUnsubscribe();
      messageUnsubscribers.forEach((unsub) => unsub());
    };
  }, [sessionUser, refreshChats, setConversations]);

  // Get sorted conversations array for rendering
  const conversationsArray = getConversationsArray();

  if (IS_TEST_LOGGING_ENABLED) {
    console.log(
      `[Messenger] Rendering. loading: ${isLoading}, conversations: ${conversationsArray.length}, showInput: ${showInput}`
    );
  }

  return (
    <View
      className={`flex-1 ${
        isDark ? "bg-slate-950" : "bg-gray-50"
      } pt-12`}
    >
      {/* Header */}
      <View
        className={`flex-row items-center justify-between px-5 py-4 border-b ${
          isDark
            ? "bg-neutral-900 border-neutral-800"
            : "bg-white border-gray-200"
        }`}
      >
        <Text
          className={`text-xl font-bold ${
            isDark ? "text-slate-50" : "text-gray-900"
          }`}
        >
          Messenger
        </Text>
        {/* Always show edit button */}
        <TouchableOpacity
          onPress={() => {
            console.log(
              "[Messenger] Edit button pressed. Showing input popup."
            );
            setShowInput(true);
          }}
        >
          <FontAwesome
            name="edit"
            size={22}
            color={isDark ? "#e5e7eb" : "#4B7B7C"}
          />
        </TouchableOpacity>
      </View>
      {/* Conversation List */}
      {isLoading ? (
        <View>
          <SkeletonPreview />
          <SkeletonPreview />
          <SkeletonPreview />
          <SkeletonPreview />
          <SkeletonPreview />
        </View>
      ) : conversationsArray.length === 0 ? (
        <View className="flex-1 justify-center items-center">
          <Text
            className={`text-base ${
              isDark ? "text-slate-500" : "text-gray-400"
            }`}
          >
            No messages
          </Text>
        </View>
      ) : (
        <ScrollView className="flex-1">
          {conversationsArray.map((conv: ChatX) => {
            const lastMessage = conv.messages[conv.messages.length - 1];
            return (
              <TouchableOpacity
                key={conv.id}
                className={`flex-row items-center px-5 py-4 border-b ${
                  isDark
                    ? "bg-neutral-900 border-neutral-800"
                    : "bg-white border-gray-100"
                }`}
                onPress={() => {
                  if (IS_TEST_LOGGING_ENABLED) {
                    console.log(
                      `[Messenger] Conversation pressed. id: "${conv.id}", name: "${conv.name}"`
                    );
                  }
                  handleLocalReroute(conv.id, conv.name);
                }}
              >
                <Avatar name={conv.name} />
                <View className="flex-1 ml-4">
                  <Text
                    className={`font-semibold text-base mb-0.5 ${
                      isDark ? "text-slate-50" : "text-gray-900"
                    }`}
                  >
                    {conv.isGroupChat
                      ? conv.name || "Unnamed Group Chat"
                      : conv.name || "Direct Message"}
                  </Text>
                  <Text
                    className={`text-sm ${
                      isDark ? "text-slate-400" : "text-gray-500"
                    }`}
                    numberOfLines={1}
                  >
                    {lastMessage?.content || "No messages yet"}
                  </Text>
                </View>
                <View className="items-end ml-3">
                  <Text
                    className={`text-xs mb-1 ${
                      isDark ? "text-slate-500" : "text-gray-400"
                    }`}
                  >
                    {conv.createdAt?.toDate().toLocaleDateString()}
                  </Text>
                  {conv.unreadCount && conv.unreadCount > 0 && (
                    <View className="min-w-[18px] px-1.5 h-[18px] rounded-full bg-blue-600 items-center justify-center mt-0.5">
                      <Text className="text-white font-bold text-xs">
                        {conv.unreadCount}
                      </Text>
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}

      {/* New Chat Popup */}
      {showInput && (
        <View
          className={`absolute inset-0 justify-center items-center ${
            isDark ? "bg-black/70" : "bg-white/50"
          } backdrop-blur-xl`}
        >
          <View
            className={`rounded-xl border p-6 w-72 items-center shadow ${
              isDark
                ? "bg-neutral-900 border-white/10"
                : "bg-white border-gray-200"
            }`}
          >
            <View className="w-full flex flex-row justify-between items-center">
              <Select
                onValueChange={(option) => {
                  const objectId = option?.value;
                  if (objectId) {
                    if (IS_TEST_LOGGING_ENABLED) {
                      console.log(`[Messenger] Coach selected: ${objectId}`);
                    }
                    const selectedUser = userQueryResults.find(
                      (u) => u.id === objectId
                    );
                    if (selectedUser) {
                      setSelectedTeamOrUser([selectedUser]);
                      if (IS_TEST_LOGGING_ENABLED) {
                        console.log(`[Messenger] Selected coach:`, [
                          selectedUser,
                        ]);
                      }
                    }
                  }
                }}
              >
                <SelectTrigger
                  className={`w-full border rounded-md mb-4 ${
                    isDark
                      ? "border-slate-600 bg-neutral-900"
                      : "border-slate-400 bg-white"
                  }`}
                >
                  <SelectValue
                    className={`text-sm ${
                      isDark ? "text-slate-100" : "text-foreground"
                    }`}
                    placeholder="Select a coach"
                  />
                </SelectTrigger>
                <SelectContent
                  insets={contentInsets}
                  className={`w-full border rounded-md mt-4 ${
                    isDark
                      ? "border-slate-600 bg-neutral-900"
                      : "border-slate-400 bg-white"
                  }`}
                >
                  <SelectGroup>
                    <SelectLabel
                      className={isDark ? "text-slate-200" : "text-slate-700"}
                    >
                      Your Coaches
                    </SelectLabel>
                    {userQueryResults.map((user) => (
                      <SelectItem
                        key={user.id}
                        label={user.name || user.email}
                        value={user.id}
                        className={isDark ? "bg-neutral-900" : "bg-white"}
                      >
                        {user.name || user.email}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </View>
            <TouchableOpacity
              onPress={() => {
                if (IS_TEST_LOGGING_ENABLED) {
                  console.log("[Messenger] Add button pressed in popup.");
                }
                handleAddChat(selectedTeamOrUser, "");
              }}
              className="bg-blue-600 py-2 px-8 rounded-lg mb-2"
            >
              <Text className="text-white font-bold">Add</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                if (IS_TEST_LOGGING_ENABLED) {
                  console.log(
                    "[Messenger] Cancel button pressed in popup."
                  );
                }
                setShowInput(false);
              }}
              className="py-1.5 px-6"
            >
              <Text
                className={
                  isDark ? "text-blue-300 font-medium" : "text-blue-600"
                }
              >
                Cancel
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}