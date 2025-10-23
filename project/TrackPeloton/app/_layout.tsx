import { PortalHost } from "@rn-primitives/portal";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import "react-native-reanimated";
import "../global.css";
// If using Expo Router, import your CSS file in the app/_layout.tsx file

import { SessionProvider, useSession } from "@/context/authContext";
import * as Sentry from '@sentry/react-native';

Sentry.init({
  dsn: 'https://0dbac3f613c84d315278942f6a25dbf5@o4510240311410688.ingest.us.sentry.io/4510240312983552',

  // Adds more context data to events (IP address, cookies, user, etc.)
  // For more information, visit: https://docs.sentry.io/platforms/react-native/data-management/data-collected/
  sendDefaultPii: true,

  // Enable Logs
  enableLogs: true,

  // Configure Session Replay
  replaysSessionSampleRate: 0.1,
  replaysOnErrorSampleRate: 1,
  integrations: [Sentry.mobileReplayIntegration(), Sentry.feedbackIntegration()],

  // uncomment the line below to enable Spotlight (https://spotlightjs.com)
  // spotlight: __DEV__,
});

export default Sentry.wrap(function RootLayout() {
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
});

function RootLayoutNavigator() {
  const { session, isLoading } = useSession();
  return (
    <Stack>
      <Stack.Protected guard={session !== null && !isLoading}>
        <Stack.Screen name="(app)" options={{ headerShown: false }} />

        {/* athlete-manager */}
        <Stack.Screen name="athlete-manager" options={{ headerShown: false }} />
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