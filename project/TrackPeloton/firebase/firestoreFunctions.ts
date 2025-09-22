import firestore, {
  FirebaseFirestoreTypes,
} from "@react-native-firebase/firestore";
import { FirebaseReturnedDocument } from "./firebaseFileTypes";

export type FirestoreEventData = {
  coachNote: string;
  eventTitle: string;
  /**
   * Location is an array that contains:
   * 0: Location Name / Title
   * 1: Location Latitude
   * 2: Location Longitude
   */
  location: [string, string, string];
  /**
   * Time is array that contains:
   * 0: Start Date
   * 1: End Date
   */
  time: [Date, Date];
};

// Initialize Cloud Firestore - RN Firebase handles this automatically
export const DB = firestore();

// const parseToDB = (pSessionCard: SessionCardProps): FirestoreEventData => {
//   return {
//     coachNote: pSessionCard.coachNote,
//     eventTitle: pSessionCard.cardTitle,
//     location: [
//       String(pSessionCard.location.locationName),
//       String(pSessionCard.location.latitude),
//       String(pSessionCard.location.longitude),
//     ],
//     time: [pSessionCard.time.startTime, pSessionCard.time.endTime],
//   };
// };

// const parseToApp = (pDBData: FirestoreEventData): SessionCardProps => {
//   return {
//     coachNote: pDBData.coachNote,
//     cardTitle: pDBData.eventTitle,
//     location: {
//       locationName: pDBData.location[0],
//       latitude: Number(pDBData.location[1]),
//       longitude: Number(pDBData.location[2]),
//     },
//     time: {
//       startTime: pDBData.time[0],
//       endTime: pDBData.time[1],
//     },
//     permissionLevel: 3,
//   };
// };

//FETCHING GENERIC FUNCTIONS

const getDocument = async <T>(
  docId: string,
  pCollection: string,
  isTest: boolean = false
): Promise<(T & FirebaseReturnedDocument) | null> => {
  const docRef = DB.collection(pCollection).doc(docId);
  const docSnap = await docRef.get();

  if (docSnap.exists()) {
    if (isTest) {
      console.log(
        `Fetched from collection ${pCollection} with ID: ${docId}`,
        docSnap.data()
      );
    }
    //Casting docSnap to T
    return { ...(docSnap.data() as T), id: docSnap.id };
  } else {
    if (isTest) {
      let msg = `FAILED to Fetch from collection ${pCollection} with ID: ${docId}`;
      console.error(msg);
      alert(msg);
    }
    return null;
  }
};

/**
 * By Claude AI
 * Type definition for query constraint tuples used with buildQuery function.
 *
 * @example
 * ```typescript
 * // WHERE constraint examples
 * const whereConstraints: QueryConstraintTuple[] = [
 *   ['where', 'status', '==', 'active'],
 *   ['where', 'age', '>=', 18],
 *   ['where', 'tags', 'array-contains', 'featured'],
 *   ['where', 'category', 'in', ['tech', 'science', 'health']]
 * ];
 *
 * // ORDER BY constraint examples
 * const orderConstraints: QueryConstraintTuple[] = [
 *   ['orderBy', 'createdAt'],           // defaults to 'asc'
 *   ['orderBy', 'createdAt', 'asc'],    // explicit ascending
 *   ['orderBy', 'updatedAt', 'desc']    // descending
 * ];
 *
 * // LIMIT constraint examples
 * const limitConstraints: QueryConstraintTuple[] = [
 *   ['limit', 10],
 *   ['limit', 100]
 * ];
 *
 * // Combined usage
 * const combinedConstraints: QueryConstraintTuple[] = [
 *   ['where', 'status', '==', 'published'],
 *   ['where', 'authorId', '==', 'user123'],
 *   ['orderBy', 'publishedAt', 'desc'],
 *   ['limit', 20]
 * ];
 * ```
 */
export type QueryConstraintTuple =
  | ["where", string, FirebaseFirestoreTypes.WhereFilterOp, any]
  | ["orderBy", string, ("asc" | "desc")?]
  | ["limit", number];

/**
 * By Claude AI
 * Builds a Firestore query by applying constraints to a collection reference.
 *
 * @param collectionRef - The Firestore collection reference to query
 * @param queryConstraints - Array of query constraint tuples
 *
 * @returns FirebaseFirestoreTypes.Query - A Firestore query with applied constraints
 *
 * @example
 * ```typescript
 * // Basic usage
 * const usersRef = firestore().collection('users');
 * const query = buildQuery(usersRef, [
 *   ['where', 'status', '==', 'active'],
 *   ['orderBy', 'createdAt', 'desc'],
 *   ['limit', 10]
 * ]);
 *
 * // Complex queries
 * const complexQuery = buildQuery(usersRef, [
 *   ['where', 'age', '>=', 18],
 *   ['where', 'city', 'in', ['New York', 'Los Angeles']],
 *   ['orderBy', 'lastName', 'asc'],
 *   ['orderBy', 'firstName', 'asc'],
 *   ['limit', 25]
 * ]);
 * ```
 *
 * @description
 * **Supported Constraint Types:**
 *
 * 1. **WHERE Constraints:**
 *    - Format: `['where', fieldPath, operator, value]`
 *    - Operators: `'=='`, `'!='`, `'<'`, `'<='`, `'>'`, `'>='`, `'in'`, `'not-in'`, `'array-contains'`, `'array-contains-any'`
 *    - Examples:
 *      ```typescript
 *      ['where', 'status', '==', 'active']
 *      ['where', 'age', '>=', 21]
 *      ['where', 'tags', 'array-contains', 'featured']
 *      ['where', 'category', 'in', ['tech', 'science']]
 *      ```
 *
 * 2. **ORDER BY Constraints:**
 *    - Format: `['orderBy', fieldPath]` or `['orderBy', fieldPath, direction]`
 *    - Direction: `'asc'` (default) or `'desc'`
 *    - Examples:
 *      ```typescript
 *      ['orderBy', 'createdAt']          // ascending by default
 *      ['orderBy', 'createdAt', 'desc']  // descending
 *      ['orderBy', 'name', 'asc']        // explicit ascending
 *      ```
 *
 * 3. **LIMIT Constraints:**
 *    - Format: `['limit', number]`
 *    - Must be a positive integer
 *    - Examples:
 *      ```typescript
 *      ['limit', 10]
 *      ['limit', 100]
 *      ```
 *
 * **Important Firestore Query Rules:**
 * - When using `orderBy` with inequality (`<`, `<=`, `>`, `>=`), the first `orderBy` must be on the same field as the inequality
 * - You can have multiple `where` clauses, but with limitations on different fields
 * - `in` and `array-contains-any` can have at most 10 comparison values
 * - Compound queries may require composite indexes
 *
 * **Error Handling:**
 * - Invalid constraints are logged as warnings and skipped
 * - The function continues processing remaining constraints if one fails
 * - Returns the collection reference if no valid constraints are provided
 *
 * **Performance Tips:**
 * - Use indexes for fields you frequently query or order by
 * - Limit results to reduce bandwidth and improve performance
 * - Consider pagination for large datasets using `startAfter()` (implement separately)
 */
const buildQuery = (
  collectionRef: FirebaseFirestoreTypes.CollectionReference,
  queryConstraints: QueryConstraintTuple[] = []
): FirebaseFirestoreTypes.Query => {
  let query: FirebaseFirestoreTypes.Query = collectionRef;

  queryConstraints.forEach((constraint, index) => {
    try {
      if (!Array.isArray(constraint) || constraint.length < 2) {
        console.warn(
          `Query constraint at index ${index} is not a valid array:`,
          constraint
        );
        return;
      }

      const [type, ...args] = constraint;

      switch (type) {
        case "where":
          if (args.length !== 3) {
            throw new Error(
              `'where' constraint requires exactly 3 arguments [field, operator, value], got ${args.length}`
            );
          }
          const [field, operator, value] = args;

          // Validate field name
          if (typeof field !== "string" || field.trim() === "") {
            throw new Error(
              `'where' constraint field must be a non-empty string, got: ${typeof field}`
            );
          }

          query = query.where(field, operator, value);
          break;

        case "orderBy":
          if (args.length < 1 || args.length > 2) {
            throw new Error(
              `'orderBy' constraint requires 1-2 arguments [field] or [field, direction], got ${args.length}`
            );
          }
          const [orderField, direction = "asc"] = args;

          // Validate field name
          if (typeof orderField !== "string" || orderField.trim() === "") {
            throw new Error(
              `'orderBy' constraint field must be a non-empty string, got: ${typeof orderField}`
            );
          }

          // Validate direction
          if (direction !== "asc" && direction !== "desc") {
            throw new Error(
              `'orderBy' direction must be 'asc' or 'desc', got: ${direction}`
            );
          }

          query = query.orderBy(orderField, direction);
          break;

        case "limit":
          if (args.length !== 1) {
            throw new Error(
              `'limit' constraint requires exactly 1 argument [number], got ${args.length}`
            );
          }
          const [limitCount] = args;

          if (
            typeof limitCount !== "number" ||
            !Number.isInteger(limitCount) ||
            limitCount <= 0
          ) {
            throw new Error(
              `'limit' value must be a positive integer, got: ${limitCount} (${typeof limitCount})`
            );
          }

          query = query.limit(limitCount);
          break;

        default:
          console.warn(
            `Unknown query constraint type '${type}' at index ${index}. Supported types: 'where', 'orderBy', 'limit'`
          );
      }
    } catch (error) {
      console.error(
        `Error applying query constraint at index ${index}:`,
        error
      );
      console.error(`Constraint data:`, constraint);
      // Continue with other constraints instead of failing completely
    }
  });

  return query;
};

/**
 *
 * Example for queryConstraints (migrated format):
 * 	['where', 'status', '==', 'active']
 * 	['where', 'age', '>=', 18]
 * 	['where', 'category', 'in', ['soccer', 'basketball']]
 * 	['orderBy', 'startTime', 'asc'] // ascending
 * 	['orderBy', 'startTime', 'desc'] // descending
 * 	['limit', 5]
 *
 * @param pCollection
 * @param queryConstraints
 * @param isTest
 * @returns
 */
const getDocuments = async <T extends FirebaseReturnedDocument>(
  pCollection: string,
  queryConstraints: any[] = [],
  isTest: boolean = false
): Promise<(T & FirebaseReturnedDocument)[]> => {
  const collectionReference = DB.collection(pCollection);

  // Build query with constraints if any exist
  const query =
    queryConstraints.length > 0
      ? buildQuery(collectionReference, queryConstraints)
      : collectionReference;

  const snapshot = await query.get();
  const returnedCollection: (T & FirebaseReturnedDocument)[] = [];

  snapshot.forEach((doc) => {
    returnedCollection.push({
      ...(doc.data() as T),
      id: doc.id,
    });
  });

  if (isTest) {
    console.log(`Collection Snapshot`, snapshot);
    console.log(`Returned everything from ${pCollection} `, returnedCollection);
  }
  return returnedCollection;
};

//Real Time updates for a collection
/**
 * It is a function that allows to listen any firestore collections, when they update.
 * To start listening, initialize arrow function in your code with callback.
 * To stop listening just call initialized function.
 * @param callback Any function that would be executed after the data has been returned
 * @param pCollection Firebase collection
 */
const listenToCollection = <T extends FirebaseReturnedDocument[]>(
  callback: Function,
  pCollection: string
) => {
  const unsubscribe = DB.collection(pCollection).onSnapshot((snapshot) => {
    const returnedCollection: FirebaseReturnedDocument[] = [];
    snapshot.forEach((returnedDoc) => {
      returnedCollection.push({ ...returnedDoc.data(), id: returnedDoc.id });
    });
    callback(returnedCollection);
  });
  //Closes listening channel
  return unsubscribe;
};

//ADDER GENERICS

//Have to tell TS that T has to be object.
const addDocument = async <T extends object>(
  object: T,
  pCollection: string,
  isTest: boolean = false
): Promise<string> => {
  const docRef = await DB.collection(pCollection).add(object);

  if (isTest) {
    console.log(
      `FB_ADD_DOC:A new document has been added to collection ${pCollection} with ID:${docRef.id}`
    );
  }
  return docRef.id;
};

//SETTER GENERICS

const setDocument = async <T>(
  object: T & FirebaseReturnedDocument,
  pCollection: string,
  isTest: boolean = false
) => {
  let originalFetch;
  let newFetch;
  if (isTest) {
    console.log(
      `FB_SET_DOC:Set Document function has been fired with ID: ${object.id}`
    );
    console.log(`FB_SET_DOC:Fetching Old Document`);
    originalFetch = await getDocument(object.id, pCollection, isTest);
  }
  const docRef = DB.collection(pCollection).doc(object.id);
  await docRef.set(object);
  if (isTest) {
    console.log(`FB_SET_DOC:Fetching New Document`);
    newFetch = await getDocument(object.id, pCollection, isTest);
    if (originalFetch !== newFetch) {
      console.log(`FB_SET_DOC:Document value has been changed`);
    } else {
      console.log(`FB_SET_DOC:Document has not been changed`);
    }
    console.log(`FB_SET_DOC:Old Doc`, originalFetch);
    console.log(`FB_SET_DOC:New Doc`, newFetch);
  }
};

const updateDocument = async <T extends FirebaseReturnedDocument>(
  object: Partial<T> & FirebaseReturnedDocument, // Using Partial<T> instead of UpdateData<T>
  pCollection: string,
  isTest: boolean = false
) => {
  let originalFetch;
  let newFetch;
  if (isTest) {
    console.log(
      `FB_UPD_DOC:Update Document function has been fired with ID: ${object.id}`
    );
    console.log(`FB_UPD_DOC:Fetching Old Document`);
    originalFetch = await getDocument(object.id, pCollection, isTest);
  }
  const docRef = DB.collection(pCollection).doc(object.id);

  // Extract id from object for update (RN Firebase doesn't need the id in update data)
  const { id, ...updateData } = object;
  await docRef.update(updateData);

  if (isTest) {
    console.log(`FB_UPD_DOC:Fetching New Document`);
    newFetch = await getDocument(object.id, pCollection, isTest);
    if (originalFetch !== newFetch) {
      console.log(`FB_UPD_DOC:Document value has been changed`);
    } else {
      console.log(`FB_UPD_DOC:Document has not been changed`);
    }
    console.log(`FB_UPD_DOC:Old Doc`, originalFetch);
    console.log(`FB_UPD_DOC:New Doc`, newFetch);
  }
};

//DELETE GENERIC

const deleteDocument = async <T>(
  object: T & FirebaseReturnedDocument,
  pCollection: string,
  isTest: boolean = false
) => {
  let originalFetch;
  let newFetch;
  if (isTest) {
    console.log(
      `FB_DEL_DOC:Delete Document function has been fired with ID: ${object.id}`
    );
    console.log(`FB_DEL_DOC:Fetching Old Document`);
    originalFetch = await getDocument(object.id, pCollection, isTest);
  }
  const docRef = DB.collection(pCollection).doc(object.id);
  await docRef.delete();
  if (isTest) {
    console.log(
      `FB_DEL_DOC:Document deleted, attempting to fetch (should return null)`
    );
    newFetch = await getDocument(object.id, pCollection, isTest);
    if (originalFetch !== newFetch) {
      console.log(`FB_DEL_DOC:Document has been successfully deleted`);
    } else {
      console.log(`FB_DEL_DOC:Document deletion may have failed`);
    }
    console.log(`FB_DEL_DOC:Old Doc`, originalFetch);
    console.log(`FB_DEL_DOC:New Doc (should be null)`, newFetch);
  }
};

// Export all functions
export {
  addDocument,
  buildQuery,
  deleteDocument,
  getDocument,
  getDocuments,
  listenToCollection,
  setDocument,
  updateDocument,
};
