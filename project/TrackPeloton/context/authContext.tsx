// ============================================================================
// AUTHENTICATION CONTEXT
// ============================================================================
// Provides Google Sign-In authentication and Firestore user management.
//
// KEY FEATURES:
// - Google OAuth authentication with Firebase integration
// - Real-time Firestore user data synchronization
// - Persistent session management with SecureStore
// - Automatic session restoration on app restart
// - Sentry integration for error tracking and user context
//
// USAGE:
// 1. Wrap app with <SessionProvider>
// 2. Use useSession() hook to access auth state and methods
// 3. Call signIn() to authenticate users
// 4. Access userData for current user profile
//
// ARCHITECTURE:
// - Effect 1: Validates session and syncs initial userData
// - Effect 2: Restores Google session on app mount
// - Effect 3: Subscribes to real-time Firestore updates
//
// PERFORMANCE NOTES:
// - Uses lazy initialization to prevent null userData access
// - Ref-based subscription tracking prevents duplicate Firestore listeners
// - Proper cleanup in all useEffect hooks prevents memory leaks
//
// See firebase/FIRESTORE_LOGGING.md for monitoring database operations.
// ============================================================================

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

// Initialize Google Sign-In with configuration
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

/**
 * Authentication context type definition.
 * Provides methods and state for managing user authentication.
 */
type AuthContextType = {
  /** Initiates Google Sign-In flow */
  signIn: () => Promise<void>;
  /** Signs out current user and clears session */
  signOut: () => Promise<void>;
  /** Serialized session string stored in SecureStore */
  session: string | null;
  /** Current user data from Firestore (real-time synced) */
  userData: FirebaseAuthUser | null;
  /** True while session is being loaded from storage */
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
 * Hook to access authentication context.
 * Must be used within a SessionProvider.
 *
 * @returns Auth context with signIn, signOut, session, userData, and isLoading
 * @throws Error if used outside SessionProvider
 *
 * @example
 * const { userData, signIn, signOut, isLoading } = useSession();
 * if (isLoading) return <LoadingSpinner />;
 * if (!userData) return <SignInScreen onSignIn={signIn} />;
 * return <AppContent user={userData} onSignOut={signOut} />;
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
 * Manages user persistence in Firestore after authentication.
 *
 * Creates new user document or updates existing user's lastSignedIn timestamp.
 * This ensures all authenticated users have a corresponding Firestore document.
 *
 * @param authPayload - Authentication payload from Google Sign-In
 * @returns Firestore document ID of the user, or undefined on error
 *
 * @remarks
 * - Queries Firestore by email (assumes email is unique)
 * - Updates lastSignedIn timestamp on every sign-in
 * - New users default to 'athlete' role
 * - Errors are logged to Sentry with authentication context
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
 * Converts Google Sign-In User to internal AuthPayload format.
 *
 * @param rnUser - User object from react-native-google-signin
 * @returns Standardized AuthPayload for internal use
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
 * Completes the full authentication flow after successful Google Sign-In.
 *
 * Steps:
 * 1. Signs into Firebase with Google credentials
 * 2. Creates or updates user document in Firestore
 * 3. Fetches complete user profile from Firestore
 * 4. Saves user data to secure session storage
 * 5. Sets Sentry user context for error tracking
 *
 * @param payload - Authentication payload from Google Sign-In
 * @param setSession - Function to persist session in SecureStore
 * @throws Error if user document not found after creation
 *
 * @remarks
 * This function orchestrates multiple async operations and should be called
 * after successful Google authentication but before allowing app access.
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
 * Safely extracts email from session string.
 *
 * @param session - Serialized session string from SecureStore
 * @returns User email if valid session, null otherwise
 *
 * @remarks
 * Handles JSON parse errors gracefully by returning null.
 * Used to determine if Firestore subscription should be active.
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
// Main authentication provider component that manages user session lifecycle.
//
// STATE MANAGEMENT:
// - session: Persisted string in SecureStore (contains serialized user data)
// - userData: Real-time Firestore user document (synced via listener)
// - userEmailRef: Tracks current subscription to prevent duplicate listeners
//
// EFFECT LIFECYCLE:
// Effect 1 - Session Validation:
//   - Runs when session changes
//   - Validates session format (must have id and email)
//   - Sets initial userData from session (prevents null access)
//   - Clears invalid sessions
//
// Effect 2 - Session Restoration:
//   - Runs once on mount (when no session exists)
//   - Checks for existing Google Sign-In session
//   - Restores authentication if user was previously signed in
//
// Effect 3 - Firestore Subscription:
//   - Runs when session changes
//   - Subscribes to real-time user data updates
//   - Uses ref to prevent duplicate subscriptions
//   - Properly unsubscribes on cleanup (prevents memory leaks)
//   - Updates Sentry user context with latest data
//
// PERFORMANCE OPTIMIZATION:
// - Lazy initialization prevents null userData race condition
// - Ref-based tracking prevents duplicate Firestore listeners
// - Proper cleanup in all effects prevents memory leaks
// ============================================================================

export function SessionProvider({ children }: PropsWithChildren) {
  const [[isLoading, session], setSession] = useStorageState("auth");

  // Lazy initialization: Parse session immediately to prevent null userData access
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

  // Ref to track current subscription email (prevents duplicate listeners)
  const userEmailRef = useRef<string | null>(null);

  // =========================================================================
  // EFFECT 1: Validate session format and sync initial userData
  // =========================================================================
  // Purpose: Ensures session is valid JSON with required fields (id, email)
  // Timing: Runs whenever session changes
  // Cleanup: Clears invalid sessions and resets userData
  // Performance: Sets initial userData from session for immediate availability
  // =========================================================================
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

  // =========================================================================
  // EFFECT 2: Restore existing Google session on mount
  // =========================================================================
  // Purpose: Automatically restore authentication if user was previously signed in
  // Timing: Runs once on mount (only when no session exists)
  // Cleanup: None needed (one-time operation)
  // Performance: Skips if session already exists or is loading
  // =========================================================================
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

  // =========================================================================
  // EFFECT 3: Subscribe to Firestore changes
  // =========================================================================
  // Purpose: Real-time sync of user data from Firestore
  // Timing: Runs when session changes and email is different from last subscription
  // Cleanup: CRITICAL - Always unsubscribe to prevent memory leaks
  // Performance: Uses ref to prevent duplicate subscriptions on same email
  //
  // IMPORTANT: listenToCollection returns an array, must extract first user
  // Growing call counts in tracking indicate missing cleanup (memory leak)
  // =========================================================================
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
          // ✅ CRITICAL: listenToCollection returns an array
          // Must extract first user to prevent "Cannot read property 'id' of array" errors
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

      // ✅ CLEANUP: Always return unsubscribe function to prevent memory leaks
      // Without this, listenToCollection count grows indefinitely in tracking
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

  // =========================================================================
  // AUTHENTICATION HANDLERS
  // =========================================================================

  /**
   * Handles Google Sign-In flow with comprehensive error handling.
   *
   * Steps:
   * 1. Checks Play Services availability (Android)
   * 2. Initiates Google Sign-In UI
   * 3. Retrieves authentication tokens
   * 4. Completes auth flow (Firebase + Firestore + Session)
   *
   * @throws Error on sign-in failure
   * @remarks All errors are logged to Sentry with authentication context
   */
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

  /**
   * Handles sign-out flow with complete cleanup.
   *
   * Steps:
   * 1. Signs out from Google
   * 2. Clears session from SecureStore
   * 3. Resets local userData state
   * 4. Clears email ref (stops Firestore subscription)
   * 5. Clears Sentry user context
   *
   * @remarks
   * Proper cleanup ensures no stale data remains after sign-out.
   * Email ref reset triggers Effect 3 cleanup (unsubscribes from Firestore).
   */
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
