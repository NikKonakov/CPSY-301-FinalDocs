import {
  GOOGLE_CLIENT_IOS_ID,
  GOOGLE_CLIENT_WEB_ID,
  IS_TEST_LOGGING_ENABLED,
} from "@/constants/constants";
import {
  addDocument,
  DB,
  getDocument,
  getDocuments,
  listenToCollection,
  updateDocument,
} from "@/firebase/firestoreFunctions";
import { useStorageState } from "@/hooks/useStorageState";
import { FirebaseAuthUser, type AuthPayload } from "@/types/authTypes";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithCredential,
} from "@react-native-firebase/auth";
import * as RNFB_DB from "@react-native-firebase/firestore";
import {
  GoogleSignin,
  isErrorWithCode,
  isSuccessResponse,
  statusCodes,
  User,
} from "@react-native-google-signin/google-signin";
import * as Sentry from "@sentry/react-native";
import * as React from "react";
import {
  createContext,
  use,
  useEffect,
  useState,
  type PropsWithChildren,
} from "react";

GoogleSignin.configure({
  // Only set webClientId if provided via env to avoid runtime errors
  webClientId: GOOGLE_CLIENT_WEB_ID, // client ID of type WEB for your server. Required to get the `idToken` on the user object, and for offline access.
  scopes: [], // what API you want to access on behalf of the user, default is email and profile
  offlineAccess: true, // enable offline access (requires server web ClientID for refresh tokens)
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
  userData: FirebaseAuthUser | null;
  isLoading: boolean;
};

const AuthContext = createContext<AuthContextType>({
  signIn: () => null,
  signOut: () => null,
  session: null,
  isLoading: false,
  userData: null,
});

// This hook can be used to access the user info.

/**
 * Returns the current authenticated user session from the AuthContext.
 * Throws an error if used outside of a <SessionProvider />.
 *
 * @returns The user session data from AuthContext.
 * @throws Error if not wrapped in a <SessionProvider />.
 * @generated
 */
export function useSession() {
  const userData = use(AuthContext);
  if (!userData) {
    throw new Error("useSession must be wrapped in a <SessionProvider />");
  }
  return userData;
}

/**
 * Handles Firestore sign-in persistence for authenticated users.
 *
 * This function checks if a user with the provided email exists in the "authUsers" Firestore collection.
 * - If the user exists, updates their `lastSignedIn` timestamp and returns their user ID.
 * - If the user does not exist, creates a new user document with default values and returns the new user ID.
 *
 * @param authPayload The authentication payload containing user information.
 * @returns The user ID of the existing or newly created user, or undefined if an error occurs.
 * @throws Logs errors to the console if Firestore operations fail.
 * @generated
 */
async function manageFirestoreSignInPersistence(authPayload: AuthPayload) {
  const email = authPayload.user?.email as string;
  const db_collection: string = "authUsers";
  try {
    const user = await getDocuments<FirebaseAuthUser>(
      db_collection,
      RNFB_DB.query(
        RNFB_DB.collection(DB, db_collection),
        RNFB_DB.where("email", "==", email)
      )
    );
    if (user.length > 0) {
      const returnedUser = user[0];
      const oldUser: FirebaseAuthUser = {
        ...returnedUser,
        id: returnedUser.id,
        lastSignedIn: RNFB_DB.Timestamp.now(),
      };
      updateDocument(oldUser, db_collection);
      return oldUser.id;
    } else {
      let newUser: FirebaseAuthUser = {
        id: "", //will be auto created by firestore
        createdAt: RNFB_DB.Timestamp.now(),
        updatedAt: RNFB_DB.Timestamp.now(),
        lastSignedIn: RNFB_DB.Timestamp.now(),
        email: authPayload.user?.email as string,
        name: authPayload.user?.name as string,
        role: "athlete",
      };
      return addDocument(newUser, db_collection);
    }
  } catch (e) {
    console.error(`CTX:=> Error has occured: ${e}`);
    Sentry.captureException(e, {
      tags: {
        feature: "authentication",
        action: "sign-in-persistence",
      },
      extra: {
        email: email,
        hasUser: authPayload.user !== null,
      },
    });
  }
}

/**
 * Converts a User object into an AuthPayload object.
 *
 * @param rnUser The User object to be parsed.
 * @returns An AuthPayload object containing authentication details.
 * @generated
 */
export function parseUserToPayload(rnUser: User): AuthPayload {
  let returnedPayload: AuthPayload = {
    accessToken: rnUser.idToken,
    expiresAt: null,
    idToken: rnUser.idToken,
    user: rnUser.user,
  };
  return returnedPayload;
}

export function SessionProvider({ children }: PropsWithChildren) {
  const [[isLoading, session], setSession] = useStorageState("auth");
  const [trigger, setTrigger] = useState(0);
  const [userData, setUserData] = useState<FirebaseAuthUser | null>(null);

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
            // Sign-in the user with the credential
            //To make DB not accessible to anyone, but authorized users.
            signInWithCredential(
              getAuth(),
              GoogleAuthProvider.credential(payload.idToken)
            );

            const actualUserId =
              await manageFirestoreSignInPersistence(payload);
            // setUserData(
            //   await getDocument<FirebaseAuthUser>(
            //     actualUserId as string,
            //     "authUsers"
            //   )
            // );
            //Setting up session for the app
            await setSession(
              JSON.stringify(
                await getDocument<FirebaseAuthUser>(
                  actualUserId as string,
                  "authUsers"
                )
              )
            );
          } else {
            // user cancelled — keep storage untouched or clear explicitly if you want
          }
        } catch (error) {
          console.error("RN_LOGIN_ERROR", error);
          Sentry.captureException(error, {
            tags: {
              feature: "authentication",
              action: "google-sign-in",
            },
            extra: {
              errorCode: isErrorWithCode(error) ? error.code : "unknown",
            },
          });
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
      if (GoogleSignin.hasPreviousSignIn()) {
        // Get the current signed-in user from Google Sign-In
        const currentUser = GoogleSignin.getCurrentUser() as User;
        const handleExistingGoogleSession = async (currentUser: User) => {
          try {
            // Persist user in Firestore and get their Firestore ID
            const userId = await manageFirestoreSignInPersistence(
              parseUserToPayload(currentUser)
            );
            // Fetch the user data from Firestore and save it in context
            setUserData(
              await getDocument<FirebaseAuthUser>(userId as string, "authUsers")
            );
            // Optionally, update session as well
            await setSession(
              JSON.stringify(
                await getDocument<FirebaseAuthUser>(
                  userId as string,
                  "authUsers"
                )
              )
            );
          } catch (error) {
            console.error("[handleExistingGoogleSession] Error:", error);
            Sentry.captureException(error, {
              tags: {
                feature: "authentication",
                action: "existing-session",
              },
              extra: {
                userId: currentUser?.user?.id,
                email: currentUser?.user?.email,
              },
            });
          }
        };

        if (currentUser) {
          handleExistingGoogleSession(currentUser);
        }
        // console.log("CTX:=> DID SIGN IN");
      }
    }
  }, [trigger]);

  //Subscribe for changes in authorization
  //Fires only after session is updated

  //TODO: Fix subscription to userData changes
  React.useEffect(() => {
    console.log("[SessionProvider] useEffect fired for userData subscription");
    const email = userData?.email as string;
    if (email) {
      const fetchAndSubscribe = async () => {
        try {
          if (IS_TEST_LOGGING_ENABLED) {
            console.log(
              `[ctx.tsx:fetchAndSubscribe] Subscribed to changes for user ${email}`
            );
            console.log(
              `[ctx.tsx:fetchAndSubscribe] Current userData: ${JSON.stringify(userData)}`
            );
          }
          const unsubscribe = listenToCollection(
            setUserData,
            "authUsers",
            RNFB_DB.query(
              RNFB_DB.collection(DB, "authUsers"),
              RNFB_DB.where("email", "==", email)
            ),
            IS_TEST_LOGGING_ENABLED
          );

          return unsubscribe;
        } catch (e) {
          console.error(`[ctx.tsx:fetchAndSubscribe] Error occurred: ${e}`);
          Sentry.captureException(e);
        }
      };

      const unsubscribePromise = fetchAndSubscribe();

      // Cleanup function
      return () => {
        unsubscribePromise.then((unsubscribe) => unsubscribe && unsubscribe());
      };
    }
  }, [userData]);
  return (
    <AuthContext.Provider
      value={{
        signIn: () => {
          setTrigger(trigger + 1);
        },
        signOut: async () => {
          await GoogleSignin.signOut();
          await setSession(null);
          setUserData(null);
        },
        session,
        isLoading,
        userData,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
