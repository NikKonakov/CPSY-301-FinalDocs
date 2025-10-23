import { Timestamp } from "@react-native-firebase/firestore";
import { FirebaseBaseDocument } from "./dbTypes";

export type AuthPayload = {
  //keeps only necessary data
  idToken?: string | null;
  accessToken?: string | null;
  expiresAt?: number | null; // epoch ms
  user?: {
    id?: string | null;
    email?: string | null;
    name?: string | null;
    photo?: string | null;
  };
};

export interface FirebaseAuthUser extends FirebaseBaseDocument {
  user: any;
  email: string;
  name: string;
  role: "coach" | "athlete" | "admin";
  lastSignedIn: Timestamp;
};

export interface FirebaseAthleteUser extends FirebaseAuthUser {
  id: string;
  email: string;
  teamId: string | null;
  name: string;
  displayName?: string;
};

export type AthleteListItem = {
  id: string;
  email: string;
  teamId: string | null;
  name: string;
  displayName?: string;
};