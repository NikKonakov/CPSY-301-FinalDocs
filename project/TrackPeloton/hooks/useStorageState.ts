import * as SecureStore from "expo-secure-store";
import { useCallback, useEffect, useState } from "react";
import { Platform } from "react-native";

/**
 * Custom React hook for secure persistent storage with cross-platform support.
 *
 * Provides secure storage using Expo SecureStore on native platforms and
 * localStorage on web. Automatically handles platform differences and provides
 * a unified interface for storing sensitive data.
 *
 * @param {string} key - The unique key to store/retrieve the value
 *
 * @returns {[[boolean, string | null], (value: string | null) => Promise<boolean>]}
 *   A tuple containing:
 *   - [0]: An array with [isLoading, value] - loading state and current value
 *   - [1]: A setter function to update the stored value
 *
 * @example
 * ```tsx
 * import { useStorageState } from '@/hooks/useStorageState';
 *
 * function AuthComponent() {
 *   const [[isLoading, sessionToken], setSessionToken] = useStorageState('session-token');
 *
 *   const handleLogin = async (token: string) => {
 *     await setSessionToken(token);
 *     console.log('Token stored securely');
 *   };
 *
 *   const handleLogout = async () => {
 *     await setSessionToken(null); // Clear the token
 *   };
 *
 *   if (isLoading) {
 *     return <Text>Loading...</Text>;
 *   }
 *
 *   return (
 *     <View>
 *       {sessionToken ? (
 *         <Button onPress={handleLogout} title="Logout" />
 *       ) : (
 *         <Button onPress={() => handleLogin('abc123')} title="Login" />
 *       )}
 *     </View>
 *   );
 * }
 * ```
 *
 * @remarks
 * - On iOS/Android: Uses Expo SecureStore (encrypted storage)
 * - On Web: Uses localStorage (not encrypted, less secure)
 * - Automatically loads value on mount
 * - Setting null will delete the stored value
 * - Setter returns a promise that resolves to true
 * - Use for storing: auth tokens, user preferences, API keys
 *
 * Security Notes:
 * - Native platforms use device-level encryption
 * - Web storage is accessible via browser dev tools
 * - Don't store highly sensitive data on web platform
 * - Consider additional encryption for critical data
 *
 * @see {@link https://docs.expo.dev/versions/latest/sdk/securestore/ Expo SecureStore Documentation}
 */
export function useStorageState(key: string) {
  const [isLoading, setIsLoading] = useState(true);
  const [value, setValue] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const v =
        Platform.OS === "web"
          ? window.localStorage.getItem(key)
          : await SecureStore.getItemAsync(key);
      setValue(v);
      setIsLoading(false);
    })();
  }, [key]);

  const set = useCallback(
    async (v: string | null) => {
      if (Platform.OS === "web") {
        if (v === null) window.localStorage.removeItem(key);
        else window.localStorage.setItem(key, v);
      } else {
        if (v === null) await SecureStore.deleteItemAsync(key);
        else await SecureStore.setItemAsync(key, v);
      }
      setValue(v);
      return true; // so callers can `await set(...)`
    },
    [key]
  );

  return [[isLoading, value], set] as const;
}
