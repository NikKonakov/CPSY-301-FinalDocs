import * as SecureStore from "expo-secure-store";
import { AUTH_KEY } from "@/constants/storage";

import {
  use,
  createContext,
  type PropsWithChildren,
  useState,
  useEffect,
} from "react";
import { useStorageState } from "./useStorageState";
import { SplashScreen } from "expo-router";
import {
  GoogleSignin,
  GoogleSigninButton,
  isErrorWithCode,
  isSuccessResponse,
  statusCodes,
} from "@react-native-google-signin/google-signin";
import type { AuthPayload } from "@/types/auth";

GoogleSignin.configure({
  webClientId:
    "43200367894-np93n4o4muur3lgtt70kat994seipf0i.apps.googleusercontent.com", // client ID of type WEB for your server. Required to get the `idToken` on the user object, and for offline access.
  scopes: [], // what API you want to access on behalf of the user, default is email and profile
  offlineAccess: true, // if you want to access Google API on behalf of the user FROM YOUR SERVER
  hostedDomain: "", // specifies a hosted domain restriction
  forceCodeForRefreshToken: false, // [Android] related to `serverAuthCode`, read the docs link below *.
  accountName: "", // [Android] specifies an account name on the device that should be used
  iosClientId:
    "43200367894-ttrgq867kobkkguf2j60kmg98ted1ehp.apps.googleusercontent.com ", // [iOS] if you want to specify the client ID of type iOS (otherwise, it is taken from GoogleService-Info.plist)
  googleServicePlistPath: "", // [iOS] if you renamed your GoogleService-Info file, new name here, e.g. "GoogleService-Info-Staging"
  openIdRealm: "", // [iOS] The OpenID2 realm of the home web server. This allows Google to include the user's OpenID Identifier in the OpenID Connect ID token.
  profileImageSize: 120, // [iOS] The desired height (and width) of the profile image. Defaults to 120px
});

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
  const [click, setClicks] = useState(0);
  const [ignore, setIgnore] = useState(true); //To ignore the initial render
  const [[isLoading, session], setSession] = useStorageState(AUTH_KEY);

  useEffect(() => {
    const handleGoogleSignIn = async () => {
      if (ignore) {
        try {
          await GoogleSignin.hasPlayServices();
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
          } else {
            // an error that's not related to google sign in occurred
          }
        }
      } else {
        setIgnore(false);
      }
    };
    handleGoogleSignIn();
  }, [click]);
  return (
    <AuthContext.Provider
      value={{
        signIn: () => {
          setClicks(click + 1);
        },
        signOut: async () => {
          try {
            await GoogleSignin.signOut();
          } catch {}
          await setSession(null); // this deletes from SecureStore via your hook
        },
        session,
        isLoading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
