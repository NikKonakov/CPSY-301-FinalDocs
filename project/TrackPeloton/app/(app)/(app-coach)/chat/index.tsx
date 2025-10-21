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
import { useSession } from "@/context/ctx";
import { addDocument, DB, getDocuments } from "@/firebase/firestoreFunctions";
import { FirebaseAuthUser } from "@/types/auth";
import { Chat } from "@/types/messenger";
import { FontAwesome } from "@expo/vector-icons";
import {
  collection,
  onSnapshot,
  orderBy,
  query,
  Timestamp,
  where,
} from "@react-native-firebase/firestore";
import { TriggerRef } from "@rn-primitives/select";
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

// Returns a pastel color based on the hash of the name.
export function getAvatarColor(name: string) {
  const normalized = (typeof name === "string" ? name : "")
    .trim()
    .toLowerCase();
  let hash = 0;
  for (let i = 0; i < normalized.length; i++) hash += normalized.charCodeAt(i);
  const hue = hash % 360;
  const color = `hsl(${hue}, 70%, 85%)`;
  // console.log(
  //   `[getAvatarColor] name: "${name}", normalized: "${normalized}", color: "${color}"`
  // );
  return color;
}

// Generates a random pastel color.
export function getRandomPastelColor() {
  const hue = Math.floor(Math.random() * 360);
  const color = `hsl(${hue}, 70%, 85%)`;
  // console.log(`[getRandomPastelColor] hue: ${hue}, color: "${color}"`);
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
  const [conversations, setConversations] = useState<Chat[]>([]);
  const [isLoading, setLoading] = useState(true);

  // Firestore user management
  const userArray = useSession().userData as FirebaseAuthUser[];
  const sessionUser = userArray[0] as FirebaseAuthUser;

  //Chat refresh state
  const [refreshChats, setRefreshChats] = useState(0);
  const handleChatRefresh = () => {
    setRefreshChats((prev) => prev + 1);
  };

  // Select component stuff
  const ref = React.useRef<TriggerRef>(null);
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
  function onTouchStart() {
    ref.current?.open();
  }

  // Get all athletes for select
  const [userQueryResults, setUserQueryResults] = useState<FirebaseAuthUser[]>(
    []
  );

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

  const queryUsersByEmail = async (email: string) => {
    return await getDocuments<FirebaseAuthUser>(
      "",
      query(
        collection(DB, "authUsers"),
        where("email", "==", sanitizeChatName(email))
      ),
      IS_TEST_LOGGING_ENABLED
    );
  };

  const handleExistingChat = async (isGroupChat: boolean): Promise<boolean> => {
    const returnedConverastions = await getDocuments<Chat>(
      "",
      query(
        collection(DB, "conversations"),
        where("isGroupChat", "==", isGroupChat),
        where("memberIds", "array-contains", sessionUser?.id)
      ),
      IS_TEST_LOGGING_ENABLED
    );
    return returnedConverastions.length > 0;
  };

  // Handles adding a new chat or redirecting to an existing one.
  const handleAddChat = async (
    memberIds: string[],
    chatname: string = "",
    isGroupChat: boolean = false
  ) => {
    // Sanitize user input before using it
    const trimmedName = sanitizeChatName(chatName.trim());
    if (trimmedName) {
      if (await handleExistingChat(isGroupChat)) {
        Alert.alert(
          "Chat Exists",
          "Error: A chat with these members already exists."
        );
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
            memberIds: [], // Initially empty, can be populated later
            createdAt: Timestamp.now(),
            updatedAt: Timestamp.now(),
            avatarColor: avatarColor, // Store the generated color with the chat
            isGroupChat: false,
            isDeleted: false,
          },
          "conversations"
        );
        if (IS_TEST_LOGGING_ENABLED) {
          console.log(`[handleAddChat] New chat created with id: "${chatId}"`);
        }
        setChatName("");
        setShowInput(false);
        // Navigate to the real chat
        router.push({
          pathname: "/chat/[chatId]",
          params: { chatId: chatId, name: trimmedName },
        });
      } catch (error) {
        console.error("[handleAddChat] Error adding chat:", error);
      }
    } else {
      console.error("[handleAddChat] Chat name is empty after sanitization.");
    }
  };

  useEffect(() => {
    const fetchUsers = async () => {
      const results = await getDocuments<FirebaseAuthUser>(
        "",
        query(collection(DB, "authUsers"), where("role", "==", "athlete"))
      );
      setUserQueryResults(results);
    };
    fetchUsers();
  }, []);

  // Listen for Firestore updates
  useEffect(() => {
    if (IS_TEST_LOGGING_ENABLED) {
      console.log("[Messenger] useEffect: Setting up Firestore listeners.");
    }
    let messageUnsubscribers: (() => void)[] = [];
    // Use generic listenToCollection for conversations
    const unsubscribe = onSnapshot(
      query(
        collection(DB, "conversations"),
        where("isDeleted", "==", false),
        where("memberIds", "array-contains", sessionUser?.id as string),
        orderBy("updatedAt", "desc")
      ),
      (snapshot) => {
        if (IS_TEST_LOGGING_ENABLED) {
          console.log("[Messenger] Firestore snapshot received:", snapshot);
        }
        if (snapshot !== null) {
          const data = snapshot.docs.map(
            (doc) => ({ id: doc.id, ...doc.data() }) as Chat
          );
          if (IS_TEST_LOGGING_ENABLED) {
            console.log("[Messenger] Firestore snapshot received:", data);
          }
          setConversations(data);
        }
        setLoading(false);
        // Set up message listeners for each conversation
      }
    );

    return () => {
      if (IS_TEST_LOGGING_ENABLED) {
        console.log("[Messenger] useEffect cleanup: Unsubscribing listeners.");
      }
      unsubscribe();
      messageUnsubscribers.forEach((unsub) => unsub());
    };
  }, [sessionUser, refreshChats]);

  if (IS_TEST_LOGGING_ENABLED) {
    console.log(
      `[Messenger] Rendering. loading: ${isLoading}, conversations: ${conversations.length}, showInput: ${showInput}`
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
      {isLoading ? (
        <View>
          <SkeletonPreview />
          <SkeletonPreview />
          <SkeletonPreview />
          <SkeletonPreview />
          <SkeletonPreview />
        </View>
      ) : conversations.length === 0 ? (
        <View className="flex-1 justify-center items-center">
          <Text className="text-base text-gray-400">No messages</Text>
        </View>
      ) : (
        <ScrollView className="flex-1">
          {conversations.map((conv: Chat) => (
            <TouchableOpacity
              key={conv.id}
              className="flex-row items-center px-5 py-4 bg-white border-b border-gray-100"
              onPress={() => {
                if (IS_TEST_LOGGING_ENABLED) {
                  console.log(
                    `[Messenger] Conversation pressed. id: "${conv.id}", name: "${conv.name}"`
                  );
                }
                redirectToChat(conv.id, conv.name);
              }}
            >
              <Avatar name={conv.name} />
              <View className="flex-1 ml-4">
                <Text className="font-semibold text-base text-gray-900 mb-0.5">
                  {conv.name}
                </Text>
                <Text className="text-sm text-gray-500" numberOfLines={1}>
                  {
                    //TODO: Add last message preview
                    "No messages yet"
                  }
                </Text>
              </View>
              <View className="items-end ml-3">
                <Text className="text-xs text-gray-400 mb-1">
                  {conv.createdAt?.toDate().toLocaleDateString()}
                </Text>
                {/*
                //TODO: Unread count feature 
                {conv.unreadCount > 0 && (
                  <View className="min-w-[18px] px-1.5 h-[18px] rounded-full bg-blue-600 items-center justify-center mt-0.5">
                    <Text className="text-white font-bold text-xs">
                      {conv.unreadCount}
                    </Text>
                  </View>
                )} */}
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
          <View className="bg-white rounded-xl border p-6 w-72 items-center shadow ">
            <View className="w-full flex flex-row justify-between items-center">
              {/* <TextInput
                value={chatName}
                onChangeText={(text) => {
                  if (IS_TEST_LOGGING_ENABLED) {
                    console.log(
                      `[Messenger] Chat name input changed: "${text}"`
                    );
                  }
                  // setChatName(sanitizeChatName(text));
                }}
                placeholder="Search for people"
                className="border border-gray-300 rounded-lg p-2.5 bg-gray-100 mb-3 w-full"
                onSubmitEditing={async () => {
                  if (IS_TEST_LOGGING_ENABLED) {
                    console.log(
                      `[Messenger] Chat name input submitted: "${chatName}"`
                    );
                  }
                  // setUserQueryResults(await queryUsersByEmail(chatName));
                }}
                returnKeyType="send"
                blurOnSubmit={true}
                autoFocus
              /> */}
              <Select>
                <SelectTrigger
                  ref={ref}
                  className="w-full"
                  onTouchStart={onTouchStart}
                >
                  <SelectValue placeholder="Select User" />
                </SelectTrigger>
                <SelectContent insets={contentInsets} className="">
                  <SelectGroup>
                    <SelectLabel>
                      {sessionUser.role === "coach" ? "Athletes" : "Coaches"}
                      {userQueryResults.map((user) => {
                        return (
                          <SelectItem
                            key={user.id}
                            value={user.id}
                            label={user.name}
                          >
                            {user.name}
                          </SelectItem>
                        );
                      })}
                    </SelectLabel>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </View>
            <TouchableOpacity
              onPress={() => {
                if (IS_TEST_LOGGING_ENABLED) {
                  console.log("[Messenger] Add button pressed in popup.");
                }
                // handleAddChat();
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
                // setShowInput(false);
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
