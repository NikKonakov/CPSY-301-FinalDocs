import { PortalHost } from "@rn-primitives/portal";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import "react-native-reanimated";
import "../global.css";
// If using Expo Router, import your CSS file in the app/_layout.tsx file

import { SessionProvider, useSession } from "@/context/ctx";
import { useColorScheme } from "@/hooks/useColorScheme";
import { GoogleSignin } from "@react-native-google-signin/google-signin";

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
      <PortalHost />
      <RootLayoutNavigator />
      <StatusBar style="auto" />
    </SessionProvider>
  );
}

function RootLayoutNavigator() {
  const { session, isLoading } = useSession();
  // console.log(
  //   `ROOT_LAYOUT:=> GoogleSignIn: Prev Sign In => ${GoogleSignin.hasPreviousSignIn()}`
  // );
  // console.log(`ROOT_LAYOUT:=> Session ${session}`);
  return (
    <Stack>
      <Stack.Protected guard={GoogleSignin.hasPreviousSignIn()}>
        <Stack.Screen
          name="(app)"
          options={{ headerShown: false }}
        />

        {/* athlete-manager */}
        <Stack.Screen
          name="athlete-manager"
          options={{ headerShown: false }}
        />

        {/* live tracking */}
        <Stack.Screen
          name="live-tracking"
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
