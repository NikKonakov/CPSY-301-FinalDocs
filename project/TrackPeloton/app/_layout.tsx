/**
 * @file Root Layout Component
 * @description Main application layout that handles:
 * - Sentry initialization for error tracking and performance monitoring
 * - Font loading (SpaceMono)
 * - Authentication-based navigation guards
 * - Portal host for modal/overlay components
 *
 * @module app/_layout
 */

import { PortalHost } from "@rn-primitives/portal";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import "react-native-reanimated";
import "../global.css";

import { SENTRY_DSN } from "@/constants/constants";
import { SessionProvider, useSession } from "@/context/authContext";
import * as Sentry from "@sentry/react-native";
import { ThemeProvider } from "@/context/themeContext";

/**
 * Sentry Configuration
 * Initializes error tracking and performance monitoring with comprehensive settings
 *
 * @see https://docs.sentry.io/platforms/react-native/
 */
Sentry.init({
  dsn: SENTRY_DSN,
  sendDefaultPii: true, // Include user context (IP, cookies, etc.)
  tracesSampleRate: 1.0, // 100% of transactions for tracing (adjust in production)
  enableLogs: true, // Send logs to Sentry
  profilesSampleRate: 1.0, // Profile 100% of traced transactions
  replaysOnErrorSampleRate: 1.0, // Replay 100% of error sessions
  replaysSessionSampleRate: 0.1, // Replay 10% of normal sessions
  integrations: [
    Sentry.mobileReplayIntegration(),
    Sentry.feedbackIntegration(),
  ],
  // Enable Spotlight for local debugging: https://spotlightjs.com
  // spotlight: __DEV__,
});

/**
 * Root Layout Component
 * Wrapped by Sentry for automatic error boundary and performance tracking
 *
 * @returns {JSX.Element | null} Root layout with providers and navigation
 */
export default Sentry.wrap(function RootLayout() {
  const [loaded] = useFonts({
    SpaceMono: require("../assets/fonts/SpaceMono-Regular.ttf"),
  });

  // Wait for fonts to load before rendering app (development only)
  if (!loaded) {
    return null;
  }

  return (
    <ThemeProvider>
    <SessionProvider>
      <PortalHost />
      <RootLayoutNavigator />
      <StatusBar style="auto" />
    </SessionProvider>
    </ThemeProvider>
  );
});

/**
 * Root Layout Navigator
 * Handles authentication-based route protection and navigation structure
 *
 * Navigation Guards:
 * - Authenticated users: Access to (app) and athlete-manager routes
 * - Unauthenticated users: Redirected to sign-in
 *
 * @returns {JSX.Element} Stack navigator with protected routes
 */
function RootLayoutNavigator() {
  const { session, isLoading } = useSession();

  return (
    <ThemeProvider>
    <Stack>
      {/* Protected Routes - Authenticated Users Only */}
      <Stack.Protected guard={session !== null && !isLoading}>
        <Stack.Screen name="(app)" options={{ headerShown: false }} />
        <Stack.Screen name="athlete-manager" options={{ headerShown: false }} />
      </Stack.Protected>

      {/* Public Routes - Unauthenticated Users Only */}
      <Stack.Protected guard={!session}>
        <Stack.Screen name="sign-in" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
    </ThemeProvider>
  );
}
