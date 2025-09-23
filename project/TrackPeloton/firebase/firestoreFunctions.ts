import { SessionCardLocation, SessionCardTime } from "@/components/SessionCard";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  FirebaseFirestoreTypes,
  getDoc,
  getDocs,
  getFirestore,
  onSnapshot,
  query,
  setDoc,
  UpdateData,
  updateDoc,
} from "@react-native-firebase/firestore";
import { FirebaseReturnedDocument } from "./firebaseFileTypes";

interface IConvertDataToDBFormat {
  (
    title: string,
    location: SessionCardLocation,
    time: SessionCardTime,
    coachNote: string
  ): FirestoreEventData;
}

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

// Initialize Cloud Firestore and get a reference to the service
export const DB = getFirestore();
export const DB_COLLECTION_AUTHUSERS = DB.collection("authUsers");
export const DB_COLLECTION_TEAMS = DB.collection("teams");
export const DB_COLLECTION_TEAMSESSIONS = DB.collection("teamSessions");
export const DB_COLLECTION_CONVERSATIONS = DB.collection("conversations");
export const DB_COLLECTION_EVENTS = DB.collection("events");
export const DB_COLLECTION_COACHES = DB.collection("coaches");
export const DB_COLLECTION_USERS = DB.collection("users");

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

export const getDocument = async <T>(
  docId: string,
  pCollection: string,
  isTest: boolean = false
): Promise<(T & FirebaseReturnedDocument) | null> => {
  const docRef = doc(DB, pCollection, docId);
  const docSnap = await getDoc(docRef);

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
 *
 * Example for queryConstraints
 * 	where("status", "==", "active")
 * 	where("age", ">=", 18)
 * 	where("category", "in", ["soccer", "basketball"])
 * 	orderBy("startTime", "asc") // ascending
 * 	orderBy("startTime", "desc") // descending
 * 	limit(5)
 *
 * @param pCollection
 * @param queryConstraints //TODO: FIX IT!
 * @param isTest
 * @returns
 */
export const getDocuments = async <T extends FirebaseReturnedDocument>(
  pCollection: string,
  queryConstraints: FirebaseFirestoreTypes.Query = query(
    collection(DB, pCollection)
  ),
  isTest: boolean = false
): Promise<(T & FirebaseReturnedDocument)[]> => {
  const collectionReference = collection(DB, pCollection);
  // Check if queryConstraints value has anything in it. By default its empty
  const snapshot = await getDocs(queryConstraints);
  const returnedCollection: (T & FirebaseReturnedDocument)[] = [];

  //VS Code's type infer
  snapshot.forEach((doc: { data: () => T; id: any }) => {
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
export const listenToCollection = <T extends FirebaseReturnedDocument[]>(
  callback: Function,
  pCollection: string
) => {
  const unsubscribe = onSnapshot(collection(DB, pCollection), (snapshot) => {
    const returnedCollection: FirebaseReturnedDocument[] = [];
    //VS Code's type infer
    snapshot.forEach(
      (returnedDoc: { data: () => FirebaseReturnedDocument; id: any }) => {
        returnedCollection.push({ ...returnedDoc.data(), id: returnedDoc.id });
      }
    );
    callback(returnedCollection);
  });
  //Closes listening channel
  return unsubscribe;
};

//ADDER GENERICS

//Have to tell TS that T has to be object.
export const addDocument = async <T extends object>(
  object: T,
  pCollection: string,
  isTest: boolean = false
): Promise<string> => {
  const docRef = await addDoc(collection(DB, pCollection), object);

  if (isTest) {
    console.log(
      `FB_ADD_DOC:A new document has been to collection ${pCollection} with ID:${docRef.id}`
    );
  }
  return docRef.id;
};

//SETTER GENERICS

export const setDocument = async <T>(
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
};

export const updateDocument = async <T extends FirebaseReturnedDocument>(
  object: UpdateData<T> & FirebaseReturnedDocument, //Allows to pass Partial type to firebase! Thanks claude!
  pCollection: string,
  isTest: boolean = false
) => {
  let originalFetch;
  let newFetch;
  if (isTest) {
    console.log(
      `FB_UPD_DOC:Set Document function has been fired with ID: ${object.id}`
    );
    console.log(`FB_UPD_DOC:Fetching Old Document`);
    originalFetch = await getDocument(object.id, pCollection, isTest);
  }
  const docRef = doc(DB, pCollection, object.id);
  //@ts-ignore
  delete object.id;
  await updateDoc(docRef, object);
  if (isTest) {
    console.log(`FB_UPD_DOC:Fetching New Document`);
    newFetch = await getDocument(object.id, pCollection, isTest);
    if (originalFetch !== newFetch) {
      console.log(`FB_UPD_DOC:Document value has been changed`);
    } else {
      console.log(`FB_UPD_DOC:Document has not been changed`);
    }
    console.log(`FB_UPD_DOC:New Doc`, originalFetch);
    console.log(`FB_UPD_DOC:Old Doc`, newFetch);
  }
};

//DELETE GENERIC

export const deleteDocument = async <T>(
  object: T & FirebaseReturnedDocument,
  pCollection: string,
  isTest: boolean = false
) => {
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
};

export const deleteDocumentWithColRef = async <T>(
  object: T & FirebaseReturnedDocument,
  pCollection: FirebaseFirestoreTypes.CollectionReference<FirebaseFirestoreTypes.DocumentData>,
  isTest: boolean = false
) => {
  let originalFetch;
  let newFetch;
  if (isTest) {
    console.log(
      `FB_DEL_DOC:Set Document function has been fired with ID: ${object.id}`
    );
    console.log(`FB_DEL_DOC:Fetching Old Document`);
    originalFetch = await pCollection.doc(object.id).get();
  }
  if (isTest) {
    console.log(`FB_DEL_DOC:Fetching New Document`);
    newFetch = await pCollection.doc(object.id).get();
    if (originalFetch !== newFetch) {
      console.log(`FB_DEL_DOC:Document value has been changed`);
    } else {
      console.log(`FB_DEL_DOC:Document has not been changed`);
    }
    console.log(`FB_DEL_DOC:New Doc`, originalFetch);
    console.log(`FB_DEL_DOC:Old Doc`, newFetch);
  }
};

function toDate(x: any): Date {
  return x instanceof Date ? x : new Date(x);
}

function normalizeTimeArg(time: any): [Date, Date] {
  if (Array.isArray(time)) {
    const [s, e] = time;
    return [toDate(s), toDate(e)];
  }

  const s = time?.start ?? time?.startAt ?? time?.startDate;
  const e = time?.end ?? time?.endAt ?? time?.endDate;
  return [toDate(s), toDate(e)];
}

function normalizeLocationArg(loc: any): [string, string, string] {
  if (Array.isArray(loc)) {
    return [String(loc[0] ?? ""), String(loc[1] ?? ""), String(loc[2] ?? "")];
  }
  const name = loc?.locationName ?? loc?.name ?? "";
  const lat = loc?.latitude ?? loc?.lat ?? "";
  const lng = loc?.longitude ?? loc?.lng ?? "";
  return [String(name), String(lat), String(lng)];
}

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

export async function createTeamSession(input: {
  teamId: string;
  title: string;
  startAt: Date;
  endAt: Date;
  location?: string;
  coachNote?: string;
  userId: string; // coach uid
}) {
  addDocument(input, "teams");
}
