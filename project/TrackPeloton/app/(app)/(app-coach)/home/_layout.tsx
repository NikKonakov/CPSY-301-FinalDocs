import { PortalHost } from "@rn-primitives/portal";
import { Stack } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";

export default function RootTabbedCoachLayout() {
  return (
    <GestureHandlerRootView>
      <CoachStackLayout />
      <PortalHost />
    </GestureHandlerRootView>
  );
}

function CoachStackLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ headerShown: false }} />
    </Stack>
  );
}
