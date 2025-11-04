/**
 * @fileoverview Athlete Tab Navigation Layout - Main navigation structure for athlete users
 *
 * Features:
 * - Bottom tab navigation with 5 screens
 * - Theme-aware tab bar colors (light/dark mode)
 * - Conditional "Sign Up" tab (hidden for users already coaches)
 * - Haptic feedback on tab press
 * - Platform-specific tab bar styling (iOS vs Android)
 *
 * Tabs:
 * - Home: Athlete dashboard with upcoming sessions
 * - Calendar: Session schedule and device calendar integration
 * - Performance: Historical session data and metrics
 * - Chat: Messaging with coaches
 * - Sign Up: Become a coach (conditional display)
 *
 * Navigation: Uses expo-router Tabs component
 * Context: Relies on AuthContext for user role
 */

import { Tabs } from "expo-router";
import React, { useState } from "react";
import { Platform } from "react-native";

import { HapticTab } from "@/components/HapticTab";
import TabBarBackground from "@/components/ui/TabBarBackground";
import { useSession } from "@/context/authContext";
import { useColorScheme } from "@/hooks/useColorScheme";
import { FirebaseAuthUser } from "@/types/authTypes";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import { GestureHandlerRootView } from "react-native-gesture-handler";

/**
 * TabbedAthleteView - Root wrapper for athlete tab navigation
 * Wraps tabs in GestureHandlerRootView for swipe/gesture support
 */
export default function TabbedAthleteView() {
  return (
    <GestureHandlerRootView>
      <AtheleteTabLayout></AtheleteTabLayout>
    </GestureHandlerRootView>
  );
}

/**
 * AtheleteTabLayout - Bottom tab navigation component
 *
 * Configures 5 tabs with conditional visibility for "Sign Up" tab
 * Theme-aware colors adapt to light/dark mode
 *
 * @returns {JSX.Element} Tab navigator with athlete screens
 */
function AtheleteTabLayout() {
  const { session } = useSession();
  /** Current user from session (parsed from JSON string) */
  const [firebaseUser] = useState<FirebaseAuthUser>(
    JSON.parse(session as string) as FirebaseAuthUser
  );

  // Theme-aware tab colors
  const colorScheme = useColorScheme();
  const activeColor = colorScheme === "dark" ? "#fdf5c3" : "#4b7b7c"; // Yellow/Teal
  const inActiveColor = colorScheme === "dark" ? "#ffffff7a" : "#0000007c"; // Translucent

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: activeColor,
        tabBarInactiveTintColor: inActiveColor,
        headerShown: false,
        tabBarButton: HapticTab, // Haptic feedback on tab press
        tabBarBackground: TabBarBackground, // Custom blurred background
        tabBarStyle: Platform.select({
          ios: {
            position: "absolute", // iOS: transparent for blur effect
          },
          default: {}, // Android: solid background
        }),
      }}
    >
      {/* Home Tab - Athlete dashboard with upcoming sessions */}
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

      {/* Calendar Tab - View scheduled sessions */}
      <Tabs.Screen
        name="calendar"
        options={{
          title: "Calendar",
          tabBarIcon: ({ color }) => (
            <FontAwesome size={28} name="calendar" color={color} />
          ),
        }}
      />

      {/* Performance Tab - Historical session data */}
      <Tabs.Screen
        name="performance"
        options={{
          title: "Performance",
          tabBarIcon: ({ color }) => (
            <FontAwesome size={28} name="line-chart" color={color} />
          ),
        }}
      />

      {/* Chat Tab - Messaging with coaches */}
      <Tabs.Screen
        name="chat"
        options={{
          title: "Chat",
          tabBarIcon: ({ color }) => (
            <FontAwesome size={28} name="comments-o" color={color} />
          ),
        }}
      />

      {/* 
        Sign Up Tab - Become a coach
        Conditionally displayed: Only shows for athletes (not already coaches)
        Uses both tabBarStyle (visual hiding) and href (navigation hiding)
      */}
      <Tabs.Screen
        name="signUpAsCoach"
        options={{
          title: "Sign Up",
          tabBarIcon: ({ color }) => (
            <FontAwesome size={28} name="user-plus" color={color} />
          ),
          tabBarStyle: {
            display: firebaseUser.role === "coach" ? "none" : "flex", // Hide tab if coach
          },
          href: firebaseUser.role === "coach" ? null : undefined, // Prevent navigation if coach
        }}
      />
      <Tabs.Screen
        name="connectDevice"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}
