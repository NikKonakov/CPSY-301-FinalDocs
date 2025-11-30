/**
 * @file Coach Layout
 * @description Tab navigation layout for coach users
 *
 * Features:
 * - Bottom tab navigation with 4 tabs (Home, Calendar, Performance, Chat)
 * - Theme-aware color scheme (light/dark mode)
 * - Haptic feedback on tab press
 * - Portal host for modals and overlays
 *
 * Tab Structure:
 * - Home: Upcoming sessions and quick actions
 * - Calendar: Session scheduling and management
 * - Performance: Historical session data viewer
 * - Chat: Team messaging
 *
 * @module app/(app)/(app-coach)/_layout
 */

import { Tabs } from 'expo-router';

import { HapticTab } from '@/components/HapticTab';
import { useTheme } from '@/context/themeContext';
import { FontAwesome } from '@expo/vector-icons';
import { PortalHost } from '@rn-primitives/portal';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import {
  colorScheme,
  useColorScheme,
} from 'react-native-css-interop/dist/runtime/web/api';

/**
 * Root Tabbed Coach Layout
 * Main layout wrapper with gesture handler and portal support
 *
 * @returns {JSX.Element} Coach tab navigation layout
 */
export default function RootTabbedCoachLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <CoachTabLayout />
      <PortalHost />
    </GestureHandlerRootView>
  );
}

/**
 * Coach Tab Layout
 * Bottom tab navigator with theme-aware styling
 *
 * @returns {JSX.Element} Tabs navigator
 */
function CoachTabLayout() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  // ====== Theme Colors ======
  const LIGHT_BG = '#ffffff';
  const DARK_BG = '#000000';

  const HEADER_BG_LIGHT = '#ffffff';
  const HEADER_BG_DARK = '#020617';
  const HEADER_TEXT_LIGHT = '#020617';
  const HEADER_TEXT_DARK = '#f9fafb';

  const activeColor = isDark ? '#ffffff' : '#468189';
  const inactiveColor = isDark ? '#9ca3af' : '#94a3b8';

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarButton: HapticTab,

        // Bar background style
        tabBarStyle: {
          backgroundColor: isDark ? DARK_BG : LIGHT_BG,
          borderTopWidth: 0,
          height: 65,
        },

        // Icon colors
        tabBarActiveTintColor: activeColor,
        tabBarInactiveTintColor: inactiveColor,
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: 'Home',
          tabBarIcon: ({ focused }) => (
            <FontAwesome
              size={28}
              name="home"
              color={focused ? activeColor : inactiveColor}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="calendar"
        options={{
          title: 'Calendar',
          tabBarIcon: ({ focused }) => (
            <FontAwesome
              size={28}
              name="calendar"
              color={focused ? activeColor : inactiveColor}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="performance"
        options={{
          title: 'My Performance',
          tabBarIcon: ({ focused }) => (
            <FontAwesome
              size={28}
              name="line-chart"
              color={focused ? activeColor : inactiveColor}
            />
          ),
          headerShown: true,
          headerStyle: {
            backgroundColor: isDark ? HEADER_BG_DARK : HEADER_BG_LIGHT,
          },
          headerTitleStyle: {
            color: isDark ? HEADER_TEXT_DARK : HEADER_TEXT_LIGHT,
          },
          headerTintColor: isDark ? HEADER_TEXT_DARK : HEADER_TEXT_LIGHT,
          headerShadowVisible: false,
        }}
      />
      <Tabs.Screen
        name="chat"
        options={{
          title: 'Chat',
          tabBarIcon: ({ focused }) => (
            <FontAwesome
              size={28}
              name="comments-o"
              color={focused ? activeColor : inactiveColor}
            />
          ),
        }}
      />
    </Tabs>
  );
}
