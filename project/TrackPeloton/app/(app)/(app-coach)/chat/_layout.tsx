import { ChatProvider } from "@/context/chatContext";
import { Stack } from "expo-router";

export default function ChatLayout() {
  return (
    <ChatProvider>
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
    </ChatProvider>
  );
}
