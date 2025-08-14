import * as SecureStore from "expo-secure-store";
import { useCallback, useEffect, useState } from "react";
import { Platform } from "react-native";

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
