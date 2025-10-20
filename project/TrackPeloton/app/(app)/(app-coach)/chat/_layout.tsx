import { PortalHost } from "@rn-primitives/portal";
import { Stack } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";

export function ChatLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen
        name="[chatId]"
        options={{
          title: "Chat",
          headerBackTitle: "Back",
          headerShadowVisible: false,
        }}
      />
    </Stack>
  );
}

export default function RootedChatLayout() {
  return (
    <GestureHandlerRootView>
      <PortalHost />
      <ChatLayout />
    </GestureHandlerRootView>
  );
}
