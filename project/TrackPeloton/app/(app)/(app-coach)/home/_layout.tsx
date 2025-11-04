/**
 * @fileoverview Coach Home Stack Layout - Navigation wrapper for coach home screen
 *
 * Simple stack navigator for the coach home section
 * Wraps in GestureHandlerRootView for gesture support and PortalHost for modal rendering
 *
 * Routes:
 * - index: Coach dashboard with upcoming sessions
 */

import { PortalHost } from "@rn-primitives/portal";
import { Stack } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";

/**
 * RootTabbedCoachLayout - Root wrapper for coach home stack
 * Provides gesture handling and portal support for modals/overlays
 */
export default function RootTabbedCoachLayout() {
  return (
    <GestureHandlerRootView>
      <CoachStackLayout />
      <PortalHost />
    </GestureHandlerRootView>
  );
}

/**
 * CoachStackLayout - Stack navigator for home section
 * Currently contains only the index route (dashboard)
 */
function CoachStackLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ headerShown: false }} />
    </Stack>
  );
}
