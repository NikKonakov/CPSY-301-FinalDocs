import { SessionCardLocation, SessionCardTime } from "@/components/SessionCard";
import { initializeApp } from "firebase/app";
import { collection, getFirestore } from "firebase/firestore";
import { firebaseConfig } from "./firebaseConfig";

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

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Cloud Firestore and get a reference to the service
const db = getFirestore(app);

const eventCollectionRef = collection(db, "events");

const convertToDBFormat: IConvertDataToDBFormat = (
  title: string,
  location: SessionCardLocation,
  time: SessionCardTime,
  coachNote: string
) => {
  return {eventTitle: title,
    location: [location.locationName, location]
  };
};
