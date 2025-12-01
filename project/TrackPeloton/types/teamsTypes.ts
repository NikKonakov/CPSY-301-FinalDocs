import { FirebaseBaseDocument, Timestamp } from './dbTypes';

export interface TeamSession extends FirebaseBaseDocument {
  teamId: string;
  title: string;
  startAt: Date;
  endAt: Date;
  location?: string;
  coachNote?: string;
  userId: string; // coach uid
}
export interface TeamMember extends FirebaseBaseDocument {
  teamId: string;
  userId: string;
  roleInTeam: 'COACH' | 'ATHLETE';
}
export interface Team extends FirebaseBaseDocument {
  name: string;
  coachId: string;
  color: string;
  description?: string | undefined;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  memberIds: string[];
}
