import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
} from "@react-navigation/native";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import "react-native-reanimated";
// If using Expo Router, import your CSS file in the app/_layout.tsx file

import { SessionProvider } from "@/context/ctx";
import { SplashScreenController } from "@/context/splash";
import { useColorScheme } from "@/hooks/useColorScheme";
import { useSession } from "../context/ctx";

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
        <SplashScreenController />
        <RootLayoutNavigator />
        <StatusBar style="auto" />
      </SessionProvider>
  );
}

function RootLayoutNavigator() {
  const {session} = useSession();
  return (
    <Stack>
      <Stack.Protected guard={!session}>
        <Stack.Screen
          name="signIn"
          options={{ headerShown: false }}
        ></Stack.Screen>
      </Stack.Protected>
      <Stack.Protected guard={session != null ? true : false}>
        <Stack.Screen
          name="(tabs)"
          options={{ headerShown: false }}
        ></Stack.Screen>
      </Stack.Protected>
      <Stack.Screen name="+not-found"></Stack.Screen>
    </Stack>
  );
}
