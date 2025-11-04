/**
 * Sentry Test Component
 *
 * Add this to any screen to test Sentry
 *
 * Usage:
 * import SentryTestButton from '@/_examples/SentryTestButton';
 *
 * <SentryTestButton />
 */

import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import * as Sentry from "@sentry/react-native";
import React from "react";
import { Alert, View } from "react-native";

export default function SentryTestButton() {
  const sendTestMessage = () => {
    Sentry.captureMessage("✅ Test message from TrackPeloton", "info");
    Alert.alert(
      "Success",
      "Test message sent to Sentry! Check your dashboard."
    );
  };

  const sendTestError = () => {
    try {
      throw new Error("🧪 Test error from TrackPeloton");
    } catch (error) {
      Sentry.captureException(error, {
        tags: {
          test: "true",
          component: "SentryTestButton",
        },
      });
      Alert.alert(
        "Success",
        "Test error sent to Sentry! Check your dashboard."
      );
    }
  };

  const sendTestWithContext = () => {
    Sentry.captureException(new Error("Test with user context"), {
      tags: {
        feature: "test",
        screen: "home",
      },
      extra: {
        testData: {
          timestamp: new Date().toISOString(),
          userId: "test-user-123",
        },
      },
      level: "warning",
    });
    Alert.alert("Success", "Test with context sent! Check your dashboard.");
  };

  const throwUnhandledError = () => {
    // This will be automatically caught by Sentry
    throw new Error("💥 Unhandled error test!");
  };

  return (
    <View className="gap-2 p-4 bg-gray-100 rounded-lg">
      <Text className="text-lg font-bold mb-2">🧪 Sentry Test Controls</Text>

      <Button onPress={sendTestMessage}>
        <Text>Send Test Message</Text>
      </Button>

      <Button onPress={sendTestError}>
        <Text>Send Test Error</Text>
      </Button>

      <Button onPress={sendTestWithContext}>
        <Text>Send Error with Context</Text>
      </Button>

      <Button onPress={throwUnhandledError} className="bg-red-500">
        <Text>⚠️ Throw Unhandled Error</Text>
      </Button>

      <Text className="text-xs text-gray-600 mt-2">
        Check: https://phishing-hats-sait.sentry.io/issues/
      </Text>
    </View>
  );
}
