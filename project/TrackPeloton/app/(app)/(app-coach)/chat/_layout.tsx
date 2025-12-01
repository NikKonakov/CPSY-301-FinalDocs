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

import { getAvatarColor } from '@/app/(app)/(app-coach)/chat/index';
import { ChatProvider, useChatContext } from '@/context/chatContext';
import { useTheme } from '@/context/themeContext';
import { cn } from '@/lib/utils';
import { FontAwesome } from '@expo/vector-icons';
import { Stack } from 'expo-router';
import React, { useState } from 'react';
import { StatusBar, Text, TouchableOpacity, View } from 'react-native';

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
  const { theme } = useTheme();
  const isDark = theme === 'dark';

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
        console.error('Failed to delete chat:', error);
      }
    }
  };

  return (
    <View className="max-w-full flex-1 flex-row items-center justify-between">
      {/* Avatar and Info */}
      <View className="min-w-0 flex-1 flex-row items-center">
        <View
          className="mr-2.5 h-9 w-9 items-center justify-center rounded-full"
          style={{ backgroundColor: getAvatarColor(name as string) }}
        >
          <FontAwesome name="user" size={20} color="#fff" />
        </View>
        <View className="min-w-0 flex-1">
          <Text
            className={cn(
              'text-base font-semibold',
              isDark ? 'text-slate-50' : 'text-gray-900'
            )}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {name || 'Team'}
          </Text>
          <Text
            className={cn(
              'mt-0.5 text-xs',
              isDark ? 'text-slate-400' : 'text-gray-500'
            )}
          >
            {members} member{members > 1 ? 's' : ''}
          </Text>
        </View>
      </View>

      {/* Info Button */}
      <TouchableOpacity
        onPress={() => setInfoVisible(!infoVisible)}
        className="ml-2"
      >
        <View
          className={cn(
            'h-8 w-8 items-center justify-center rounded-full',
            isDark ? 'bg-slate-700' : 'bg-gray-200'
          )}
        >
          <Text
            className={cn(
              'text-base font-bold',
              isDark ? 'text-teal-200' : 'text-teal-700'
            )}
          >
            i
          </Text>
        </View>
      </TouchableOpacity>

      {/* Info Popup */}
      {infoVisible && (
        <View
          className="absolute right-4 top-12 z-50"
          style={{ elevation: 10 }}
        >
          <View
            className={cn(
              'min-w-[260px] rounded-xl border p-4 shadow-lg',
              isDark
                ? 'border-slate-700 bg-slate-900'
                : 'border-gray-200 bg-white'
            )}
          >
            <TouchableOpacity
              className={cn(
                'mb-2 w-full items-center rounded-lg px-3 py-2',
                isDark ? 'bg-slate-800' : 'bg-gray-100'
              )}
              onPress={() => setInfoVisible(false)}
            >
              <Text
                className={cn(
                  'text-base',
                  isDark ? 'text-slate-100' : 'text-gray-900'
                )}
              >
                Create group chat with {name}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              className={cn(
                'mb-2 w-full items-center rounded-lg px-3 py-2',
                isDark ? 'bg-slate-800' : 'bg-gray-100'
              )}
              onPress={() => setInfoVisible(false)}
            >
              <Text
                className={cn(
                  'text-base',
                  isDark ? 'text-slate-100' : 'text-gray-900'
                )}
              >
                View shared media
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              className={cn(
                'mb-2 w-full items-center rounded-lg px-3 py-2',
                isDark ? 'bg-slate-800' : 'bg-gray-100'
              )}
              onPress={() => setInfoVisible(false)}
            >
              <Text
                className={cn(
                  'text-base',
                  isDark ? 'text-slate-100' : 'text-gray-900'
                )}
              >
                Search in conversation
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              className={cn(
                'w-full items-center rounded-lg px-3 py-2',
                isDark ? 'bg-red-900/40' : 'bg-red-100'
              )}
              onPress={handleDeleteChat}
            >
              <Text
                className={cn(
                  'text-base font-bold',
                  isDark ? 'text-red-300' : 'text-red-700'
                )}
              >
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
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <ChatProvider>
      <>
        {/* Status bar theme-aware styling */}
        <StatusBar
          barStyle={isDark ? 'light-content' : 'dark-content'}
          backgroundColor={isDark ? '#020617' : '#ffffff'}
        />

        <Stack>
          {/* Chat list screen (no header) */}
          <Stack.Screen name="index" options={{ headerShown: false }} />

          {/* Individual chat screen with custom header */}
          <Stack.Screen
            name="[chatId]"
            options={({ route }: { route: { params: { chatId: string } } }) => {
              const chatId = route.params?.chatId || '';
              const name = route.params?.name || 'Chat';

              return {
                headerShown: true,
                headerTitle: () => <ChatHeader chatId={chatId} name={name} />,
                headerBackTitle: 'Back',
                headerShadowVisible: false,
                headerStyle: {
                  backgroundColor: isDark ? '#020617' : '#ffffff',
                },
                headerTintColor: isDark ? '#F9FAFB' : '#0F172A',
              };
            }}
          />
        </Stack>
      </>
    </ChatProvider>
  );
}
