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

import { Tabs } from 'expo-router';
import { useMemo } from 'react';

import { HapticTab } from '@/components/HapticTab';
import { useSession } from '@/context/authContext';
import { useTheme } from '@/context/themeContext';
import { FirebaseAuthUser } from '@/types/authTypes';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

/**
 * TabbedAthleteView - Root wrapper for athlete tab navigation
 * Wraps tabs in GestureHandlerRootView for swipe/gesture support
 */
export default function TabbedAthleteView() {
  return (
    <GestureHandlerRootView>
      <AtheleteTabLayout />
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
  const firebaseUser = useMemo<FirebaseAuthUser>(() => {
    try {
      if (!session) {
        return { role: 'athlete' } as FirebaseAuthUser;
      }
      const parsed = JSON.parse(session);
      if (!parsed || typeof parsed !== 'object') {
        return { role: 'athlete' } as FirebaseAuthUser;
      }
      return parsed as FirebaseAuthUser;
    } catch (e) {
      console.error('[AtheleteTabLayout] Failed to parse session:', e);
      return { role: 'athlete' } as FirebaseAuthUser;
    }
  }, [session]);

  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const LIGHT_BG = '#ffffff';
  const DARK_BG = '#000000';

  const activeColor = isDark ? '#ffffff' : '#468189';
  const inactiveColor = isDark ? '#9ca3af' : '#94a3b8';

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarButton: HapticTab,

        tabBarStyle: {
          backgroundColor: isDark ? DARK_BG : LIGHT_BG,
          borderTopWidth: 0,
          height: 65,
        },

        tabBarActiveTintColor: activeColor,
        tabBarInactiveTintColor: inactiveColor,
      }}
    >
      {/* Home Tab - Athlete dashboard with upcoming sessions */}
      <Tabs.Screen
        name="home"
        options={{
          title: 'Home',
          tabBarIcon: ({ focused }) => (
            <FontAwesome size={28} name="home" color={focused ? activeColor : inactiveColor} />
          ),
        }}
      />

      <Tabs.Screen
        name="calendar"
        options={{
          title: 'Calendar',
          tabBarIcon: ({ focused }) => (
            <FontAwesome size={28} name="calendar" color={focused ? activeColor : inactiveColor} />
          ),
        }}
      />

      <Tabs.Screen
        name="performance"
        options={{
          title: 'Performance',
          tabBarIcon: ({ focused }) => (
            <FontAwesome
              size={28}
              name="line-chart"
              color={focused ? activeColor : inactiveColor}
            />
          ),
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

      <Tabs.Screen
        name="signUpAsCoach"
        options={{
          title: 'Sign Up',
          tabBarIcon: ({ focused }) => (
            <FontAwesome size={28} name="user-plus" color={focused ? activeColor : inactiveColor} />
          ),
          tabBarStyle:
            firebaseUser?.role === 'coach'
              ? { display: 'none' }
              : {
                  backgroundColor: isDark ? DARK_BG : LIGHT_BG,
                  borderTopWidth: 0,
                  height: 65,
                },
          href: firebaseUser?.role === 'coach' ? null : undefined,
        }}
      />

      <Tabs.Screen name="connectDevice" options={{ href: null }} />
    </Tabs>
  );
}
