import { DeleteTeamOptions } from "@/firebase/firestoreTypes";
import { AthleteListItem } from "@/types/athleteTypes";
import { Team, TeamSession } from "@/types/teamsTypes";
import firestore, {
  addDoc,
  collection,
  deleteDoc,
  doc,
  FirebaseFirestoreTypes,
  getDoc,
  getDocs,
  getFirestore,
  onSnapshot,
  orderBy,
  query,
  QueryConstraint,
  setDoc,
  Timestamp,
  UpdateData,
  updateDoc,
  where,
  writeBatch,
} from "@react-native-firebase/firestore";
import * as Sentry from "@sentry/react-native";
import {
  FirebaseBaseDocument,
  FirebaseDocumentSnapshot,
  FirebaseReturnedDocument,
  FirebaseTeamSessionDoc,
  IConvertDataToDBFormat,
} from "../types/dbTypes";

// ============================================================================
// FIRESTORE FUNCTION CALL TRACKING
// ============================================================================
//
// This tracking system automatically monitors all Firestore operations to help
// identify performance issues, excessive database reads, and memory leaks.
//
// FEATURES:
// - Automatic call tracking for all 24 Firestore functions
// - Real-time console logging with cumulative counts
// - Summary views and manual reset capabilities
// - Multiple access methods (UI buttons, console commands, programmatic)
//
// USAGE:
// 1. Automatic Logs: Check terminal/console for real-time operation logs
// 2. UI Buttons (Coaches only): Tap avatar → 📊 DB Stats / 🔄 Reset
// 3. Console Commands: global.firestoreStats.summary() / .reset() / .getCounts()
// 4. Programmatic: Import logFirestoreCallSummary(), resetFirestoreCallCounts()
//
// DEBUGGING TIPS:
// - Reset counters before testing: global.firestoreStats.reset()
// - View summary after operations: global.firestoreStats.summary()
// - High listenToCollection counts indicate memory leaks (missing cleanup)
// - High getDocument counts suggest need for bulk queries or caching
//
// For complete documentation, see: firebase/FIRESTORE_LOGGING.md
// ============================================================================

/**
 * Counter object to track how many times each Firestore function is called.
 * All 24 Firestore functions are tracked with cumulative counts since app start
 * or last manual reset.
 */
const firestoreCallCounts: Record<string, number> = {
  getDocument: 0,
  getDocuments: 0,
  listenToCollection: 0,
  listenToCollectionWithRef: 0,
  addDocument: 0,
  addDocumentWithQuery: 0,
  setDocument: 0,
  updateDocument: 0,
  deleteDocument: 0,
  deleteDocumentWithColRef: 0,
  getTeamSessionsForTeamsInMonth: 0,
  getTeamsForMember: 0,
  getTeamSessionsForTeamsOnDay: 0,
  createTeamSession: 0,
  getTeamsByCoachOrMemberIds: 0,
  deleteTeamAndUnassignMembers: 0,
  listDocsByFieldIn: 0,
  listDocsByFieldInWithId: 0,
  getAthletesLite: 0,
  addMemberToTeam: 0,
  removeMemberFromTeam: 0,
  createTeamSessionDoc: 0,
  updateTeamSessionDoc: 0,
  deleteTeamSessionDoc: 0,
};

/**
 * Tracks and logs Firestore function calls with automatic counting.
 *
 * This function is called at the start of every Firestore operation to:
 * - Increment the cumulative call counter for the function
 * - Log the operation with call count and contextual details
 *
 * The logged information helps identify:
 * - Performance bottlenecks (excessive calls)
 * - Memory leaks (growing listener counts)
 * - Optimization opportunities (consolidate queries)
 *
 * @param functionName - Name of the Firestore function being called
 * @param details - Optional context (collection name, doc ID, query info, etc.)
 *
 * @example
 * trackFunctionCall('getDocument', { collection: 'teams', docId: 'abc123' })
 * // Output: [Firestore] getDocument called (1x) { collection: 'teams', docId: 'abc123' }
 */
function trackFunctionCall(functionName: string, details?: any) {
  if (firestoreCallCounts[functionName] !== undefined) {
    firestoreCallCounts[functionName]++;
  }

  console.log(
    `[Firestore] ${functionName} called (${firestoreCallCounts[functionName]}x)`,
    details ? details : ""
  );
}

/**
 * Returns the current call counts for all tracked Firestore functions.
 *
 * Use this to programmatically access tracking data for analysis,
 * testing, or custom logging implementations.
 *
 * @returns Object containing function names as keys and call counts as values
 *
 * @example
 * const counts = getFirestoreCallCounts();
 * console.log(`Total getDocument calls: ${counts.getDocument}`);
 * // Check if optimization worked
 * if (counts.listenToCollection > 5) {
 *   console.warn('Too many listener subscriptions!');
 * }
 */
export function getFirestoreCallCounts() {
  return { ...firestoreCallCounts };
}

/**
 * Resets all call counters to zero.
 *
 * Use this to get fresh measurements when:
 * - Starting a new test session
 * - Measuring specific user flows
 * - Comparing before/after optimization performance
 *
 * Available via:
 * - UI: Tap 🔄 Reset button in user menu (coaches only)
 * - Console: global.firestoreStats.reset()
 * - Code: resetFirestoreCallCounts()
 *
 * @example
 * // Measure a specific feature
 * resetFirestoreCallCounts();
 * // User performs actions...
 * logFirestoreCallSummary(); // See what was called
 */
export function resetFirestoreCallCounts() {
  Object.keys(firestoreCallCounts).forEach((key) => {
    firestoreCallCounts[key] = 0;
  });
  console.log("[Firestore] Call counters reset");
}

/**
 * Logs a formatted summary of all Firestore function calls to the console.
 *
 * Displays functions sorted by call count (most called first), showing only
 * functions that have been called at least once. Includes total call count.
 *
 * This is useful for:
 * - End-of-session performance review
 * - Identifying the most frequently called operations
 * - Comparing database usage across different screens/features
 *
 * Available via:
 * - UI: Tap 📊 DB Stats button in user menu (coaches only)
 * - Console: global.firestoreStats.summary()
 * - Code: logFirestoreCallSummary()
 *
 * @example
 * // After using a feature
 * logFirestoreCallSummary();
 * // Output:
 * // ========================================
 * // FIRESTORE FUNCTION CALL SUMMARY
 * // ========================================
 * // listenToCollection                  : 3x
 * // getDocuments                        : 5x
 * // getDocument                         : 2x
 * // ----------------------------------------
 * // TOTAL CALLS: 10
 * // ========================================
 */
export function logFirestoreCallSummary() {
  console.log("========================================");
  console.log("FIRESTORE FUNCTION CALL SUMMARY");
  console.log("========================================");

  const sortedCounts = Object.entries(firestoreCallCounts)
    .sort((a, b) => b[1] - a[1])
    .filter(([, count]) => count > 0);

  if (sortedCounts.length === 0) {
    console.log("No Firestore functions have been called yet.");
  } else {
    sortedCounts.forEach(([name, count]) => {
      console.log(`${name.padEnd(35)} : ${count}x`);
    });

    const total = sortedCounts.reduce((sum, [, count]) => sum + count, 0);
    console.log("----------------------------------------");
    console.log(`TOTAL CALLS: ${total}`);
  }
  console.log("========================================");
}

// ============================================================================
// GLOBAL DEBUGGING INTERFACE
// ============================================================================
// Make tracking functions available globally for easy access in dev console.
// This enables developers to quickly inspect and debug Firestore operations
// without modifying code or using UI buttons.
//
// Usage in browser DevTools or React Native debugger console:
// - global.firestoreStats.summary()  → Show formatted summary
// - global.firestoreStats.reset()    → Reset all counters
// - global.firestoreStats.getCounts() → Get raw counts object
//
// See firebase/FIRESTORE_LOGGING.md for complete documentation.
// ============================================================================
if (typeof global !== "undefined") {
  (global as any).firestoreStats = {
    getCounts: getFirestoreCallCounts,
    reset: resetFirestoreCallCounts,
    summary: logFirestoreCallSummary,
  };

  // Log helpful startup message to guide developers
  console.log("📊 Firestore call tracking enabled!");
  console.log("💡 Use global.firestoreStats.summary() to view stats");
  console.log("🔄 Use global.firestoreStats.reset() to reset counters");
  console.log("📖 Full docs: firebase/FIRESTORE_LOGGING.md");
}

// ============================================================================
// FIRESTORE DATABASE REFERENCES
// ============================================================================
// Centralized Firestore database instance and collection references.
// Import these constants instead of creating new references to ensure consistency.
// ============================================================================

export const DB = getFirestore();
export const DB_COLLECTION_AUTHUSERS = collection(DB, "authUsers");
export const DB_COLLECTION_TEAMS = collection(DB, "teams");
export const DB_COLLECTION_TEAMSESSIONS = collection(DB, "teamSessions");
export const DB_COLLECTION_CONVERSATIONS = collection(DB, "conversations");
export const DB_COLLECTION_EVENTS = collection(DB, "events");
export const DB_COLLECTION_COACHES = collection(DB, "coaches");
export const DB_COLLECTION_USERS = collection(DB, "users");

// ============================================================================
// CORE FIRESTORE OPERATIONS
// ============================================================================
// All functions below include automatic call tracking. Each function logs:
// - Function name and call count
// - Collection/document details
// - Query parameters (where applicable)
//
// See firebase/FIRESTORE_LOGGING.md for monitoring and optimization guidance.
// ============================================================================

/**
 * Retrieves a single document from a Firestore collection by its ID.
 *
 * Automatically tracked for performance monitoring. Use this for fetching
 * individual documents. For multiple documents, prefer `getDocuments` with
 * a query to reduce database reads.
 *
 * @template T - The type of the document data
 * @param docId - The ID of the document to fetch
 * @param pCollection - The name of the Firestore collection
 * @param isTest - Optional flag to enable verbose logging for testing (default: false)
 * @returns Promise resolving to the document data with ID, or null if not found
 *
 * @example
 * const user = await getDocument<FirebaseAuthUser>('user123', 'authUsers');
 * if (user) {
 *   console.log(user.email); // Document data
 *   console.log(user.id);    // Document ID
 * }
 */
export const getDocument = async <T>(
  docId: string,
  pCollection: string,
  isTest: boolean = false
): Promise<(T & FirebaseReturnedDocument) | null> => {
  trackFunctionCall("getDocument", { collection: pCollection, docId });

  try {
    const docRef = doc(DB, pCollection, docId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      if (isTest) {
        console.log(
          `Fetched from collection ${pCollection} with ID: ${docId}`,
          docSnap.data()
        );
      }
      return { ...(docSnap.data() as T), id: docSnap.id };
    } else {
      if (isTest) {
        let msg = `FAILED to Fetch from collection ${pCollection} with ID: ${docId}`;
        console.error(msg);
        alert(msg);
      }
      return null;
    }
  } catch (error) {
    console.error(
      `[getDocument] Error fetching document ${docId} from ${pCollection}:`,
      error
    );
    Sentry.captureException(error, {
      tags: {
        feature: "firestore",
        action: "get-document",
        collection: pCollection,
      },
      extra: {
        docId,
        collection: pCollection,
      },
    });
    return null;
  }
};

/**
 * Retrieves multiple documents from a Firestore collection using query constraints.
 *
 * Automatically tracked for performance monitoring. Prefer this over multiple
 * `getDocument` calls when fetching related documents. Use query constraints
 * to filter results and reduce unnecessary data transfer.
 *
 * @template T - The type of the document data
 * @param pCollection - The name of the Firestore collection to query
 * @param queryConstraints - Firestore query (e.g., where, orderBy, limit). Defaults to entire collection
 * @param isTest - If true, logs snapshot and results for debugging
 * @returns Promise resolving to array of documents with IDs
 *
 * @example
 * // Get all active teams for a user
 * const teams = await getDocuments<Team>(
 *   'teams',
 *   query(
 *     collection(DB, 'teams'),
 *     where('memberIds', 'array-contains', userId),
 *     where('isActive', '==', true)
 *   )
 * );
 */
export const getDocuments = async <T extends FirebaseReturnedDocument>(
  pCollection: string,
  queryConstraints: FirebaseFirestoreTypes.Query<T> = query(
    collection(DB, pCollection)
  ),
  isTest: boolean = false
): Promise<(T & FirebaseReturnedDocument)[]> => {
  trackFunctionCall("getDocuments", { collection: pCollection });

  try {
    const snapshot = await getDocs(queryConstraints);
    const returnedCollection: (T & FirebaseReturnedDocument)[] = [];

    snapshot.forEach((docSnap: any) => {
      returnedCollection.push({
        ...(docSnap.data() as T),
        id: docSnap.id,
      });
    });
    if (isTest) {
      console.log(`Collection Snapshot`, snapshot);
      console.log(
        `Returned everything from ${pCollection} `,
        returnedCollection
      );
    }
    return returnedCollection;
  } catch (error) {
    console.error(
      `[getDocuments] Error fetching documents from ${pCollection}:`,
      error
    );
    Sentry.captureException(error, {
      tags: {
        feature: "firestore",
        action: "get-documents",
        collection: pCollection,
      },
    });
    return [];
  }
};

/**
 * Sets up a real-time listener for a Firestore collection with automatic updates.
 *
 * **IMPORTANT**: This function creates a persistent connection to Firestore.
 * Always call the returned unsubscribe function in cleanup to prevent memory leaks.
 * Multiple calls without cleanup will show up in tracking as increasing counts.
 *
 * Automatically tracked for performance monitoring. Growing call counts for this
 * function indicate memory leaks from missing unsubscribe calls.
 *
 * @template T - The type of the document data
 * @param setterFunction - Callback invoked with array of documents on each update
 * @param pCollection - The name of the Firestore collection to listen to
 * @param queryConstraints - Firestore query to filter results (default: entire collection)
 * @param isTest - If true, enables verbose logging for debugging
 * @returns Unsubscribe function - MUST be called in cleanup (useEffect return)
 *
 * @example
 * // ✅ CORRECT: Proper cleanup in useEffect
 * useEffect(() => {
 *   const unsubscribe = listenToCollection<Team>(
 *     (teams) => setTeams(teams),
 *     'teams',
 *     query(collection(DB, 'teams'), where('coachId', '==', userId))
 *   );
 *
 *   // Critical: Always return cleanup function
 *   return () => {
 *     if (unsubscribe) unsubscribe();
 *   };
 * }, [userId]);
 *
 * @example
 * // ❌ WRONG: Missing cleanup causes memory leak
 * useEffect(() => {
 *   listenToCollection((teams) => setTeams(teams), 'teams');
 *   // Missing return statement!
 * }, []);
 */
export const listenToCollection = <T>(
  setterFunction: Function,
  pCollection: string,
  queryConstraints: FirebaseFirestoreTypes.Query = query(
    collection(DB, pCollection)
  ),
  isTest: boolean = false
) => {
  trackFunctionCall("listenToCollection", { collection: pCollection });

  try {
    if (isTest) {
      console.log(
        `[listenToCollection] Listening to collection: ${pCollection}`
      );
      if (queryConstraints) {
        console.log(
          `[listenToCollection] Using custom query constraints`,
          queryConstraints
        );
      }
    }
    const unsubscribe = onSnapshot(queryConstraints, (snapshot) => {
      if (snapshot !== null) {
        if (isTest) {
          console.log(
            `[listenToCollection] Snapshot received for ${pCollection}:`,
            snapshot
          );
        }
        const returnedCollection: FirebaseReturnedDocument[] = [];
        snapshot.forEach((returnedDoc: FirebaseDocumentSnapshot<T>) => {
          returnedCollection.push({
            ...returnedDoc.data(),
            id: returnedDoc.id,
          });
        });
        setterFunction(returnedCollection);
      } else {
        if (isTest) {
          console.log(
            `[listenToCollection] No documents found in collection ${pCollection}.`
          );
        }
        setterFunction([]);
      }
    });
    return unsubscribe;
  } catch (error) {
    console.error(
      `[listenToCollection] Error listening to collection ${pCollection}:`,
      error
    );
    throw error;
  }
};

/**
 * Listens to real-time updates from a Firestore collection reference and invokes a callback with the updated documents.
 *
 * @template T - An array of `FirebaseReturnedDocument` objects.
 * @param callback - A function to be called with the updated collection data.
 * @param collectionRef - The Firestore collection reference to listen to.
 * @returns A function to unsubscribe from the collection listener.
 *
 * @generated This documentation was generated by an AI assistant
 */
export const listenToCollectionWithRef = (
  callback: Function,
  collectionRef: FirebaseFirestoreTypes.CollectionReference<FirebaseFirestoreTypes.DocumentData>
) => {
  trackFunctionCall("listenToCollectionWithRef", {
    collection: collectionRef.path,
  });

  const unsubscribe = onSnapshot(collectionRef, (snapshot) => {
    const returnedCollection: FirebaseReturnedDocument[] = [];
    snapshot.forEach((returnedDoc: FirebaseBaseDocument) => {
      returnedCollection.push({ ...returnedDoc, id: returnedDoc.id });
    });
    callback(returnedCollection);
  });
  return unsubscribe;
};

/**
 * Adds a new document to the specified Firestore collection.
 *
 * @template T - The type of the object to be added.
 * @param object - The object to be added as a document.
 * @param pCollection - The name of the Firestore collection.
 * @param isTest - Optional flag to log the operation for testing purposes. Defaults to false.
 * @returns A promise that resolves to the ID of the newly added document.
 *
 * @generated This documentation was generated by an AI assistant
 */
export const addDocument = async <T extends FirebaseBaseDocument>(
  object: T,
  pCollection: string,
  isTest: boolean = false
): Promise<string> => {
  trackFunctionCall("addDocument", { collection: pCollection });

  try {
    const { id, ...otherItems } = object;
    const docRef = await addDoc(collection(DB, pCollection), { ...otherItems });

    if (isTest) {
      console.log(
        `FB_ADD_DOC:A new document has been to collection ${pCollection} with ID:${docRef.id}`
      );
    }
    return docRef.id;
  } catch (error) {
    console.error(
      `[addDocument] Error adding document to ${pCollection}:`,
      error
    );
    Sentry.captureException(error, {
      tags: {
        feature: "firestore",
        action: "add-document",
        collection: pCollection,
      },
    });
    throw error;
  }
};

/**
 * Adds a new document to a Firestore collection using the provided query constraint.
 *
 * @template T - The type of the document to be added, extending FirebaseBaseDocument.
 * @param object - The document object to add, including an `id` property.
 * @param pQuery - The Firestore query constraint specifying the collection reference.
 * @param isTest - Optional flag to enable logging for testing purposes. Defaults to `false`.
 * @returns A promise that resolves to the ID of the newly added document.
 *
 * @generated This documentation was generated by an AI assistant
 */
export const addDocumentWithQuery = async <T extends FirebaseBaseDocument>(
  object: T,
  pQuery: QueryConstraint,
  isTest: boolean = false
): Promise<string> => {
  trackFunctionCall("addDocumentWithQuery");

  const { id, ...otherItems } = object;
  const docRef = await addDoc(pQuery, { ...otherItems });

  if (isTest) {
    console.log(
      `FB_ADD_DOC:A new document has been to collection ${pQuery} with ID:${docRef.id}`
    );
  }
  return docRef.id;
};

/**
 * Sets a document in the specified Firestore collection.
 *
 * @template T - The type of the object to be stored, which must extend `FirebaseReturnedDocument`.
 * @param object - The document object to be stored, must include an `id` property.
 * @param pCollection - The name of the Firestore collection where the document will be stored.
 * @param isTest - Optional flag to enable test mode. If true, logs additional information and compares the document before and after setting.
 * @returns A promise that resolves when the document has been set.
 *
 * @generated This documentation was generated by an AI assistant
 */
export const setDocument = async <T>(
  object: T & FirebaseReturnedDocument,
  pCollection: string,
  isTest: boolean = false
) => {
  trackFunctionCall("setDocument", {
    collection: pCollection,
    docId: object.id,
  });

  try {
    let originalFetch;
    let newFetch;
    if (isTest) {
      console.log(
        `FB_SET_DOC:Set Document function has been fired with ID: ${object.id}`
      );
      console.log(`FB_SET_DOC:Fetching Old Document`);
      originalFetch = await getDocument(object.id, pCollection, isTest);
    }
    const docRef = doc(DB, pCollection, object.id);
    await setDoc(docRef, object);
    if (isTest) {
      console.log(`FB_SET_DOC:Fetching New Document`);
      newFetch = await getDocument(object.id, pCollection, isTest);
      if (originalFetch !== newFetch) {
        console.log(`FB_SET_DOC:Document value has been changed`);
      } else {
        console.log(`FB_SET_DOC:Document has not been changed`);
      }
      console.log(`FB_SET_DOC:New Doc`, originalFetch);
      console.log(`FB_SET_DOC:Old Doc`, newFetch);
    }
  } catch (error) {
    console.error(
      `[setDocument] Error setting document in ${pCollection}:`,
      error
    );
    Sentry.captureException(error, {
      tags: {
        feature: "firestore",
        action: "set-document",
        collection: pCollection,
      },
      extra: {
        docId: object.id,
      },
    });
    throw error;
  }
};

/**
 * Updates a Firestore document with the provided data.
 *
 * @template T - The type of the document being updated, extending `FirebaseReturnedDocument`.
 * @param object - The updated data for the document, including its `id`.
 * @param pCollection - The name of the Firestore collection containing the document.
 * @param isTest - Optional flag to enable verbose logging and fetch the document before and after update for testing purposes. Defaults to `false`.
 * @returns A promise that resolves when the document has been updated.
 *
 * @remarks
 * If `isTest` is `true`, the function logs the process and compares the document before and after the update.
 *
 * @generated This documentation was generated by an AI assistant
 */
export const updateDocument = async <
  T extends UpdateData<FirebaseBaseDocument>,
>(
  object: UpdateData<T> & FirebaseBaseDocument,
  pCollection: string,
  pQuery: QueryConstraint = query(collection(DB, pCollection)),
  isTest: boolean = false
) => {
  trackFunctionCall("updateDocument", {
    collection: pCollection,
    docId: object.id,
  });

  try {
    let originalFetch;
    let newFetch;
    if (isTest) {
      console.log(
        `FB_UPD_DOC:Update Document function has been fired with ID: ${object.id}`
      );
      console.log(`FB_UPD_DOC:Fetching Old Document`);
      originalFetch = await getDocument(object.id, pCollection, isTest);
    }
    const { id, ...updateData } = object;
    const docRef = doc(DB, pCollection, id);
    await updateDoc(docRef, {
      ...updateData,
      updatedAt: Timestamp.now(),
    });
    if (isTest) {
      console.log(`FB_UPD_DOC:Fetching New Document`);
      newFetch = await getDocument(id, pCollection, isTest);
      if (JSON.stringify(originalFetch) !== JSON.stringify(newFetch)) {
        console.log(`FB_UPD_DOC:Document value has been changed`);
      } else {
        console.log(`FB_UPD_DOC:Document has not been changed`);
      }
      console.log(`FB_UPD_DOC:New Doc`, newFetch);
      console.log(`FB_UPD_DOC:Old Doc`, originalFetch);
    }
  } catch (error) {
    console.error(
      `[updateDocument] Error updating document in ${pCollection}:`,
      error
    );
    Sentry.captureException(error, {
      tags: {
        feature: "firestore",
        action: "update-document",
        collection: pCollection,
      },
      extra: {
        docId: object.id,
      },
    });
    throw error;
  }
};

export const deleteDocument = async <T>(
  object: T & FirebaseReturnedDocument,
  pCollection: string,
  isTest: boolean = false
) => {
  trackFunctionCall("deleteDocument", {
    collection: pCollection,
    docId: object.id,
  });

  try {
    let originalFetch;
    let newFetch;
    if (isTest) {
      console.log(
        `FB_DEL_DOC:Set Document function has been fired with ID: ${object.id}`
      );
      console.log(`FB_DEL_DOC:Fetching Old Document`);
      originalFetch = await getDocument(object.id, pCollection, isTest);
    }
    const docRef = doc(DB, pCollection, object.id);
    await deleteDoc(docRef);
    if (isTest) {
      console.log(`FB_DEL_DOC:Fetching New Document`);
      newFetch = await getDocument(object.id, pCollection, isTest);
      if (originalFetch !== newFetch) {
        console.log(`FB_DEL_DOC:Document value has been changed`);
      } else {
        console.log(`FB_DEL_DOC:Document has not been changed`);
      }
      console.log(`FB_DEL_DOC:New Doc`, originalFetch);
      console.log(`FB_DEL_DOC:Old Doc`, newFetch);
    }
  } catch (error) {
    console.error(
      `[deleteDocument] Error deleting document from ${pCollection}:`,
      error
    );
    Sentry.captureException(error, {
      tags: {
        feature: "firestore",
        action: "delete-document",
        collection: pCollection,
      },
      extra: {
        docId: object.id,
      },
    });
    throw error;
  }
};

/**
 * Deletes a document from a specified Firestore collection reference.
 *
 * @template T - The type of the object to delete, which must extend FirebaseReturnedDocument.
 * @param object - The document object to delete, must contain an `id` property.
 * @param pCollection - The Firestore collection reference from which to delete the document.
 * @param isTest - Optional flag to enable verbose logging and fetch the document before and after deletion for testing purposes. Defaults to `false`.
 *
 * @remarks
 * When `isTest` is `true`, the function logs the document's state before and after deletion,
 * and checks if the document has been successfully deleted.
 *
 * @generated This documentation was generated by an AI assistant
 */
export const deleteDocumentWithColRef = async <T>(
  object: T & FirebaseReturnedDocument,
  pCollection: FirebaseFirestoreTypes.CollectionReference<FirebaseFirestoreTypes.DocumentData>,
  isTest: boolean = false
) => {
  trackFunctionCall("deleteDocumentWithColRef", { docId: object.id });

  let originalFetch;
  let newFetch;
  if (isTest) {
    console.log(
      `FB_DEL_DOC:Set Document function has been fired with ID: ${object.id}`
    );
    console.log(`FB_DEL_DOC:Fetching Old Document`);
    originalFetch = await getDoc(doc(pCollection, object.id));
  }
  await deleteDoc(doc(pCollection, object.id));
  if (isTest) {
    console.log(`FB_DEL_DOC:Fetching New Document`);
    newFetch = await getDoc(doc(pCollection, object.id));
    if (originalFetch !== newFetch) {
      console.log(`FB_DEL_DOC:Document value has been changed`);
    } else {
      console.log(`FB_DEL_DOC:Document has not been changed`);
    }
    console.log(`FB_DEL_DOC:New Doc`, originalFetch);
    console.log(`FB_DEL_DOC:Old Doc`, newFetch);
  }
};

/**
 * Converts the given input to a JavaScript Date object.
 * If the input is already a Date instance, it is returned as-is.
 *
 * @param {unknown} x - The value to convert into a Date.
 * @returns {Date} A valid Date object derived from the input.
 */
function toDate(x: any): Date {
  return x instanceof Date ? x : new Date(x);
}

/**
 * Normalizes a time argument into a [start, end] tuple of Date objects.
 * Accepts various shapes (array, object with start/end keys, etc.).
 *
 * @param {unknown} time - A time input, which can be an array [start, end] or an object with date fields.
 * @returns {[Date, Date]} A tuple representing the normalized start and end times.
 */
function normalizeTimeArg(time: any): [Date, Date] {
  if (Array.isArray(time)) {
    const [s, e] = time;
    return [toDate(s), toDate(e)];
  }

  const s = time?.start ?? time?.startAt ?? time?.startDate;
  const e = time?.end ?? time?.endAt ?? time?.endDate;
  return [toDate(s), toDate(e)];
}

/**
 * Normalizes a location argument into a [name, latitude, longitude] tuple of strings.
 * Supports both array-based and object-based input formats.
 *
 * @param {unknown} loc - A location input, which can be an array or an object with name/lat/lng properties.
 * @returns {[string, string, string]} A tuple containing [locationName, latitude, longitude].
 */
function normalizeLocationArg(loc: any): [string, string, string] {
  if (Array.isArray(loc)) {
    return [String(loc[0] ?? ""), String(loc[1] ?? ""), String(loc[2] ?? "")];
  }
  const name = loc?.locationName ?? loc?.name ?? "";
  const lat = loc?.latitude ?? loc?.lat ?? "";
  const lng = loc?.longitude ?? loc?.lng ?? "";
  return [String(name), String(lat), String(lng)];
}

/**
 * Converts raw session input into a standardized Firestore-compatible format.
 * Ensures all fields (time, location, etc.) are normalized before writing to DB.
 *
 * @param {string} title - The session or event title.
 * @param {unknown} location - The raw location data to be normalized.
 * @param {unknown} time - The raw time data to be normalized into [startDate, endDate].
 * @param {string} [coachNote] - Optional note or comment provided by the coach.
 * @returns {object} A normalized object ready for Firestore storage.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const convertToDBFormat: IConvertDataToDBFormat = (
  title,
  location,
  time,
  coachNote
) => {
  const [startDate, endDate] = normalizeTimeArg(time);
  const locTuple = normalizeLocationArg(location);

  return {
    eventTitle: title,
    coachNote,
    location: locTuple,
    time: [startDate, endDate],
  };
};

/**
 * Builds an inclusive Firestore timestamp range.
 *
 * @param start - Start date (inclusive).
 * @param endInclusive - End date (inclusive).
 * @returns An object with `{ s, e }` where both are Firestore Timestamps.
 *
 * @example
 * const { s, e } = tsRangeInclusive(firstDay, lastDay);
 * where("startAt", ">=", s), where("startAt", "<=", e)
 */
function tsRangeInclusive(start: Date, endInclusive: Date) {
  return { s: Timestamp.fromDate(start), e: Timestamp.fromDate(endInclusive) };
}

/**
 * Retrieves all team session documents for the given teams within a month range (inclusive).
 *
 * @template T - The Team Session document shape extended with `id` from Firestore.
 * @param teamIds - Team document ids to query for.
 * @param monthStart - Month start (inclusive).
 * @param monthEndInclusive - Month end (inclusive).
 * @returns A promise resolving to all matching session documents across the provided teams.
 *
 * @remarks
 * - Uses `where("teamId","in", teamIdsChunk)` with chunk size ≤ 10, combined with a date range on `startAt`
 *   and `orderBy("startAt","asc")`.
 * - **Requires a composite index** on `teamSessions(teamId asc, startAt asc)`.
 * - If you later change the sort direction, you will need a matching composite index for that direction.
 */
export async function getTeamSessionsForTeamsInMonth(
  teamIds: string[],
  monthStart: Date,
  monthEndInclusive: Date
): Promise<(FirebaseTeamSessionDoc & FirebaseReturnedDocument)[]> {
  trackFunctionCall("getTeamSessionsForTeamsInMonth", {
    teamCount: teamIds.length,
    monthStart: monthStart.toISOString().split("T")[0],
    monthEnd: monthEndInclusive.toISOString().split("T")[0],
  });

  if (!teamIds.length) return [];
  const out: (FirebaseTeamSessionDoc & FirebaseReturnedDocument)[] = [];
  const { s, e } = tsRangeInclusive(monthStart, monthEndInclusive);

  for (const ids of chunk(teamIds, 10)) {
    const qx = query(
      DB_COLLECTION_TEAMSESSIONS,
      where("teamId", "in", ids),
      where("startAt", ">=", s),
      where("startAt", "<=", e),
      orderBy("startAt", "asc")
    ) as FirebaseFirestoreTypes.Query<
      FirebaseTeamSessionDoc & FirebaseReturnedDocument
    >;

    const part = await getDocuments<
      FirebaseTeamSessionDoc & FirebaseReturnedDocument
    >("teamSessions", qx);
    out.push(...part);
  }
  return out;
}

/**
 * Fetches all teams that contain the given user id in their `memberIds` array.
 *
 * @template T - The Team document shape extended with `id` from Firestore.
 * @param uid - The athlete's user id (must match the `authUsers` document id you store in `memberIds`).
 * @returns A promise that resolves to the list of teams the user belongs to.
 *
 * @remarks
 * Uses an `array-contains` query on `teams.memberIds`. No composite index is required for this query.
 */
export async function getTeamsForMember(
  uid: string
): Promise<(Team & FirebaseReturnedDocument)[]> {
  trackFunctionCall("getTeamsForMember", { uid });

  const q = query(
    DB_COLLECTION_TEAMS,
    where("memberIds", "array-contains", uid)
  ) as FirebaseFirestoreTypes.Query<Team & FirebaseReturnedDocument>;
  return getDocuments<Team & FirebaseReturnedDocument>("teams", q);
}

/**
 * Retrieves all team session documents for the given teams within a single day range
 * (inclusive start, exclusive end).
 *
 * @template T - The Team Session document shape extended with `id` from Firestore.
 * @param teamIds - Team document ids to query for.
 * @param dayStart - Day start (inclusive).
 * @param dayEndExclusive - Day end (exclusive; usually next day's 00:00).
 * @returns A promise resolving to all matching session documents across the provided teams for the day.
 *
 * @remarks
 * - Uses `where("teamId","in", teamIdsChunk)` with chunk size ≤ 10, combined with a date range on `startAt`
 *   and `orderBy("startAt","asc")`.
 * - **Requires a composite index** on `teamSessions(teamId asc, startAt asc)`.
 * - For performance, ensure `startAt` is a Firestore `Timestamp` and not a string.
 */

/**
 * Builds a Firestore timestamp range for a single day (inclusive start, exclusive end).
 *
 * @param start - Day start (inclusive, usually 00:00).
 * @param endExclusive - Day end (exclusive, usually next day's 00:00).
 * @returns An object with `{ s, e }` where both are Firestore Timestamps.
 *
 * @example
 * const { s, e } = tsRangeDay(dayStart, nextDayStart);
 * where("startAt", ">=", s), where("startAt", "<", e)
 */

/**
 * Splits an array into chunks of a given size.
 *
 * @template T - The element type of the input array.
 * @param arr - The array to split.
 * @param size - Maximum chunk size (defaults to 10).
 * @returns An array of sub-arrays, each with at most `size` elements.
 *
 * @remarks
 * Firestore `in` queries accept up to 10 values. This helper is used to stay within that limit.
 */
function chunk<T>(arr: T[], size = 10): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

function tsRangeDay(start: Date, endExclusive: Date) {
  return { s: Timestamp.fromDate(start), e: Timestamp.fromDate(endExclusive) };
}

export async function getTeamSessionsForTeamsOnDay(
  teamIds: string[],
  dayStart: Date,
  dayEndExclusive: Date
): Promise<(FirebaseTeamSessionDoc & FirebaseReturnedDocument)[]> {
  trackFunctionCall("getTeamSessionsForTeamsOnDay", {
    teamCount: teamIds.length,
    day: dayStart.toISOString().split("T")[0],
  });

  if (!teamIds.length) return [];
  const out: (FirebaseTeamSessionDoc & FirebaseReturnedDocument)[] = [];
  const { s, e } = tsRangeDay(dayStart, dayEndExclusive);

  for (const ids of chunk(teamIds, 10)) {
    const qx = query(
      DB_COLLECTION_TEAMSESSIONS,
      where("teamId", "in", ids),
      where("startAt", ">=", s),
      where("startAt", "<", e),
      orderBy("startAt", "asc")
    ) as FirebaseFirestoreTypes.Query<
      FirebaseTeamSessionDoc & FirebaseReturnedDocument
    >;

    const part = await getDocuments<
      FirebaseTeamSessionDoc & FirebaseReturnedDocument
    >("teamSessions", qx);
    out.push(...part);
  }
  return out;
}

/**
 * Creates a new team session document in Firestore.
 * Delegates the write operation to the generic addDocument helper.
 *
 * @param {TeamSession & FirebaseBaseDocument} input - The team session data to store in the 'teams' collection.
 * @returns {Promise<void>} A promise that resolves when the document has been added.
 */
export async function createTeamSession(
  input: TeamSession & FirebaseBaseDocument
): Promise<void> {
  trackFunctionCall("createTeamSession", { teamId: input.id });
  addDocument(input, "teams");
}

/**
 * Returns a new array with duplicate values removed.
 *
 * @template T
 * @param {T[]} arr - The input array that may contain duplicates.
 * @returns {T[]} A new array containing only unique elements.
 */
function uniq<T>(arr: T[]): T[] {
  return Array.from(new Set(arr));
}

/**
 * Fetch teams where the coach ID or any member ID matches the provided candidates.
 * Uses two queries:
 *  - coachId IN ids
 *  - memberIds ARRAY_CONTAINS_ANY ids
 * Results are merged and de-duplicated by team ID.
 *
 * Note: Firestore limits `in` and `array-contains-any` to 10 values per query.
 * This function currently queries only the first 10 ids.
 *
 * @param {string[]} candidateIds - Candidate user IDs (coach or member). Falsy entries are ignored.
 * @returns {Promise<(Team & FirebaseReturnedDocument)[]>} A list of matching teams without duplicates.
 */
export async function getTeamsByCoachOrMemberIds(
  candidateIds: string[]
): Promise<(Team & FirebaseReturnedDocument)[]> {
  trackFunctionCall("getTeamsByCoachOrMemberIds", {
    idCount: candidateIds.length,
  });

  const ids = uniq((candidateIds || []).filter(Boolean));
  if (!ids.length) return [];

  const take = ids.slice(0, 10); // Firestore limitation (max 10 values per query)

  const qByCoach = query<Team & FirebaseReturnedDocument>(
    DB_COLLECTION_TEAMS,
    where("coachId", "in", take)
  );
  const qByMember = query<Team & FirebaseReturnedDocument>(
    DB_COLLECTION_TEAMS,
    where("memberIds", "array-contains-any", take)
  );

  const [byCoach, byMember] = await Promise.all([
    getDocuments<Team & FirebaseReturnedDocument>("teams", qByCoach),
    getDocuments<Team & FirebaseReturnedDocument>("teams", qByMember),
  ]);

  // Deduplicate results (some teams may appear in both queries)
  const map = new Map<string, Team & FirebaseReturnedDocument>();
  for (const t of byCoach) map.set(t.id, t);
  for (const t of byMember) map.set(t.id, t);

  return Array.from(map.values());
}

/**
 * Helper type that augments any shape with a Firestore document `id`.
 *
 * @template T - The base object type to augment.
 */
export type WithId<T> = T & { id: string };

/**
 * Shape of a new Firestore document before creation.
 * Excludes auto-managed fields (`id`, `createdAt`, `updatedAt`) while allowing
 * optional overrides for timestamps when needed (e.g., backfills).
 *
 * @template T - The document schema type.
 */
export type NewDoc<T> = Omit<T, "id" | "createdAt" | "updatedAt"> & {
  createdAt?: FirebaseFirestoreTypes.Timestamp;
  updatedAt?: FirebaseFirestoreTypes.Timestamp;
};

/**
 * Commits an array of Firestore write batches sequentially.
 *
 * This helper ensures that Firestore batch writes are executed one after another
 * instead of all at once, which can help prevent resource contention or API throttling.
 *
 * @param {FirebaseFirestoreTypes.WriteBatch[]} batches - Array of Firestore write batches to commit.
 * @returns {Promise<void>} A promise that resolves after all batches have been committed.
 */
async function commitInChunks(batches: FirebaseFirestoreTypes.WriteBatch[]) {
  for (const b of batches) {
    await b.commit();
  }
}

/**
 * Delete a team with the given teamId and
 * update all user documents belonging to that team by setting their teamId field to null.
 * - The UI layer does not need to import Firebase directly
 * - Automatically injects updatedAt timestamps (if enabled)
 * - Supports batch limits (max 500 writes per batch)
 * - Returns: { updatedCount, deletedTeamId }
 */
export async function deleteTeamAndUnassignMembers(
  teamId: string,
  opts: DeleteTeamOptions = {}
): Promise<{ updatedCount: number; deletedTeamId: string }> {
  trackFunctionCall("deleteTeamAndUnassignMembers", { teamId });

  const {
    teamCollectionName = "teams",
    userCollectionName = "authUsers",
    userTeamIdField = "teamId",
    autoTimestampUpdatedAt = true,
  } = opts;

  // 1) Fetch all users assigned to this team
  const usersCol = collection(DB, userCollectionName);
  const qSnap = await getDocs(
    query(usersCol, where(userTeamIdField, "==", teamId)) as any
  );

  // 2) Batch update users (respecting the 500 write limit)
  const now = Timestamp.now();
  const MAX_PER_BATCH = 450;
  let currentBatch = writeBatch(DB);
  let opsInCurrent = 0;
  const batches: FirebaseFirestoreTypes.WriteBatch[] = [];

  const pushBatchIfFull = () => {
    if (opsInCurrent >= MAX_PER_BATCH) {
      batches.push(currentBatch);
      currentBatch = writeBatch(DB);
      opsInCurrent = 0;
    }
  };

  for (const d of qSnap.docs as FirebaseFirestoreTypes.QueryDocumentSnapshot<FirebaseFirestoreTypes.DocumentData>[]) {
    const ref = doc(DB, userCollectionName, d.id);
    const payload: Record<string, unknown> = { [userTeamIdField]: null };
    if (autoTimestampUpdatedAt) payload.updatedAt = now;

    currentBatch.update(ref, payload);
    opsInCurrent += 1;
    pushBatchIfFull();
  }

  // Push trailing non-empty batch
  if (opsInCurrent > 0) {
    batches.push(currentBatch);
  }

  // 3) Commit all batches (only non-empty were pushed)
  await commitInChunks(batches);

  // 4) Delete the team document
  const teamRef = doc(DB, teamCollectionName, teamId);
  await deleteDoc(teamRef);

  return { updatedCount: qSnap.size, deletedTeamId: teamId };
}

/**
 * Query documents from a collection where `field` is in `values`.
 * Handles Firestore's `in` operator limit (max 10 values) by chunking and merging results.
 *
 * @template T - The mapped return type for each document.
 * @param {string} collectionName - Firestore collection path.
 * @param {string} field - Field name to filter with the `in` operator.
 * @param {ReadonlyArray<unknown>} values - Values used for the `in` filter.
 * @param {(data: FirebaseFirestoreTypes.DocumentData, id: string) => T} mapDoc
 *        Mapper that converts raw Firestore data + document id into type `T`.
 * @returns {Promise<T[]>} An array of mapped documents across all chunks.
 */
export async function listDocsByFieldIn<T>(
  collectionName: string,
  field: string,
  values: readonly unknown[],
  mapDoc: (data: FirebaseFirestoreTypes.DocumentData, id: string) => T
): Promise<T[]> {
  trackFunctionCall("listDocsByFieldIn", {
    collection: collectionName,
    field,
    valueCount: values.length,
  });

  const uniqVals = Array.from(new Set(values)).filter(
    (v) => v !== undefined && v !== null
  );
  if (uniqVals.length === 0) return [];

  const chunks: unknown[][] = [];
  for (let i = 0; i < uniqVals.length; i += 10)
    chunks.push(uniqVals.slice(i, i + 10));

  const colRef = collection(DB, collectionName);
  const queries = chunks.map((vals) =>
    getDocs(
      query(
        colRef,
        where(field, "in", vals as unknown[])
      ) as FirebaseFirestoreTypes.Query<FirebaseFirestoreTypes.DocumentData>
    )
  );

  const snapshots = await Promise.all(queries);
  const out: T[] = [];
  for (const snap of snapshots) {
    for (const d of snap.docs as FirebaseFirestoreTypes.QueryDocumentSnapshot<FirebaseFirestoreTypes.DocumentData>[]) {
      out.push(mapDoc(d.data(), d.id));
    }
  }
  return out;
}

/**
 * Convenience wrapper over `listDocsByFieldIn` for documents that include an `id` field.
 * If no mapper is provided, it defaults to `{ ...data, id }` cast to `T`.
 *
 * @template T extends FirebaseBaseDocument - Document shape that includes an `id` field.
 * @param {string} collectionName - Firestore collection path.
 * @param {string} field - Field name to filter with the `in` operator.
 * @param {ReadonlyArray<unknown>} values - Values used for the `in` filter.
 * @param {(data: Omit<T, "id">, id: string) => T} [mapDoc]
 *        Optional mapper that receives data without `id` and returns `T`.
 *        If omitted, a default mapper `{ ...data, id } as T` is used.
 * @returns {Promise<T[]>} An array of typed documents across all chunks.
 */
export async function listDocsByFieldInWithId<T extends FirebaseBaseDocument>(
  collectionName: string,
  field: string,
  values: readonly unknown[],
  mapDoc?: (data: Omit<T, "id">, id: string) => T
): Promise<T[]> {
  trackFunctionCall("listDocsByFieldInWithId", {
    collection: collectionName,
    field,
    valueCount: values.length,
  });

  return listDocsByFieldIn<T>(collectionName, field, values, (data, id) =>
    mapDoc
      ? mapDoc(data as Omit<T, "id">, id)
      : ({ ...(data as object), id } as T)
  );
}

/**
 * Options used to configure `getAthletesLite()`.
 *
 * @property {string} [collectionName="users"] - Firestore collection name that stores user documents.
 * @property {string} [roleField="role"] - Field name used to filter users by role.
 */
export type GetAthletesOptions = {
  collectionName?: string;
  roleField?: string;
};

/**
 * Lightweight query that returns basic athlete information.
 * Fetches users whose role field matches either "athlete" or "ATHLETE".
 *
 * This function is optimized for displaying athlete lists in UI components
 * and therefore omits fields that are not required for listing (e.g., lastSignedIn, role, etc.).
 *
 * @param {GetAthletesOptions} [opts={}] - Optional query configuration (collection name and role field).
 * @returns {Promise<AthleteListItem[]>} Promise resolving to a list of minimal athlete profiles.
 *
 * @example
 * const athletes = await getAthletesLite();
 */
export async function getAthletesLite(
  opts: GetAthletesOptions = {}
): Promise<AthleteListItem[]> {
  trackFunctionCall("getAthletesLite", {
    collection: opts.collectionName || "authUsers",
  });

  const { collectionName = "authUsers", roleField = "role" } = opts;

  const roles = ["athlete", "ATHLETE"];

  const colRef = collection(DB, collectionName);
  const q = query(
    colRef,
    where(roleField, "in", roles)
  ) as FirebaseFirestoreTypes.Query<FirebaseFirestoreTypes.DocumentData>;

  const snap = await getDocs(q);

  return snap.docs.map(
    (
      d: FirebaseFirestoreTypes.QueryDocumentSnapshot<FirebaseFirestoreTypes.DocumentData>
    ): AthleteListItem => {
      const data = d.data();

      return {
        id: d.id,
        email: (data.email as string) ?? "",
        teamId: (data.teamId as string | null) ?? null,
        name: (data.displayName as string) ?? (data.name as string) ?? "",
        displayName: data.displayName as string | undefined,
      };
    }
  );
}
/**
 * Adds a member (athlete) to a team document.
 * Uses Firestore's `arrayUnion` to safely append the userId to the `memberIds` array.
 *
 * Also updates the `updatedAt` timestamp to the current server time.
 *
 * @param {string} teamId - The ID of the team document.
 * @param {string} userId - The user ID to be added to the team's `memberIds` array.
 * @returns {Promise<void>} A promise that resolves once the member has been added.
 *
 * @example
 * await addMemberToTeam("team_123", "user_456");
 */
export async function addMemberToTeam(
  teamId: string,
  userId: string
): Promise<void> {
  trackFunctionCall("addMemberToTeam", { teamId, userId });

  const ref = doc(DB, "teams", teamId);

  const payload = {
    memberIds: firestore.FieldValue.arrayUnion(userId),
    updatedAt: Timestamp.now(),
  };

  await setDoc(ref, payload, { merge: true });
}

/**
 * Removes a member (athlete) from a team document.
 * Uses Firestore's `arrayRemove` to safely delete the userId from the `memberIds` array.
 *
 * Also updates the `updatedAt` timestamp to the current server time.
 *
 * @param {string} teamId - The ID of the team document.
 * @param {string} userId - The user ID to be removed from the team's `memberIds` array.
 * @returns {Promise<void>} A promise that resolves once the member has been removed.
 *
 * @example
 * await removeMemberFromTeam("team_123", "user_456");
 */
export async function removeMemberFromTeam(
  teamId: string,
  userId: string
): Promise<void> {
  trackFunctionCall("removeMemberFromTeam", { teamId, userId });

  const ref = doc(DB, "teams", teamId);

  const payload = {
    memberIds: firestore.FieldValue.arrayRemove(userId),
    updatedAt: Timestamp.now(),
  };

  await setDoc(ref, payload, { merge: true });
}

/**
 * Creates and writes a new document in the `teamSessions` Firestore collection.
 *
 * Automatically generates a unique document ID, assigns it to the `id` field,
 * and converts date fields (`startAt`, `endAt`) to Firestore `Timestamp`s.
 * Also initializes `createdAt` and `updatedAt` with the current server time.
 *
 * This function returns the newly created document ID once the write is complete.
 *
 * @param {Object} input - The session data to be stored.
 * @param {string} input.teamId - The ID of the associated team.
 * @param {string} input.teamName - The name of the team.
 * @param {string} [input.teamColor] - Optional team color code (e.g. `#9467bd`).
 * @param {string} input.title - The title or main label for the session.
 * @param {string} [input.cardTitle] - Optional display title; defaults to `input.title`.
 * @param {Date} input.startAt - JavaScript `Date` representing the session start time.
 * @param {Date} input.endAt - JavaScript `Date` representing the session end time.
 * @param {string} [input.location] - Optional location name or address.
 * @param {string} [input.coachNote] - Optional note or message from the coach.
 * @param {string} input.createdBy - The user ID of the creator (coach or admin).
 *
 * @returns {Promise<string>} A Promise that resolves with the Firestore document ID.
 *
 * @example
 * // Example: create a 1-hour training session
 * const sessionId = await createTeamSessionDoc({
 *   teamId: "team_123",
 *   teamName: "Team Omega",
 *   teamColor: "#9467bd",
 *   title: "Morning Training",
 *   startAt: new Date(),
 *   endAt: new Date(Date.now() + 60 * 60 * 1000),
 *   location: "Downtown Gym",
 *   coachNote: "Focus on endurance today",
 *   createdBy: "coach_456",
 * });
 *
 * console.log("Created session ID:", sessionId);
 */
export async function createTeamSessionDoc(input: {
  teamId: string;
  teamName: string;
  teamColor?: string;
  title: string;
  cardTitle?: string;
  startAt: Date;
  endAt: Date;
  location?: string;
  coachNote?: string;
  createdBy: string;
}): Promise<string> {
  trackFunctionCall("createTeamSessionDoc", {
    teamId: input.teamId,
    title: input.title,
  });

  const colRef = firestore().collection("teamSessions");
  const docRef = colRef.doc();
  const id = docRef.id;
  const payload: FirebaseTeamSessionDoc = {
    id,
    teamId: input.teamId,
    teamName: input.teamName,
    teamColor: input.teamColor,
    title: input.title,
    cardTitle: input.cardTitle ?? input.title,
    startAt: Timestamp.fromDate(input.startAt),
    endAt: Timestamp.fromDate(input.endAt),
    location: (input.location ?? "").trim(),
    coachNote: (input.coachNote ?? "").trim(),
    createdBy: input.createdBy,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  };
  await docRef.set(payload);
  return id;
}

/**
 * Updates an existing team session document in Firestore.
 *
 * Accepts a partial patch object containing only the fields that need to be updated.
 * Automatically updates the `updatedAt` field to the current server time.
 *
 * Converts any provided `Date` values (`startAt`, `endAt`) to Firestore `Timestamp`s.
 *
 * @param {string} id - The ID of the session document to update.
 * @param {Partial<Object>} patch - The fields to update.
 * @param {string} [patch.teamId] - Optional team ID.
 * @param {string} [patch.teamName] - Optional team name.
 * @param {string} [patch.teamColor] - Optional team color.
 * @param {string} [patch.title] - Optional session title.
 * @param {string} [patch.cardTitle] - Optional display title.
 * @param {Date} [patch.startAt] - Optional new start date/time.
 * @param {Date} [patch.endAt] - Optional new end date/time.
 * @param {string} [patch.location] - Optional new location.
 * @param {string} [patch.coachNote] - Optional updated coach note.
 * @param {string} [patch.createdBy] - Optional creator ID (usually unchanged).
 * @returns {Promise<void>} A promise that resolves once the update is complete.
 *
 * @example
 * await updateTeamSessionDoc("session_123", {
 *   title: "Evening Practice",
 *   endAt: new Date(Date.now() + 7200000)
 * });
 */
export async function updateTeamSessionDoc(
  id: string,
  patch: Partial<{
    teamId: string;
    teamName: string;
    teamColor?: string;
    title: string;
    cardTitle?: string;
    startAt: Date;
    endAt: Date;
    location?: string;
    coachNote?: string;
    createdBy: string;
  }>
) {
  trackFunctionCall("updateTeamSessionDoc", {
    sessionId: id,
    fields: Object.keys(patch),
  });

  const toSave: Partial<FirebaseTeamSessionDoc> & {
    id: string;
    updatedAt: Timestamp;
  } = { id, updatedAt: Timestamp.now() };
  if (patch.teamId !== undefined) toSave.teamId = patch.teamId;
  if (patch.teamName !== undefined) toSave.teamName = patch.teamName;
  if (patch.teamColor !== undefined) toSave.teamColor = patch.teamColor;
  if (patch.title !== undefined) toSave.title = patch.title;
  if (patch.cardTitle !== undefined) toSave.cardTitle = patch.cardTitle;
  if (patch.startAt !== undefined)
    toSave.startAt = Timestamp.fromDate(patch.startAt);
  if (patch.endAt !== undefined) toSave.endAt = Timestamp.fromDate(patch.endAt);
  if (patch.location !== undefined)
    toSave.location = (patch.location ?? "").trim();
  if (patch.coachNote !== undefined)
    toSave.coachNote = (patch.coachNote ?? "").trim();
  if (patch.createdBy !== undefined) toSave.createdBy = patch.createdBy;

  return updateDocument<FirebaseTeamSessionDoc>(toSave, "teamSessions");
}

/**
 * Deletes a team session document from Firestore.
 *
 * Permanently removes the specified document from the `teamSessions` collection.
 * Typically used when a session is cancelled or created in error.
 *
 * @param {string} id - The ID of the team session document to delete.
 * @returns {Promise<void>} A promise that resolves once the document has been deleted.
 *
 * @example
 * await deleteTeamSessionDoc("session_123");
 */
export async function deleteTeamSessionDoc(id: string) {
  trackFunctionCall("deleteTeamSessionDoc", { sessionId: id });
  return deleteDocument({ id }, "teamSessions");
}
