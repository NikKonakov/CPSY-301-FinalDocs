import { SessionCardLocation, SessionCardTime } from "@/components/SessionCard";
import { collection, addDoc, serverTimestamp, Timestamp } from "firebase/firestore";
import { firebaseConfig } from "./firebaseConfig";
import { db } from "./firebaseConfig";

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


const eventCollectionRef = collection(db, "events");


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
  const lat  = loc?.latitude ?? loc?.lat ?? "";
  const lng  = loc?.longitude ?? loc?.lng ?? "";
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
  await addDoc(collection(db, "sessions"), {
    teamId: input.teamId,
    title: input.title,
    startAt: Timestamp.fromDate(input.startAt),
    endAt: Timestamp.fromDate(input.endAt),
    location: input.location ?? null,
    coachNote: input.coachNote ?? null,
    createdBy: input.userId,
    createdAt: serverTimestamp(),
  });
}