import { FirebaseBaseDocument } from "./dbTypes";

export interface CoachFeedback extends FirebaseBaseDocument {
  athleteId: string;
  sessionId: string;
  teamId: string;
  coachId: string;
  feedbackText: string;
  rating?: number; // Optional 1-5 rating
  createdAt: any; // Firestore Timestamp
  updatedAt: any; // Firestore Timestamp
}

export interface FeedbackFormData {
  feedbackText: string;
  rating?: number;
}