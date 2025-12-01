import type { SessionCardProps } from '@/components/SessionCard';
import type { FirebaseFirestoreTypes } from '@react-native-firebase/firestore';

export function mapFSToSessionCard(
  doc: FirebaseFirestoreTypes.QueryDocumentSnapshot
): SessionCardProps & { meta?: { eventId?: string }; teamName?: string } {
  const d: Record<string, unknown> = doc.data();
  const start = d?.startAt?.toDate?.() as Date | undefined;
  const end = d?.endAt?.toDate?.() as Date | undefined;

  return {
    id: doc.id,
    title: d?.title ?? 'Untitled Session',
    description: d?.description ?? '',
    teamName: d?.teamName ?? '',
    time: {
      startTime: start ? start.toISOString() : '',
      endTime: end ? end.toISOString() : '',
    },
    meta: {
      eventId: d?.eventId,
    },
    ...d,
  };
}
