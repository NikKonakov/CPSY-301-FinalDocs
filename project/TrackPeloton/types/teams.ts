import { FirebaseBaseDocument } from "./db";

export interface TeamSession extends FirebaseBaseDocument {
  teamId: string;
  title: string;
  startAt: Date;
  endAt: Date;
  location?: string;
  coachNote?: string;
  userId: string; // coach uid
}
export type TeamMember = {
  teamId: string;
  userId: string;
  roleInTeam: "COACH" | "ATHLETE";
};
