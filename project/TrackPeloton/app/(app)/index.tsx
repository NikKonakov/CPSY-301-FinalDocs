import styles from "@/_utils/css";
import { getRandomGreeting } from "@/_utils/randomGreeting";
import { SessionCardProps } from "@/components/SessionCard";
import { SmartMessageDisplayer } from "@/components/ui/SmartMessageDisplayer";
import { useSession } from "@/context/ctx";
import { User } from "@react-native-google-signin/google-signin";
import { Image } from "expo-image";
import React, { useEffect, useMemo, useState } from "react";
import { Text, View, ScrollView, SafeAreaView } from "react-native";
import { router } from "expo-router";
import { collection, onSnapshot, query, where, orderBy, Timestamp } from "firebase/firestore";
import { db } from "@/firebase/firebaseConfig";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { sessionCards } from "@/mock/constants";
import { SessionCardMapperByDate } from "@/components/SessionCardMapper";
import GreetingRow from "@/components/GreetingRow";
import SessionFilters from "@/components/SessionFilters";
import FooterButtons from "@/components/FooterButtons";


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


// --- Map Firestore doc → SessionCardProps ---
function mapFS(doc: any): SessionCardProps & { meta?: { eventId?: string }, teamName?: string } {
  const d = doc.data();
  const start = (d.startAt as Timestamp).toDate();
  const end = (d.endAt as Timestamp).toDate();
  return {
    cardTitle: d.title ?? "TBD",
    time: { startTime: start, endTime: end },
    location: d.location ? { locationName: d.location } : { locationName: "TBD" },
    coachNote: d.coachNote ?? "",
    timeFormat: 24,
    permissionLevel: 3,
    isTracking: false,
    teamName: d.teamName ?? "TBD",
    meta: { eventId: d.eventId },
  };
}

export default function HomeScreen() {
  const { signOut: signOutFunc, session } = useSession();

  // Safe mock for initial render
  const mockUser: User = {
    user: { id: "", name: null, email: "", photo: null, givenName: null, familyName: null },
    scopes: [],
    idToken: null,
    serverAuthCode: null,
  };

  const [userData, setUserData] = useState<User>(GoogleSignin.getCurrentUser() as User);
  const [greeting] = useState<string>(getRandomGreeting());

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

  // Parse session JSON once available
  useEffect(() => {
    if (session != null) {
      try {
        setUserData(JSON.parse(session));
      } catch (e) {
        console.error("RN_USE-EFFECT_ERROR: ", e);
      }
    }
  }, [session]);

  // Subscribe to upcoming sessions created by me
  useEffect(() => {
    if (!userData?.user?.id) return;

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const q = query(
        collection(db, "teamSessions"),
        where("createdBy", "==", userData?.user?.id),
        where("startAt", ">=", Timestamp.fromDate(startOfToday)), // ← 여기만 바꿈
        orderBy("startAt", "asc")
      );

      const unsub = onSnapshot(q, (snap) => {
        setCards(snap.docs.map(mapFS));
      });
      return () => unsub();
    }, [userData?.user?.id]);

  // UI filter (Today / This Week)
  const filteredCards = useMemo(() => {
    if (!cards?.length) return [];
    if (filter === "TODAY") {
      return cards.filter((c) => c?.time?.startTime && isToday(new Date(c.time.startTime)));
    }
    // "WEEK"
    return cards.filter((c) => c?.time?.startTime && isNext7Days(new Date(c.time.startTime)));
  }, [cards, filter]);

  const startTracking = (card: any) => {
    const start = card?.time?.startTime ? new Date(card.time.startTime) : null;
    if (!start) return;
    const eventId = card?.meta?.eventId;
    router.push({ pathname: "/live-tracking", params: eventId ? { eventId } : {} });
  };

  const openInCalendar = (card: any) => {
    const eventId = card?.meta?.eventId;
    if (!eventId) return;
    router.push({ pathname: "/(app)/calendar", params: { focusEventId: eventId } });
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
    <SafeAreaView style={{flex: 1, backgroundColor: '#fff'}}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.topContainer}>
            <GreetingRow
              name={userData.user.name}
              photo={userData.user.photo}
              greeting={greeting}
            />

            <SessionFilters value={filter} onChange={setFilter} count={filteredCards.length} />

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
                <Text style={styles.emptyDesc}>Create a session from the Calendar.</Text>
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