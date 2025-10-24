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

/**
 * Represents a Firestore-stored authenticated user.
 * Extends FirebaseBaseDocument to include id, createdAt, updatedAt.
 */
export interface FirebaseAuthUser extends FirebaseBaseDocument {
  /** Firebase Auth user payload (typed, not `any`). */
  user?: AuthPayload["user"]; // replaced `any` with proper reference type
  email: string;
  name: string;
  role: "coach" | "athlete" | "admin";
  lastSignedIn: Timestamp;
};

/**
 * Represents an athlete user in the Firebase system.
 * Extends the base authenticated user type (FirebaseAuthUser) with athlete-specific fields.
 *
 * Notes:
 * - `teamId` can be a single string, an array of strings (if an athlete belongs to multiple teams), or null.
 * - Do NOT redeclare common fields such as `id`, `email`, or `name` here, since they already exist
 *   in FirebaseAuthUser and redeclaring them causes TypeScript conflicts.
 */
export interface FirebaseAthleteUser extends FirebaseAuthUser {
  teamId: string | string[] | null;
  displayName?: string;
};