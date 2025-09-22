import { AUTH_KEY } from "@/constants/storage";

import {
  GOOGLE_CLIENT_IOS_ID,
  GOOGLE_CLIENT_WEB_ID,
} from "@/constants/constants";
import { FirebaseBaseUser } from "@/firebase/firebaseFileTypes";
import { addDocument, DB } from "@/firebase/firestoreFunctions";
import type { AuthPayload } from "@/types/auth";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithCredential,
} from "@react-native-firebase/auth";
import {
  GoogleSignin,
  isErrorWithCode,
  isSuccessResponse,
  statusCodes,
} from "@react-native-google-signin/google-signin";
import * as React from "react";
import {
  createContext,
  type PropsWithChildren,
  use,
  useEffect,
  useState,
} from "react";
import { useStorageState } from "./useStorageState";

GoogleSignin.configure({
  webClientId: GOOGLE_CLIENT_WEB_ID, // client ID of type WEB for your server. Required to get the `idToken` on the user object, and for offline access.
  scopes: [], // what API you want to access on behalf of the user, default is email and profile
  offlineAccess: true, // if you want to access Google API on behalf of the user FROM YOUR SERVER
  hostedDomain: "", // specifies a hosted domain restriction
  forceCodeForRefreshToken: false, // [Android] related to `serverAuthCode`, read the docs link below *.
  accountName: "", // [Android] specifies an account name on the device that should be used
  iosClientId: GOOGLE_CLIENT_IOS_ID, // [iOS] if you want to specify the client ID of type iOS (otherwise, it is taken from GoogleService-Info.plist)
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

async function manageFirestoreSignInPersistence(authPayload: AuthPayload) {
  const email = authPayload.user?.email as string;
  const db_collection: string = "authUsers";
  try {
    const snapshot = await DB.collection(db_collection)
      .where("email", "==", email)
      .limit(1)
      .get();
    if (!snapshot.empty) {
      let oldUser: FirebaseBaseUser = snapshot.docs[0];
      console.log(oldUser);
    } else {
      let newUser: FirebaseBaseUser = {
        createdAt: new Date(),
        updatedAt: new Date(),
        lastSignedIn: new Date(),
        email: authPayload.user?.email as string,
        name: authPayload.user?.name as string,
        role: "athlete",
      };
      addDocument<FirebaseBaseUser>(newUser, db_collection);
    }
  } catch (e) {
    console.error(`CTX:=> Error has occured: ${e}`);
  }
}

export function SessionProvider({ children }: PropsWithChildren) {
  const [[isLoading, session], setSession] = useStorageState(AUTH_KEY);
  const [trigger, setTrigger] = useState(0);

  useEffect(() => {
    //Simple trigger to execute useEffect out of syncronous founction.
    //Fires one time, when the app renders firstly
    if (trigger > 0) {
      //Button on the sing in page.
      const handleGoogleSignIn = async () => {
        try {
          // Android Flow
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

            // Sign-in the user with the credential
            //To make DB not accessible to anyone, but authorized users.
            signInWithCredential(
              getAuth(),
              GoogleAuthProvider.credential(payload.idToken)
            );

            manageFirestoreSignInPersistence(payload);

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
        "RN_DEV_WARN:",
        "ctx's useEffect tried to fetch data from Google"
      );
    }
  }, [trigger]);

  //Subscribe for changes in authentification, like change of roles.
  React.useEffect(() => {}, []);
  return (
    <AuthContext.Provider
      value={{
        signIn: () => {
          setTrigger(trigger + 1);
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
