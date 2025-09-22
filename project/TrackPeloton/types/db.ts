import type { Timestamp } from "firebase/firestore";

export type RoleGlobal = "COACH" | "ATHLETE";

export type Team = {
  id: string;
  name: string;
};

export type TeamMember = {
  teamId: string;
  userId: string;
  roleInTeam: "COACH" | "ATHLETE";
};

export type SessionDoc = {
  teamId: string;
  title: string;
  startAt: Timestamp;
  endAt: Timestamp;
  location?: string;
  coachNote?: string;
  createdBy: string;
  createdAt: Timestamp | null;
};

export type SessionItem = {
  id: string;
  teamId: string;
  title: string;
  startAt: Date;
  endAt: Date;
  location?: string;
  coachNote?: string;
};
