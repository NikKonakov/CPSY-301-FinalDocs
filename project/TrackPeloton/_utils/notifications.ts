import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';

const EXPO_PUSH_TOKEN_KEY = 'expoPushToken';

/**
 * Ask for notification permission and return Expo Push Token.
 * Also saves the token to AsyncStorage for later use.
 */
export async function registerForPushNotificationsAsync(): Promise<string> {
  // 1) check existing permissions
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  // 2) request permission if not granted
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    throw new Error('Notification permission not granted');
  }

  // 3) get project ID (EAS project)
  const projectId =
    // SDK 50+ way
    (Constants?.expoConfig?.extra as Record<string, unknown> | undefined)?.eas
      ?.projectId ??
    // fallback for older way
    (Constants as Record<string, unknown> | undefined)?.easConfig?.projectId;

  if (!projectId) {
    throw new Error(
      'Expo projectId is missing. Check your app.json / app.config.'
    );
  }

  // 4) get Expo Push Token
  const tokenResponse = await Notifications.getExpoPushTokenAsync({
    projectId,
  });
  const token = tokenResponse.data;

  // 5) save locally (to use later when turning OFF)
  await AsyncStorage.setItem(EXPO_PUSH_TOKEN_KEY, token);

  return token;
}

/**
 * Get stored Expo Push Token from AsyncStorage, if any.
 */
export async function getStoredExpoPushToken(): Promise<string | null> {
  return AsyncStorage.getItem(EXPO_PUSH_TOKEN_KEY);
}

/**
 * Clear stored Expo Push Token from AsyncStorage.
 */
export async function clearStoredExpoPushToken(): Promise<void> {
  await AsyncStorage.removeItem(EXPO_PUSH_TOKEN_KEY);
}
