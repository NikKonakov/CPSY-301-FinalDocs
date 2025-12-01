/**
 * @fileoverview Athlete Chat Layout - Navigation wrapper for chat screens
 *
 * Features:
 * - Stack navigation for chat list and individual chats
 * - Custom header with avatar and info button
 * - Chat deletion functionality
 * - ChatContext provider for real-time messaging
 *
 * Similar to coach chat layout but for athlete users
 * Shared functionality:
 * - Same header component structure
 * - Same info popup with actions
 * - Same chat deletion flow
 *
 * TODO: Implement info popup actions (group chat, media, search)
 * TODO: Add confirmation dialog before deleting chat
 *
 * Navigation: Accessed from athlete chat tab
 */

import { getAvatarColor } from '@/app/(app)/(app-coach)/chat/index';
import { ChatProvider, useChatContext } from '@/context/chatContext';
import { useTheme } from '@/context/themeContext';
import { cn } from '@/lib/utils';
import { FontAwesome } from '@expo/vector-icons';
import { PortalHost } from '@rn-primitives/portal';
import { Stack } from 'expo-router';
import React, { useState } from 'react';
import { StatusBar, Text, TouchableOpacity, View } from 'react-native';

/**
 * ChatHeader - Custom header component for individual chat screens
 *
 * Displays:
 * - Avatar with color based on chat name
 * - Chat name
 * - Member count
 * - Info button with popup menu
 *
 * @param chatId - Current chat ID
 * @param name - Chat display name
 */
function ChatHeader({ chatId, name }: { chatId: string; name: string }) {
  const { getConversation, deleteChat } = useChatContext();

  const { theme } = useTheme();
  const isDark = theme === 'dark';

  /** Controls visibility of info popup menu */
  const [infoVisible, setInfoVisible] = useState(false);

  /** Current chat data from context */
  const currentChat = chatId ? getConversation(chatId) : null;

  /** Member count for display */
  const members = currentChat?.memberIds.length || 2;

  /**
   * handleDeleteChat - Deletes the current chat
   *
   * TODO: Add confirmation dialog
   * TODO: Show toast on success/error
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
      {/* Avatar and Chat Info */}
      <View className="min-w-0 flex-1 flex-row items-center">
        {/* Avatar with color based on name hash */}
        <View
          className="mr-2.5 h-9 w-9 items-center justify-center rounded-full"
          style={{ backgroundColor: getAvatarColor(name as string) }}
        >
          <FontAwesome name="user" size={20} color="#fff" />
        </View>

        {/* Chat Name and Member Count */}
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

      {/* Info Button - Toggles popup menu */}
      <TouchableOpacity
        onPress={() => setInfoVisible(!infoVisible)}
        className="ml-2"
      >
        <View
          className={cn(
            'h-8 w-8 items-center justify-center rounded-full',
            isDark ? 'bg-slate-800' : 'bg-gray-200'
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

      {/* Info Popup Menu */}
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
            {/* TODO: Implement group chat creation */}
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

            {/* TODO: Implement media viewer */}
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

            {/* TODO: Implement message search */}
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

            {/* Delete Chat Action */}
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
 * ChatLayout - Stack navigation wrapper for chat screens
 *
 * Screens:
 * - index: Chat list with all conversations
 * - [chatId]: Individual chat screen
 *
 * Wraps all screens with ChatProvider for real-time messaging
 *
 * @returns {JSX.Element} Stack navigator with ChatProvider
 */
export default function ChatLayout() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <ChatProvider>
      <>
        <StatusBar
          barStyle={isDark ? 'light-content' : 'dark-content'}
          backgroundColor={isDark ? '#020617' : '#ffffff'}
        />
        <Stack>
          {/* Chat List Screen */}
          <Stack.Screen name="index" options={{ headerShown: false }} />

          {/* Individual Chat Screen with Custom Header */}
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
        <PortalHost /> {/* Enables modals/overlays */}
      </>
    </ChatProvider>
  );
}
