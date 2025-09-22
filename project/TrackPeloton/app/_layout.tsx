import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import "react-native-reanimated";
// If using Expo Router, import your CSS file in the app/_layout.tsx file

import { SessionProvider, useSession } from "@/context/ctx";
import { useColorScheme } from "@/hooks/useColorScheme";

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [loaded] = useFonts({
    SpaceMono: require("../assets/fonts/SpaceMono-Regular.ttf"),
  });

  if (!loaded) {
    // Async font loading only occurs in development.
    return null;
  }

  return (
    <SessionProvider>
      <RootLayoutNavigator />
      <StatusBar style="auto" />
    </SessionProvider>
  );
}

function RootLayoutNavigator() {
  const { session, isLoading } = useSession();
  return (
    <Stack>
      <Stack.Protected guard={session != null}>
        {/* (app) tab*/}
        <Stack.Screen
          name="(app)"
          options={{ headerShown: false }}
        />

        {/* athlete-manager */}
        <Stack.Screen
          name="athlete-manager"
          options={{ headerShown: false }}
        />

        {/* chat */}
        <Stack.Screen
          name="chat/[chatId]"
          options={{ headerShown: false }}
        />
      </Stack.Protected>

      <Stack.Protected guard={!session}>
        <Stack.Screen
          name="sign-in"
          options={{ headerShown: false }}
        ></Stack.Screen>
      </Stack.Protected>
    </Stack>
  );
}
