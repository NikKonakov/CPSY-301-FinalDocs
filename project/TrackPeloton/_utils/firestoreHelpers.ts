import type { SessionCardProps } from "@/components/SessionCard";
import {
  FirebaseFirestoreTypes,
  query,
} from "@react-native-firebase/firestore";

export function fsQuery(
  collectionRef: FirebaseFirestoreTypes.CollectionReference,
  ...queryConstraints: any[]
) {
  return query(collectionRef, ...queryConstraints);
}

export function mapDataToSessionCard(value: any): SessionCardProps {
  return {
    cardTitle: value?.title ?? "",
    time: {
      startTime: value?.startAt?.toDate ? value.startAt.toDate() : new Date(),
      endTime: value?.endAt?.toDate ? value.endAt.toDate() : new Date(),
    },
    location: value?.location
      ? { locationName: String(value.location), latitude: 0, longitude: 0 }
      : { locationName: "", latitude: 0, longitude: 0 },
    coachNote: value?.coachNote ?? "",
    timeFormat: 24,
    permissionLevel: 3,
    isTracking: false,
    teamName: value?.teamName,
    teamColor: value?.teamColor ?? value?.color,
    meta: { eventId: value?.eventId },
  };
}
