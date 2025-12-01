import type { SessionCardProps } from '@/components/SessionCard';
import {
  FirebaseFirestoreTypes,
  query,
} from '@react-native-firebase/firestore';

export function fsQuery(
  collectionRef: FirebaseFirestoreTypes.CollectionReference,
  ...queryConstraints: FirebaseFirestoreTypes.QueryConstraints[]
) {
  return query(collectionRef, ...queryConstraints);
}

export function mapDataToSessionCard(
  value: Record<string, unknown>
): SessionCardProps & { id?: string } {
  const id = value?.id ?? value?.doc?.id ?? value?.ref?.id ?? undefined;

  const start =
    value?.startAt?.toDate?.() ??
    (value?.startAt instanceof Date ? value.startAt : undefined);

  const end =
    value?.endAt?.toDate?.() ??
    (value?.endAt instanceof Date ? value.endAt : undefined);

  const eventId = value?.meta?.eventId ?? value?.eventId ?? id;

  return {
    id,

    cardTitle: value?.title ?? '',
    time: {
      startTime: start ?? new Date(),
      endTime: end ?? new Date(),
    },
    location: value?.location
      ? { locationName: String(value.location), latitude: 0, longitude: 0 }
      : { locationName: '', latitude: 0, longitude: 0 },
    coachNote: value?.coachNote ?? '',
    timeFormat: 24,
    permissionLevel: 3,
    isTracking: false,
    teamName: value?.teamName,
    teamColor: value?.teamColor ?? value?.color,
    meta: { eventId },
  };
}
