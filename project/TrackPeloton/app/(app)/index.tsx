import styles from '@/_utils/css';
import { getRandomGreeting } from '@/_utils/randomGreeting';
import GreetingRow from '@/components/GreetingRow';
import { SessionCardProps } from '@/components/SessionCard';
import { SessionCardMapperByDate } from '@/components/SessionCardMapper';
import SessionFilters from '@/components/SessionFilters';
import { useSession } from '@/context/authContext';
import firestore, {
  collection,
  FirebaseFirestoreTypes,
  onSnapshot,
  query,
  where,
} from '@react-native-firebase/firestore';
import { GoogleSignin, User } from '@react-native-google-signin/google-signin';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { SafeAreaView, ScrollView, Text, View } from 'react-native';

// Define Firestore DB instance
const DB = firestore();

// --- Date filter helpers ---
const isToday = (d: Date) => {
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
};
const isNext7Days = (d: Date) => {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(start.getDate() + 7);
  end.setMilliseconds(end.getMilliseconds() - 1);
  return d >= start && d <= end;
};

function mapFS(
  doc: FirebaseFirestoreTypes.QueryDocumentSnapshot
): SessionCardProps & { meta?: { eventId?: string }; teamName?: string } {
  const d = doc.data();
  const startAt = d?.startAt as FirebaseFirestoreTypes.Timestamp | undefined;
  const endAt = d?.endAt as FirebaseFirestoreTypes.Timestamp | undefined;
  const start = startAt?.toDate() as Date | undefined;
  const end = endAt?.toDate() as Date | undefined;

  return {
    cardTitle: String(d?.title ?? ''),
    time: { startTime: start ?? new Date(), endTime: end ?? new Date() },
    location: d?.location
      ? { locationName: String(d.location), latitude: 0, longitude: 0 }
      : { locationName: '', latitude: 0, longitude: 0 },
    coachNote: String(d?.coachNote ?? ''),
    timeFormat: 24,
    permissionLevel: 3,
    isTracking: false,
    teamName: String(d?.teamName ?? ''),
    teamColor: String(d?.teamColor ?? d?.color ?? ''),
    meta: { eventId: String(d?.eventId ?? '') },
  };
}

export default function HomeScreen() {
  useSession();

  // Safe mock for initial render
  const [userData] = useState<User>(GoogleSignin.getCurrentUser() as User);
  const [greeting] = useState<string>(getRandomGreeting('admin'));

  // Firestore-driven cards
  const [cards, setCards] = useState<SessionCardProps[]>([]);
  const [filter, setFilter] = useState<'TODAY' | 'WEEK'>('WEEK');

  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60 * 1000);
    return () => clearInterval(t);
  }, []);

  // Check if session is within 30 min of current time
  const isInTrackingWindow = (start: Date, ref: Date) => {
    const diffMin = Math.abs(start.getTime() - ref.getTime()) / (60 * 1000);
    return diffMin <= 30;
  };

  useEffect(() => {
    const uid = userData?.user?.id;
    if (!uid) return;

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const q = query(
      collection(DB, 'teamSessions'),
      where('createdBy', '==', uid)
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const all = snap.docs.map(mapFS);

        const filtered = all
          .filter((c: SessionCardProps) => {
            const start =
              c?.time?.startTime &&
              new Date(
                c.time.startTime instanceof Date
                  ? c.time.startTime
                  : c.time.startTime
              );
            return start && start >= startOfToday;
          })
          .sort(
            (a: SessionCardProps, b: SessionCardProps) =>
              new Date(a.time.startTime).getTime() -
              new Date(b.time.startTime).getTime()
          );

        setCards(filtered);
      },
      (err) => {
        console.warn('[home sessions] listen error:', err);
        setCards([]);
      }
    );

    return () => unsub();
  }, [userData?.user?.id]);

  // UI filter (Today / This Week)
  const filteredCards = useMemo(() => {
    if (!cards?.length) return [];
    if (filter === 'TODAY') {
      return cards.filter(
        (c) => c?.time?.startTime && isToday(new Date(c.time.startTime))
      );
    }
    // "WEEK"
    return cards.filter(
      (c) => c?.time?.startTime && isNext7Days(new Date(c.time.startTime))
    );
  }, [cards, filter]);

  const startTracking = (card: SessionCardProps & { id?: string }) => {
    const start = card?.time?.startTime ? new Date(card.time.startTime) : null;
    if (!start) return;
    const eventId = card?.meta?.eventId;
    const sessionTitle = card?.cardTitle;
    router.push({
      pathname: '/(app)/(app-coach)/performance',
      params: eventId ? { sessionId: eventId } : {},
    });
  };

  const openInCalendar = (card: SessionCardProps) => {
    const eventId = card?.meta?.eventId;
    if (!eventId) return;
    router.push({
      pathname: '/calendar',
      params: { focusEventId: eventId },
    });
  };

  const cardsForUI = useMemo(() => {
    return filteredCards.map((c) => {
      const start = c?.time?.startTime ? new Date(c.time.startTime) : null;
      const suffix = start
        ? ` • ${start.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`
        : '';
      return {
        ...c,
        meta:
          'meta' in c ? (c as { meta?: { eventId?: string } }).meta : undefined,
        teamName:
          'teamName' in c ? (c as { teamName?: string }).teamName : undefined,
        teamColor:
          'teamColor' in c
            ? (c as { teamColor?: string }).teamColor
            : undefined,
        cardTitle: `${c.cardTitle}${suffix}`,
        isTracking: start ? isInTrackingWindow(start, now) : false, // activate tracking if within 30 min
      };
    });
  }, [filteredCards, now]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.topContainer}>
          <GreetingRow
            name={userData.user.name}
            photo={userData.user.photo}
            greeting={greeting}
            isDark={false}
          />
          <SessionFilters
            value={filter}
            onChange={setFilter}
            count={filteredCards.length}
          />

          {cardsForUI.length ? (
            <SessionCardMapperByDate
              childrenProps={{
                title: 'Upcoming Sessions',
                sessionCards: cardsForUI,
                onStartTracking: startTracking,
                onOpenCalendar: openInCalendar,
              }}
            />
          ) : (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>No sessions found</Text>
              <Text style={styles.emptyDesc}>
                Create a session from the Calendar.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
