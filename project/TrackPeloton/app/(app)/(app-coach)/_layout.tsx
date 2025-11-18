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

import { Tabs } from "expo-router";
import { Platform } from "react-native";

import { HapticTab } from "@/components/HapticTab";
import TabBarBackground from "@/components/ui/TabBarBackground";
import { useColorScheme } from "@/hooks/useColorScheme";
import { FontAwesome } from "@expo/vector-icons";
import { PortalHost } from "@rn-primitives/portal";
import { GestureHandlerRootView } from "react-native-gesture-handler";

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
  const colorScheme = useColorScheme();

  // Theme-aware tab colors
  const activeColor = colorScheme === "dark" ? "#fdf5c3" : "#4b7b7c";
  const inActiveColor = colorScheme === "dark" ? "#ffffff7a" : "#0000007c";

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: activeColor,
        tabBarInactiveTintColor: inActiveColor,
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarBackground: TabBarBackground,
        tabBarStyle: Platform.select({
          ios: {
            // Use a transparent background on iOS to show the blur effect
            position: "absolute",
          },
          default: {},
        }),
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: "Home",
          tabBarIcon: ({ focused }) => (
            <FontAwesome
              size={28}
              name="home"
              color={focused ? activeColor : inActiveColor}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="calendar"
        options={{
          title: "Calendar",
          tabBarIcon: ({ color }) => (
            <FontAwesome size={28} name="calendar" color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="performance"
        options={{
          title: "My Performance",
          tabBarIcon: ({ color }) => (
            <FontAwesome size={28} name="line-chart" color={color} />
          ),
          headerShown: true,
        }}
      />
      <Tabs.Screen
        name="chat"
        options={{
          title: "Chat",
          tabBarIcon: ({ color }) => (
            <FontAwesome size={28} name="comments-o" color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
