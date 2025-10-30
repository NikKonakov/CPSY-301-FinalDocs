export type TeamSession = {
  id: string;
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
  createdAt: Date;
  updatedAt: Date;
};

export type TeamSessionCreate = Omit<TeamSession, "id" | "createdAt" | "updatedAt" | "startAt" | "endAt"> & {
  startAt: Date;
  endAt: Date;
};

export type TeamSessionPatch = Partial<{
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
}>;