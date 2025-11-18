/**
 * @file App Main Layout
 * @description Root layout for authenticated users with role-based navigation
 *
 * Features:
 * - Role-based routing (Coach vs Athlete)
 * - Stack navigation for app sections
 * - Gesture handler support
 * - Commented drawer layout for future implementation
 *
 * Navigation Flow:
 * - Coach users → redirected to (app-coach)
 * - Athlete users → redirected to (app-athlete)
 *
 * @module app/(app)/_layout
 */

import { useSession } from "@/context/authContext";
import { FirebaseAuthUser } from "@/types/authTypes";
import { router, Stack } from "expo-router";
import Drawer from "expo-router/drawer";
import React from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { ThemeProvider } from "@/context/themeContext";

/**
 * Root Drawer Main Layout Component
 * Provides gesture handling and delegates to StackLayout
 *
 * @returns {JSX.Element} Layout with gesture support
 */
const RootDrawerMainLayout = () => {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StackLayout />
      {/* Drawer navigation disabled - uncomment to enable */}
      {/* <DrawerLayout /> */}
    </GestureHandlerRootView>
  );
};

export default RootDrawerMainLayout;

/**
 * Drawer Layout Component (Currently Disabled)
 * Alternative navigation using drawer menu
 * TODO: Enable when drawer navigation is needed
 *
 * @returns {JSX.Element} Drawer navigator
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const DrawerLayout = () => {
  return (
    <Drawer>
      <Drawer.Screen
        name="index"
        options={{
          drawerLabel: "Home Page",
          title: "Home",
          drawerItemStyle: { display: "none" },
        }}
      />
      <Drawer.Screen
        name="(app-coach)"
        options={{
          drawerLabel: "Coach Side View",
          title: "Coach",
          headerShown: false,
        }}
      />
      <Drawer.Screen
        name="(app-athlete)"
        options={{
          drawerLabel: "Athlete Side View",
          title: "Athlete",
          headerShown: false,
        }}
      />
      <Drawer.Screen
        name="(app-coach)/messenger"
        options={{ drawerItemStyle: { display: "none" } }}
      />
      <Drawer.Screen
        name="(app-coach)/performance"
        options={{ drawerItemStyle: { display: "none" } }}
      />
    </Drawer>
  );
};

/**
 * Stack Layout Component
 * Manages role-based routing and stack navigation structure
 *
 * Role-based Redirects:
 * - "athlete" role → (app-athlete) section
 * - "coach" role → (app-coach) section
 *
 * @returns {JSX.Element} Stack navigator with role-based routing
 */
const StackLayout = () => {
  const { session } = useSession();

  // Parse session data to determine user role
  const firebaseUser = React.useMemo(() => {
    try {
      return JSON.parse(session || "{}") as FirebaseAuthUser;
    } catch (error) {
      console.error("[app/_layout] Error parsing session:", error);
      return {} as FirebaseAuthUser;
    }
  }, [session]);

  const userRole = firebaseUser?.role;

  // Automatic role-based navigation on session change
  React.useEffect(() => {
    if (!userRole) return;

    if (userRole === "athlete") {
      router.replace("./(app-athlete)");
    } else if (userRole === "coach") {
      router.replace("./(app-coach)");
    }
  }, [userRole]);

  return (
    <ThemeProvider> 
    <Stack>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="(app-coach)" options={{ headerShown: false }} />
      <Stack.Screen name="(app-athlete)" options={{ headerShown: false }} />
      <Stack.Screen name="athlete-manager" options={{ headerShown: false }} />
      <Stack.Screen name="user-profile" options={{ headerShown: false }} />
    </Stack>
    </ThemeProvider>
  );
};
