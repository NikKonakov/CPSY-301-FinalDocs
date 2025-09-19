import { AUTH_KEY } from "@/constants/storage";

import type { AuthPayload } from "@/types/auth";
import {
  GoogleSignin,
  isErrorWithCode,
  isSuccessResponse,
  statusCodes,
} from "@react-native-google-signin/google-signin";
import {
  createContext,
  type PropsWithChildren,
  use,
  useEffect,
  useState,
} from "react";
import { Platform } from "react-native";
import { useStorageState } from "./useStorageState";

GoogleSignin.configure(
  Platform.select({
    ios: {
      iosClientId:
        "43200367894-ttrgq867kobkkguf2j60kmg98ted1ehp.apps.googleusercontent.com",
      scopes: [],
      profileImageSize: 120,
    },
    android: {
      // Set your Android webClientId here if/when you add Android OAuth client
      scopes: [],
      profileImageSize: 120,
    },
    default: {
      scopes: [],
      profileImageSize: 120,
    },
  })
);

type AuthContextType = {
  signIn: () => void;
  signOut: () => void;
  session: string | null;
  isLoading: boolean;
};

const AuthContext = createContext<AuthContextType>({
  signIn: () => null,
  signOut: () => null,
  session: null,
  isLoading: false,
});

// This hook can be used to access the user info.
export function useSession() {
  const userData = use(AuthContext);
  if (!userData) {
    throw new Error("useSession must be wrapped in a <SessionProvider />");
  }
  return userData;
}

export function SessionProvider({ children }: PropsWithChildren) {
  const [[isLoading, session], setSession] = useStorageState(AUTH_KEY);
  const [trigger, setTrigger] = useState(0);

  useEffect(() => {
    if (trigger > 0) {
      const handleGoogleSignIn = async () => {
        try {
          if (Platform.OS === "android") {
            await GoogleSignin.hasPlayServices();
          }
          const response = await GoogleSignin.signIn();
          if (isSuccessResponse(response)) {
            // 1) Tokens (library gives you both)
            const tokens = await GoogleSignin.getTokens(); // { idToken?, accessToken? }

            //Basic profile from the response
            const u = response.data?.user;

            // 3) Optional expiry (idToken is a JWT; you can compute exp if needed)
            // For now, persist null to keep it simple.
            const payload: AuthPayload = {
              idToken: tokens?.idToken ?? response.data?.idToken ?? null,
              accessToken: tokens?.accessToken ?? null,
              expiresAt: null,
              user: {
                id: u?.id ?? null,
                email: u?.email ?? null,
                name: u?.name ?? null,
                photo: u?.photo ?? null,
              },
            };

            // 4) Persist to SecureStore via hook
            await setSession(JSON.stringify(payload));
            // console.log(
            //   "AUTH (after save)",
            //   await SecureStore.getItemAsync(AUTH_KEY)
            // );
          } else {
            // user cancelled — keep storage untouched or clear explicitly if you want
          }
        } catch (error) {
          console.error("RN_LOGIN_ERROR", error);
          if (isErrorWithCode(error)) {
            switch (error.code) {
              case statusCodes.IN_PROGRESS:
                // operation (eg. sign in) already in progress
                break;
              case statusCodes.PLAY_SERVICES_NOT_AVAILABLE:
                // Android only, play services not available or outdated
                break;
              default:
              // some other error happened
            }
          }
        }
      };
      handleGoogleSignIn();
    } else {
      console.warn(
        "RN_DEV_WARN: ",
        "ctx's useEffect tried to fetch data from Google"
      );
    }
  }, [trigger]);
  return (
    <AuthContext.Provider
      value={{
        signIn: () => {
          setTrigger(trigger+1)
        },
        signOut: async () => {
          await GoogleSignin.signOut();
          await setSession(null);
        },
        session,
        isLoading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
