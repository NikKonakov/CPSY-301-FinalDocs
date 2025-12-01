/**
 * @fileoverview Messenger Main Screen - Chat list and conversation creation
 *
 * Features:
 * - Display list of conversations sorted by most recent activity
 * - Create new chats with athletes or teams
 * - Real-time Firestore listeners for conversations and messages
 * - Avatar generation with consistent colors based on name hash
 * - Chat deletion and management
 * - Group chat support (team-based)
 * - Message preview with unread counts
 * - Sanitized chat names for display
 *
 * Complex Logic:
 * - Real-time listeners for conversations collection
 * - Real-time listeners for messages in each conversation
 * - Chat name sanitization (removes coach name from display)
 * - Avatar color generation from name hash
 * - Conversation sorting by latest message time
 *
 * Context Integration:
 * - Uses ChatContext for shared conversation state
 * - AuthContext for current user information
 *
 * Firestore Structure:
 * - conversations/{conversationId}
 *   - name, memberIds, teamId, createdBy, updatedAt
 *   - messages/{messageId} subcollection
 *
 * TODO: Consider extracting helper functions to utilities:
 * - getAvatarColor, getRandomPastelColor
 * - sanitizeChatName
 * - redirectToChat
 */

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { SkeletonPreview } from '@/components/ui/skeletonUserPrevuiew';
import { IS_TEST_LOGGING_ENABLED } from '@/constants/constants';
import { useSession } from '@/context/authContext';
import { useChatContext } from '@/context/chatContext';
import { useTheme } from '@/context/themeContext';
import {
  addDocument,
  DB,
  getDocuments,
  listenToCollection,
} from '@/firebase/firestoreFunctions';
import { FirebaseAuthUser } from '@/types/authTypes';
import { Chat, ChatX, Message } from '@/types/messengerTypes';
import { Team } from '@/types/teamsTypes';
import { FontAwesome } from '@expo/vector-icons';
import {
  collection,
  onSnapshot,
  orderBy,
  query,
  Timestamp,
  where,
} from '@react-native-firebase/firestore';
import * as Sentry from '@sentry/react-native';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// === UTILITY FUNCTIONS ===
// TODO: Move to @/_utils/chatHelpers for reusability

/**
 * Generate consistent pastel color from name hash
 * Same name always produces same color for visual consistency
 *
 * @param {string} name - User or team name
 * @returns {string} HSL color string in pastel range
 */
export function getAvatarColor(name: string): string {
  const normalized = (typeof name === 'string' ? name : '')
    .trim()
    .toLowerCase();

  // Generate hash from name characters
  let hash = 0;
  for (let i = 0; i < normalized.length; i++) {
    hash += normalized.charCodeAt(i);
  }

  // Convert hash to hue (0-360), use pastel saturation/lightness
  const hue = hash % 360;
  return `hsl(${hue}, 70%, 85%)`;
}

/**
 * Generate random pastel color
 * Used for fallback when name is unavailable
 *
 * @returns {string} Random HSL pastel color
 */
export function getRandomPastelColor(): string {
  const hue = Math.floor(Math.random() * 360);
  return `hsl(${hue}, 70%, 85%)`;
}

/**
 * Avatar component with consistent color coding
 * Displays user icon on colored circular background
 *
 * @param {Object} props
 * @param {string} props.name - User/team name for color generation
 */
function Avatar({ name }: { name: string }) {
  const color = getAvatarColor(name);
  console.log(`[Avatar] Rendering avatar for "${name}" with color "${color}"`);
  return (
    <View
      className="h-11 w-11 items-center justify-center rounded-full"
      style={{ backgroundColor: color }}
    >
      <FontAwesome name="user" size={24} color="#fff" />
    </View>
  );
}

/**
 * Navigate to individual chat screen
 *
 * @param {string} chatId - Firestore conversation document ID
 * @param {string} chatName - Display name for header
 * @param {boolean} isTest - Test mode flag (prevents actual navigation)
 */
export function redirectToChat(
  chatId: string,
  chatName: string = '',
  isTest: boolean = false
) {
  if (isTest) {
    console.log(
      `[redirectToChat] Test mode: Navigating to chat ${chatId} with name "${chatName}"`
    );
    return;
  }

  // Navigate to dynamic [chatId] route
  router.push({
    pathname: `./chat/${chatId}`,
    params: { name: chatName },
  });

  if (isTest) {
    console.log(
      `[redirectToChat] Navigating to chat ${chatId} with name "${chatName}"`
    );
  }
}

// === MAIN COMPONENT ===

/**
 * Messenger - Chat list and conversation creation screen
 *
 * Main features:
 * - Lists all conversations for the current coach
 * - Create new chats with athletes or teams
 * - Real-time updates via Firestore listeners
 * - Message previews and timestamps
 * - Chat sorting by most recent activity
 *
 * State Management:
 * - Uses ChatContext for shared conversation state
 * - Local state for UI (modal, loading, selections)
 *
 * @returns {JSX.Element} Messenger screen with chat list
 */
export default function Messenger() {
  // === UI STATE ===
  /** Show/hide new chat creation modal */
  const [showInput, setShowInput] = useState(false);
  /** Loading state for initial data fetch */
  const [isLoading, setLoading] = useState(true);
  /** Toggle between individual and group chat creation */
  const [selectIsGroupChat, setSelectIsGroupChat] = useState(false);
  /** Available teams for group chat creation */
  const [existingTeams, setExistingTeams] = useState<Team[]>([]);
  /** Selected user(s) or team for new chat */
  const [selectedTeamOrUser, setSelectedTeamOrUser] = useState<
    FirebaseAuthUser[] | Team[] | null
  >(null);

  // === CONTEXT STATE ===
  /** Shared conversation state from ChatContext */
  const { selectedChat, setSelectedChat, conversations, setConversations } =
    useChatContext();

  /** Current authenticated user */
  const [sessionUser] = useState<FirebaseAuthUser>(
    useSession().userData as FirebaseAuthUser
  );

  const { theme } = useTheme();
  const isDark = theme === 'dark';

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

  // Get all athletes for select
  const [userQueryResults, setUserQueryResults] = useState<FirebaseAuthUser[]>(
    []
  );

  // Sanitizes chat name to prevent injection and limit length.
  const sanitizeChatName = (input: string): string => {
    // Allow only letters, numbers, spaces, and basic punctuation, max 32 chars
    const safeInput = input.replace(/[^a-zA-Z0-9\s.,!?@#-]/g, '');
    return safeInput.substring(0, 32);
  };

  const handleExistingChat = async (
    targetUserIds: string[],
    isGroupChat: boolean
  ): Promise<Chat | null> => {
    // Guard check for sessionUser
    if (!sessionUser?.id) {
      console.error('[handleExistingChat] sessionUser is not available');
      return null;
    }

    // Get all conversations where the current user is a member
    // const returnedConversations = await getDocuments<Chat>(
    //   "conversations",
    //   query(
    //     collection(DB, "conversations"),
    //     where("isGroupChat", "==", isGroupChat),
    //     where("memberIds", "array-contains", sessionUser.id)
    //   ),
    //   IS_TEST_LOGGING_ENABLED
    // );

    const returnedConversations = await getDocuments<Chat>(
      'conversations',
      query(collection(DB, 'conversations')),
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
    inputObject: FirebaseAuthUser[] | Team[] | null,
    chatname: string = '',
    isGroupChat: boolean = false
  ) => {
    // Validate input
    if (!inputObject || inputObject.length === 0) {
      Alert.alert('No Members Selected', 'Please select at least one member.');
      if (IS_TEST_LOGGING_ENABLED) {
        console.error('[handleAddChat] No members selected.', inputObject);
      }
      return;
    }

    // Sanitize user input before using it
    let trimmedName;
    try {
      trimmedName = sanitizeChatName(chatname.trim());
    } catch (error) {
      console.warn('[handleAddChat] Error sanitizing chat name:', error);
      trimmedName = '';
    }
    let userIds: string[] = [];
    console.log(`[handleAddChat] P1:`, inputObject);
    if (!isGroupChat) {
      trimmedName = `${sessionUser?.name} & ${inputObject[0]?.name}`;
      //Casting type because we know it's a user array in this case
      (inputObject as FirebaseAuthUser[]).forEach((member) => {
        userIds.push(member.id);
      });
    } else {
      trimmedName = `${inputObject[0]?.name}'s Group Chat`;
      (inputObject as Team[]).forEach((team) => {
        userIds = userIds.concat(team.memberIds);
      });
    }
    const existingChat = await handleExistingChat(userIds, isGroupChat);
    if (existingChat !== null) {
      Alert.alert('Chat Exists', 'Redirecting to existing chat.');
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
          id: '', // Firestore will auto-generate the ID
          name: trimmedName,
          memberIds: [...userIds, sessionUser?.id as string],
          createdAt: Timestamp.now(),
          updatedAt: Timestamp.now(),
          avatarColor: avatarColor, // Store the generated color with the chat
          isGroupChat: isGroupChat,
          isDeleted: false,
        },
        'conversations'
      );
      if (IS_TEST_LOGGING_ENABLED) {
        console.log(`[handleAddChat] New chat created with id: "${chatId}"`);
      }
      setShowInput(false);
      // Navigate to the real chat
      handleLocalReroute(chatId, trimmedName);
    } catch (error) {
      console.error('[handleAddChat] Error adding chat:', error);
      Sentry.captureException(error, {
        tags: {
          feature: 'messenger',
          action: 'add-chat',
        },
        extra: {
          isGroupChat: isGroupChat,
          targetUserCount: inputObject?.length || 0,
        },
      });
      Alert.alert('Error', 'Failed to create chat. Please try again.');
    }
  };

  // Fetch users for select dropdown
  useEffect(() => {
    const fetchUsers = async () => {
      setUserQueryResults(
        await getDocuments<FirebaseAuthUser>(
          '',
          query(collection(DB, 'authUsers'), where('role', '==', 'athlete'))
        )
      );
    };
    fetchUsers();
  }, []);

  // Fetch existing teams for the user
  useEffect(() => {
    const fetchTeams = async () => {
      setExistingTeams(
        await getDocuments<Team>(
          '',
          query(
            collection(DB, 'teams'),
            where('coachId', '==', sessionUser?.id)
          )
        )
      );
      if (IS_TEST_LOGGING_ENABLED) {
        console.log(
          `[Messenger] Fetched existing teams for user ${sessionUser?.id}`
        );
      }
    };
    fetchTeams();
  }, [sessionUser?.id]);

  // Listen for Firestore updates
  useEffect(() => {
    // Guard: Don't set up listeners if sessionUser is not available
    if (!sessionUser?.id) {
      if (IS_TEST_LOGGING_ENABLED) {
        console.log(
          '[Messenger] useEffect: Skipping - sessionUser not available yet'
        );
      }
      setLoading(false);
      return;
    }

    if (IS_TEST_LOGGING_ENABLED) {
      console.log('[Messenger] useEffect: Setting up Firestore listeners.');
    }

    let messageUnsubscribers: (() => void)[] = [];

    // Listen to conversations using optimized listenToCollection
    const conversationsUnsubscribe = listenToCollection<Chat>(
      (conversations: Chat[]) => {
        if (IS_TEST_LOGGING_ENABLED) {
          console.log(
            '[Messenger] Conversations update received:',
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
              collection(DB, 'conversations', conv.id, 'messages'),
              orderBy('createdAt', 'asc')
            ),
            (msgSnapshot) => {
              const messages = msgSnapshot.docs.map(
                (doc: FirebaseFirestoreTypes.QueryDocumentSnapshot) =>
                  ({ ...doc.data(), id: doc.id }) as Message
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
                  feature: 'messenger',
                  action: 'listen-messages',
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
      'conversations',
      query(
        collection(DB, 'conversations'),
        where('memberIds', 'array-contains', sessionUser?.id),
        where('isDeleted', '==', false)
      ),
      IS_TEST_LOGGING_ENABLED
    );

    return () => {
      if (IS_TEST_LOGGING_ENABLED) {
        console.log('[Messenger] useEffect cleanup: Unsubscribing listeners.');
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
    <View className={`flex-1 ${isDark ? 'bg-slate-950' : 'bg-gray-50'} pt-12`}>
      {/* Header */}
      <View
        className={`flex-row items-center justify-between border-b px-5 py-4 ${
          isDark
            ? 'border-neutral-800 bg-neutral-900'
            : 'border-gray-200 bg-white'
        }`}
      >
        <Text
          className={`text-xl font-bold ${
            isDark ? 'text-slate-50' : 'text-gray-900'
          }`}
        >
          Messenger
        </Text>
        <TouchableOpacity
          onPress={() => {
            console.log(
              '[Messenger] Edit button pressed. Showing input popup.'
            );
            setShowInput(true);
          }}
        >
          <FontAwesome
            name="edit"
            size={22}
            color={isDark ? '#e5e7eb' : '#4B7B7C'}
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
        <View className="flex-1 items-center justify-center">
          <Text
            className={`text-base ${
              isDark ? 'text-slate-500' : 'text-gray-400'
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
                className={`flex-row items-center border-b px-5 py-4 ${
                  isDark
                    ? 'border-neutral-800 bg-neutral-900'
                    : 'border-gray-100 bg-white'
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
                <View className="ml-4 flex-1">
                  <Text
                    className={`mb-0.5 text-base font-semibold ${
                      isDark ? 'text-slate-50' : 'text-gray-900'
                    }`}
                  >
                    {conv.isGroupChat
                      ? conv.name || 'Unnamed Group Chat'
                      : conv.name || 'Direct Message'}
                  </Text>
                  <Text
                    className={`text-sm ${
                      isDark ? 'text-slate-400' : 'text-gray-500'
                    }`}
                    numberOfLines={1}
                  >
                    {lastMessage?.content || 'No messages yet'}
                  </Text>
                </View>
                <View className="ml-3 items-end">
                  <Text
                    className={`mb-1 text-xs ${
                      isDark ? 'text-slate-500' : 'text-gray-400'
                    }`}
                  >
                    {conv.createdAt?.toDate().toLocaleDateString()}
                  </Text>
                  {conv.unreadCount && conv.unreadCount > 0 && (
                    <View className="mt-0.5 h-[18px] min-w-[18px] items-center justify-center rounded-full bg-blue-600 px-1.5">
                      <Text className="text-xs font-bold text-white">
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
          className={`absolute inset-0 items-center justify-center ${
            isDark ? 'bg-black/70' : 'bg-white/50'
          } backdrop-blur-xl`}
        >
          <View
            className={`w-72 items-center rounded-xl border p-6 shadow ${
              isDark
                ? 'border-white/10 bg-neutral-900'
                : 'border-gray-200 bg-white'
            }`}
          >
            <View className="flex w-full flex-row items-center justify-between">
              <Select
                onValueChange={(option) => {
                  const objectId = option?.value;
                  if (objectId) {
                    if (IS_TEST_LOGGING_ENABLED) {
                      console.log(`[Messenger] User selected: ${objectId}`);
                    }
                    const selectedUser = userQueryResults.find(
                      (u) => u.id === objectId
                    );
                    const selectedTeam = existingTeams.find(
                      (t) => t.id === objectId
                    );
                    // Append functionality to include multiple users
                    if (selectedUser) {
                      setSelectedTeamOrUser([selectedUser]);
                      setSelectIsGroupChat(false);
                      if (IS_TEST_LOGGING_ENABLED) {
                        console.log(`[Messenger] Selected chat users:`, [
                          selectedUser,
                        ]);
                      }
                    } else if (selectedTeam) {
                      setSelectedTeamOrUser([selectedTeam]);
                      setSelectIsGroupChat(true);
                      if (IS_TEST_LOGGING_ENABLED) {
                        console.log(`[Messenger] Selected chat users:`, [
                          selectedTeam,
                        ]);
                      }
                    }
                  }
                }}
              >
                <SelectTrigger
                  className={`mb-4 w-full rounded-md border ${
                    isDark
                      ? 'border-slate-600 bg-neutral-900'
                      : 'border-slate-400 bg-white'
                  }`}
                >
                  <SelectValue
                    className={`text-sm ${
                      isDark ? 'text-slate-100' : 'text-foreground'
                    }`}
                    placeholder="Select a user"
                  />
                </SelectTrigger>
                <SelectContent
                  insets={contentInsets}
                  className={`mt-4 w-full rounded-md border ${
                    isDark
                      ? 'border-slate-600 bg-neutral-900'
                      : 'border-slate-400 bg-white'
                  }`}
                >
                  <SelectGroup>
                    <SelectLabel
                      className={isDark ? 'text-slate-200' : 'text-slate-700'}
                    >
                      {sessionUser.role === 'coach'
                        ? 'Your Athletes'
                        : ' Your Coaches'}
                    </SelectLabel>
                    {userQueryResults.map((user) => (
                      <SelectItem
                        key={user.id}
                        label={user.name || user.email}
                        value={user.id}
                        className={isDark ? 'bg-neutral-900' : 'bg-white'}
                      >
                        {user.name || user.email}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                  {existingTeams.length > 0 && (
                    <SelectGroup>
                      <SelectLabel
                        className={isDark ? 'text-slate-200' : 'text-slate-700'}
                      >
                        Your Teams
                      </SelectLabel>
                      {existingTeams.map((team) => (
                        <SelectItem
                          key={team.id}
                          label={team.name || team.id}
                          value={team.id}
                          className={
                            isDark ? 'text-slate-100' : 'text-slate-900'
                          }
                        >
                          {team.name || team.id}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  )}
                </SelectContent>
              </Select>
            </View>
            <TouchableOpacity
              onPress={() => {
                if (IS_TEST_LOGGING_ENABLED) {
                  console.log('[Messenger] Add button pressed in popup.');
                }
                handleAddChat(selectedTeamOrUser, '', selectIsGroupChat);
              }}
              className="mb-2 rounded-lg bg-blue-600 px-8 py-2"
            >
              <Text className="font-bold text-white">Add</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                if (IS_TEST_LOGGING_ENABLED) {
                  console.log('[Messenger] Cancel button pressed in popup.');
                }
                setShowInput(false);
              }}
              className="px-6 py-1.5"
            >
              <Text
                className={
                  isDark ? 'font-medium text-blue-300' : 'text-blue-600'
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
