import { Timestamp } from "@react-native-firebase/firestore";
import { FirebaseBaseDocument } from "./db";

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
  email: string;
  name: string;
  role: "coach" | "athlete" | "admin";
  lastSignedIn: Timestamp;
}

export interface FirebaseAthleteUser extends FirebaseAuthUser {
  teamId: string | null;
  email?: string;
  name?: string;
  displayName?: string;
}
