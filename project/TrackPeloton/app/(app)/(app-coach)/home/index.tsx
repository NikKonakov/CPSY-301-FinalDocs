import styles from "@/_utils/css";
import { fsQuery, mapDataToSessionCard } from "@/_utils/firestoreHelpers";
import { getRandomGreeting } from "@/_utils/randomGreeting";
import GreetingRow from "@/components/GreetingRow";
import { SessionCardProps } from "@/components/SessionCard";
import { SessionCardMapperByDate } from "@/components/SessionCardMapper";
import SessionFilters from "@/components/SessionFilters";
import { IS_TEST_LOGGING_ENABLED } from "@/constants/constants";
import { useSession } from "@/context/authContext";

import { DB, listenToCollection } from "@/firebase/firestoreFunctions";
import { FirebaseAuthUser } from "@/types/authTypes";
import {
  collection,
  FirebaseFirestoreTypes,
  where,
} from "@react-native-firebase/firestore";
import { GoogleSignin, User } from "@react-native-google-signin/google-signin";
import { router } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { SafeAreaView, ScrollView, Text, View } from "react-native";

// --- Date filter helpers ---
const startOfDay = (d: Date) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};
const endOfDay = (d: Date) => {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
};

const isToday = (d: Date) => {
  const todayStart = startOfDay(new Date());
  const todayEnd = endOfDay(new Date());
  return d >= todayStart && d <= todayEnd;
};

const isNext7Days = (d: Date) => {
  const today = startOfDay(new Date());
  const future = new Date(today);
  future.setDate(today.getDate() + 7);
  return d >= today && d < future;
};


export function mapFS(
  doc: FirebaseFirestoreTypes.QueryDocumentSnapshot
): SessionCardProps & { meta?: { eventId?: string }; teamName?: string } {
  const d: any = doc.data();
  const start = d?.startAt?.toDate?.() as Date | undefined;
  const end = d?.endAt?.toDate?.() as Date | undefined;

  return {
    cardTitle: d?.title,
    time: {
      startTime: start ?? new Date(),
      endTime: end ?? new Date(),
    },
    location: d?.location
      ? { locationName: String(d.location), latitude: 0, longitude: 0 }
      : { locationName: "", latitude: 0, longitude: 0 },
    coachNote: d?.coachNote ?? "",
    timeFormat: 24,
    permissionLevel: 3,
    isTracking: false,
    teamName: d?.teamName,
    teamColor: d?.teamColor ?? d?.color,
    meta: { eventId: d?.eventId },
  };
}

export default function HomeScreen() {
  // Safe mock for initial render
  const [googleUserData] = useState<User>(
    GoogleSignin.getCurrentUser() as User
  );

  const { userData } = useSession() as {
    userData: FirebaseAuthUser[] | FirebaseAuthUser | undefined;
  };
  const sessionUser = Array.isArray(userData) ? userData?.[0] : userData;
  const firebaseUid =
    (sessionUser as any)?.id ?? (sessionUser as any)?.user?.id ?? null;

  const [greeting] = useState<string>(getRandomGreeting("coach"));
  if (IS_TEST_LOGGING_ENABLED) {
    console.log("[COACH HOME] Greeting:", greeting);
  }

  // Firestore-driven cards
  const [cards, setCards] = useState<SessionCardProps[]>([]);
  const [filter, setFilter] = useState<"TODAY" | "WEEK">("WEEK");

  // Firestore user management
  try {
    const userArray = useSession().userData as FirebaseAuthUser[];
    const sessionUser = userArray[0] as FirebaseAuthUser;
    if (IS_TEST_LOGGING_ENABLED) {
      console.log("[COACH HOME] Session user data:", sessionUser);
    }
  } catch (error) {
    console.log("[COACH HOME] Error fetching session user data:", error);
  }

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
    if (!firebaseUid) return;

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const q = fsQuery(
      collection(DB, "teamSessions"),
      where("createdBy", "==", firebaseUid)
    );

    const unsub = listenToCollection(
      (docs: any[]) => {
        const all = docs.map(mapDataToSessionCard);

        const filtered = all
          .filter((c) => {
            const start = c?.time?.startTime && new Date(c.time.startTime);
            return start && start >= startOfToday;
          })
          .sort(
            (a, b) =>
              new Date(a.time.startTime).getTime() -
              new Date(b.time.startTime).getTime()
          );

        setCards(filtered);
      },
      "teamSessions",
      q
    );

    return () => unsub();
  }, [firebaseUid]);

  // UI filter (Today / This Week)
  const filteredCards = useMemo(() => {
  if (!cards?.length) return [];

  return cards.filter((c) => {
    const start = c?.time?.startTime;
    if (!start) return false;

    const startDate = start instanceof Date ? start : new Date(start);
    if (filter === "TODAY") return isToday(startDate);
    if (filter === "WEEK") return isNext7Days(startDate);
    return false;
  });
}, [cards, filter]);


  const startTracking = (card: any) => {
    const start = card?.time?.startTime ? new Date(card.time.startTime) : null;
    if (!start) return;
    const eventId = card?.meta?.eventId;
    const sessionTitle = card?.cardTitle;
    router.push({
      pathname: "/live-tracking",
      params: { 
        ...(eventId ? { eventId } : {}),
        ...(sessionTitle ? { sessionTitle } : {})
      },
    });
  };

  const openInCalendar = (card: any) => {
    const eventId = card?.id ?? card?.meta?.eventId;
    if (!eventId) return;
    router.push({
      pathname: "/calendar",
      params: { focusEventId: String(eventId) },
    });
  };

  const cardsForUI = useMemo(() => {
    return filteredCards.map((c) => {
      const start = c?.time?.startTime ? new Date(c.time.startTime) : null;
      const suffix = start
        ? ` • ${start.toLocaleDateString(undefined, { month: "short", day: "numeric" })}`
        : "";
      return {
        ...c,
        meta: (c as any).meta,
        teamName: (c as any).teamName,
        teamColor: (c as any).teamColor,
        cardTitle: `${c.cardTitle}${suffix}`,
        isTracking: start ? isInTrackingWindow(start, now) : false, // activate tracking if within 30 min
      };
    });
  }, [filteredCards, now]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#fff" }}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.topContainer}>
          <GreetingRow
            name={googleUserData.user.name}
            photo={googleUserData.user.photo}
            greeting={greeting}
          />
          <SessionFilters
            value={filter}
            onChange={setFilter}
            count={filteredCards.length}
          />

          {cardsForUI.length ? (
            <SessionCardMapperByDate
              childrenProps={{
                title: "Upcoming Sessions",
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
