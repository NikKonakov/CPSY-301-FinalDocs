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
  useRef,
  useState,
  type PropsWithChildren,
} from "react";

GoogleSignin.configure({
  webClientId: GOOGLE_CLIENT_WEB_ID,
  scopes: [],
  offlineAccess: true,
  hostedDomain: "",
  forceCodeForRefreshToken: false,
  accountName: "",
  iosClientId: GOOGLE_CLIENT_IOS_ID,
  googleServicePlistPath: "",
  openIdRealm: "",
  profileImageSize: 120,
});

type AuthContextType = {
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  session: string | null;
  userData: FirebaseAuthUser | null;
  isLoading: boolean;
};

const AuthContext = createContext<AuthContextType>({
  signIn: async () => {},
  signOut: async () => {},
  session: null,
  isLoading: false,
  userData: null,
});

/**
 * Hook to access authentication context
 */
export function useSession() {
  const context = use(AuthContext);
  if (!context) {
    throw new Error("useSession must be wrapped in a <SessionProvider />");
  }
  return context;
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Manages user persistence in Firestore (create or update)
 */
async function manageFirestoreSignInPersistence(
  authPayload: AuthPayload
): Promise<string | undefined> {
  const email = authPayload.user?.email as string;
  const db_collection = "authUsers";

  try {
    const users = await getDocuments<FirebaseAuthUser>(
      db_collection,
      RNFB_DB.query(
        RNFB_DB.collection(DB, db_collection),
        RNFB_DB.where("email", "==", email)
      )
    );

    if (users.length > 0) {
      // Update existing user
      const user = users[0];
      const updatedUser: FirebaseAuthUser = {
        ...user,
        lastSignedIn: RNFB_DB.Timestamp.now(),
      };
      updateDocument(updatedUser, db_collection);
      return user.id;
    } else {
      // Create new user
      const newUser: FirebaseAuthUser = {
        id: "",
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
    console.error("[manageFirestoreSignInPersistence] Error:", e);
    Sentry.captureException(e, {
      tags: { feature: "authentication", action: "sign-in-persistence" },
      extra: { email },
    });
    return undefined;
  }
}

/**
 * Converts Google User to AuthPayload
 */
function parseUserToPayload(rnUser: User): AuthPayload {
  return {
    accessToken: rnUser.idToken,
    expiresAt: null,
    idToken: rnUser.idToken,
    user: rnUser.user,
  };
}

/**
 * Completes the authentication flow: Firebase sign-in → Firestore → Session
 */
async function completeAuthFlow(
  payload: AuthPayload,
  setSession: (value: string | null) => Promise<boolean>
): Promise<void> {
  // 1. Sign in with Firebase
  await signInWithCredential(
    getAuth(),
    GoogleAuthProvider.credential(payload.idToken)
  );

  // 2. Persist user in Firestore
  const userId = await manageFirestoreSignInPersistence(payload);
  if (!userId) {
    throw new Error("Failed to persist user in Firestore");
  }

  // 3. Fetch user data
  const firestoreUserData = await getDocument<FirebaseAuthUser>(
    userId,
    "authUsers"
  );
  if (!firestoreUserData) {
    throw new Error("User document not found");
  }

  // 4. Save session
  await setSession(JSON.stringify(firestoreUserData));

  // 5. Set Sentry context
  Sentry.setUser({
    id: userId,
    email: payload.user?.email || undefined,
    username: payload.user?.name || undefined,
  });
}

/**
 * Extracts email from session string
 */
function getEmailFromSession(session: string | null): string | null {
  if (!session) return null;
  try {
    const parsed = JSON.parse(session);
    return parsed?.email || null;
  } catch {
    return null;
  }
}

// ============================================================================
// SESSION PROVIDER COMPONENT
// ============================================================================

export function SessionProvider({ children }: PropsWithChildren) {
  const [[isLoading, session], setSession] = useStorageState("auth");
  const [userData, setUserData] = useState<FirebaseAuthUser | null>(() => {
    // Initialize userData from session if available
    if (!session) return null;
    try {
      const parsed = JSON.parse(session);
      return parsed?.id && parsed?.email ? (parsed as FirebaseAuthUser) : null;
    } catch {
      return null;
    }
  });
  const userEmailRef = useRef<string | null>(null);

  // Effect 1: Validate session format and sync initial userData
  useEffect(() => {
    if (!session) {
      setUserData(null);
      userEmailRef.current = null;
      return;
    }

    try {
      const parsed = JSON.parse(session);
      if (!parsed?.id || !parsed?.email) {
        // Invalid session format, clear it
        setSession(null);
        setUserData(null);
        userEmailRef.current = null;
      } else {
        // Set initial userData from session (will be replaced by Firestore data)
        setUserData(parsed as FirebaseAuthUser);
      }
    } catch (e) {
      console.error("[SessionProvider] Session parse error:", e);
      Sentry.captureException(e, {
        tags: { feature: "authentication", action: "session-parsing" },
      });
      setSession(null);
      setUserData(null);
      userEmailRef.current = null;
    }
  }, [session, setSession]);

  // Effect 2: Restore existing Google session on mount
  useEffect(() => {
    if (session || isLoading) return;

    const restoreSession = async () => {
      if (!GoogleSignin.hasPreviousSignIn()) return;

      const currentUser = GoogleSignin.getCurrentUser();
      if (!currentUser) return;

      try {
        await completeAuthFlow(parseUserToPayload(currentUser), setSession);
        if (IS_TEST_LOGGING_ENABLED) {
          console.log("[SessionProvider] Session restored");
        }
      } catch (error) {
        console.error("[restoreSession] Error:", error);
        Sentry.captureException(error, {
          tags: { feature: "authentication", action: "restore-session" },
        });
      }
    };

    restoreSession();
  }, [session, isLoading, setSession]);

  // Effect 3: Subscribe to Firestore changes
  useEffect(() => {
    const email = getEmailFromSession(session);

    // Only subscribe if email changed
    if (email && email !== userEmailRef.current) {
      userEmailRef.current = email;

      if (IS_TEST_LOGGING_ENABLED) {
        console.log("[SessionProvider] Subscribing to user:", email);
      }

      const unsubscribe = listenToCollection(
        (users: FirebaseAuthUser[]) => {
          // listenToCollection returns an array, extract the first user
          if (users && users.length > 0) {
            setUserData(users[0]);
            // Set Sentry context when user data is available
            Sentry.setUser({
              id: users[0].id,
              email: users[0].email,
              username: users[0].name,
            });
          } else {
            setUserData(null);
            Sentry.setUser(null);
          }
        },
        "authUsers",
        RNFB_DB.query(
          RNFB_DB.collection(DB, "authUsers"),
          RNFB_DB.where("email", "==", email)
        ),
        IS_TEST_LOGGING_ENABLED
      );

      return () => {
        if (IS_TEST_LOGGING_ENABLED) {
          console.log("[SessionProvider] Unsubscribing from user:", email);
        }
        if (unsubscribe) unsubscribe();
      };
    } else if (!email && userEmailRef.current) {
      // Email was cleared, clean up
      if (IS_TEST_LOGGING_ENABLED) {
        console.log("[SessionProvider] Email cleared, resetting user data");
      }
      userEmailRef.current = null;
      setUserData(null);
      Sentry.setUser(null);
    }
  }, [session]);

  // Handler: Sign in
  const handleSignIn = async () => {
    try {
      await GoogleSignin.hasPlayServices();
      const response = await GoogleSignin.signIn();

      if (isSuccessResponse(response)) {
        const tokens = await GoogleSignin.getTokens();
        const u = response.data?.user;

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

        await completeAuthFlow(payload, setSession);
      }
    } catch (error) {
      console.error("[handleSignIn] Error:", error);
      Sentry.captureException(error, {
        tags: { feature: "authentication", action: "google-sign-in" },
        extra: {
          errorCode: isErrorWithCode(error) ? error.code : "unknown",
        },
      });

      // Handle specific error codes
      if (isErrorWithCode(error)) {
        switch (error.code) {
          case statusCodes.IN_PROGRESS:
            console.warn("Sign-in already in progress");
            break;
          case statusCodes.PLAY_SERVICES_NOT_AVAILABLE:
            console.warn("Play Services not available");
            break;
        }
      }
      throw error;
    }
  };

  // Handler: Sign out
  const handleSignOut = async () => {
    try {
      await GoogleSignin.signOut();
      await setSession(null);
      setUserData(null);
      userEmailRef.current = null;
      Sentry.setUser(null);

      if (IS_TEST_LOGGING_ENABLED) {
        console.log("[handleSignOut] User signed out");
      }
    } catch (error) {
      console.error("[handleSignOut] Error:", error);
      Sentry.captureException(error, {
        tags: { feature: "authentication", action: "sign-out" },
      });

      // Force cleanup even on error
      await setSession(null);
      setUserData(null);
      userEmailRef.current = null;
      Sentry.setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        signIn: handleSignIn,
        signOut: handleSignOut,
        session,
        isLoading,
        userData,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
