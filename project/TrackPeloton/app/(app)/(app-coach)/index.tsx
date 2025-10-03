import styles from "@/_utils/css";
import { getRandomGreeting } from "@/_utils/randomGreeting";
import FooterButtons from "@/components/FooterButtons";
import GreetingRow from "@/components/GreetingRow";
import { SessionCardProps } from "@/components/SessionCard";
import { SessionCardMapperByDate } from "@/components/SessionCardMapper";
import SessionFilters from "@/components/SessionFilters";
import { useSession } from "@/context/ctx";
import { listenToCollection } from "@/firebase/firestoreFunctions";
import { FirebaseAuthUser } from "@/types/auth";
import { Timestamp } from "@react-native-firebase/firestore";
import { GoogleSignin, User } from "@react-native-google-signin/google-signin";
import { router } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { SafeAreaView, ScrollView, Text, View } from "react-native";
import firestore, { FirebaseFirestoreTypes } from "@react-native-firebase/firestore";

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
): (SessionCardProps & { meta?: { eventId?: string }; teamName?: string }) {
  const d: any = doc.data();
  const start = d?.startAt?.toDate?.() as Date | undefined;
  const end = d?.endAt?.toDate?.() as Date | undefined;

  return {
    cardTitle: d?.title ?? "TBD",
    time: { startTime: start ?? new Date(), endTime: end ?? new Date() },
    location: d?.location
      ? { locationName: String(d.location), latitude: 0, longitude: 0 }
      : { locationName: "", latitude: 0, longitude: 0 },
    coachNote: d?.coachNote ?? "",
    timeFormat: 24,
    permissionLevel: 3,
    isTracking: false,
    teamName: d?.teamName,
    teamColor: d?.teamColor,
    meta: { eventId: d?.eventId },
  };
}

export default function HomeScreen() {
  const { signOut: signOutFunc, session } = useSession();
  const [googleUser] = useState<User>(GoogleSignin.getCurrentUser() as User);
  //Type assertion for userData as FirebaseAuthUser
  const [firestoreUser] = useState<FirebaseAuthUser>(
    JSON.parse(session as string) as FirebaseAuthUser
  );
  const [greeting] = useState<string>(getRandomGreeting(firestoreUser.role));

  // Firestore-driven cards
  const [cards, setCards] = useState<SessionCardProps[]>([]);
  const [filter, setFilter] = useState<"TODAY" | "WEEK">("WEEK");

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

  // Subscribe to upcoming sessions created by me (RN Firebase)
  useEffect(() => {
    const uid = userData?.user?.id;
    if (!uid) return;

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    // const unSub = DB.collection("teamSessions")
    //   .where("createdBy", "==", userData?.user?.id)
    //   .where("startAt", ">=", Timestamp.fromDate(startOfToday))
    //   .orderBy("startAt", "asc")
    //   .onSnapshot((snapshot) => {
    //     setCards(snapshot.docs.map(mapFS));
    //   });

    const unsub = firestore()
      .collection("teamSessions")
      .where("createdBy", "==", uid)
      .onSnapshot(
        (snap) => {
          // map
          const all = snap.docs.map(mapFS);
          const filtered = all.filter((c) => {
            const start = c?.time?.startTime && new Date(c.time.startTime);
            return start && start >= startOfToday;
          });

          filtered.sort(
            (a, b) =>
              new Date(a.time.startTime).getTime() -
              new Date(b.time.startTime).getTime()
          );

          setCards(filtered);
        },
        (err) => {
          console.warn("[home sessions] listen error:", err);
          setCards([]);
        }
      );

    return () => unsub();
  }, [userData?.user?.id]);

  // UI filter (Today / This Week)
  const filteredCards = useMemo(() => {
    if (!cards?.length) return [];
    if (filter === "TODAY") {
      return cards.filter(
        (c) => c?.time?.startTime && isToday(new Date(c.time.startTime))
      );
    }
    // "WEEK"
    return cards.filter(
      (c) => c?.time?.startTime && isNext7Days(new Date(c.time.startTime))
    );
  }, [cards, filter]);

  const startTracking = (card: any) => {
    const start = card?.time?.startTime ? new Date(card.time.startTime) : null;
    if (!start) return;
    const eventId = card?.meta?.eventId;
    router.push({
      pathname: "/live-tracking",
      params: eventId ? { eventId } : {},
    });
  };

  const openInCalendar = (card: any) => {
    const eventId = card?.meta?.eventId;
    if (!eventId) return;
    router.push({
      pathname: "/calendar",
      params: { focusEventId: eventId },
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
            name={googleUser.user.name}
            photo={googleUser.user.photo}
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
          <FooterButtons
            onManageTeams={() => router.push("/athlete-manager")}
            onSignOut={signOutFunc}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
