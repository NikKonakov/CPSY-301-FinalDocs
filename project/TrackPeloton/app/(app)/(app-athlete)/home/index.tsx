import styles from "@/_utils/css";
import { getRandomGreeting } from "@/_utils/randomGreeting";
import GreetingRow from "@/components/GreetingRow";
import { SessionCardProps } from "@/components/SessionCard";
import { SessionCardMapperByDate } from "@/components/SessionCardMapper";
import SessionFilters from "@/components/SessionFilters";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordionAthlete";
import { IS_TEST_LOGGING_ENABLED } from "@/constants/constants";
import { useSession } from "@/context/authContext";
import { listenToCollection } from "@/firebase/firestoreFunctions";
import { FontAwesome6 } from "@expo/vector-icons";
import { FirebaseFirestoreTypes } from "@react-native-firebase/firestore";
import { GoogleSignin, User } from "@react-native-google-signin/google-signin";
import { router } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import {
  SafeAreaView,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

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
    teamColor: d?.teamColor ?? d?.color,
    meta: { eventId: d?.eventId },
  };
}

export default function HomeScreen() {
  const { signOut: signOutFunc } = useSession();

  // Safe mock for initial render
  const [userData] = useState<User>(GoogleSignin.getCurrentUser() as User);

  const [greeting] = useState<string>(getRandomGreeting("athlete"));
  if (IS_TEST_LOGGING_ENABLED) {
    console.log("[ATHLETE HOME] Greeting:", greeting);
  }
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
    const unSub = listenToCollection(setCards, "teamSessions");
    return () => unSub();
  }, [userData]);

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
      pathname: "/(app)/(app-coach)/performance",
      params: eventId ? { sessionId: eventId } : {},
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
          <GreetingRow name={userData.user.name} greeting={greeting} />

          {/* Connect Device Button */}
          <TouchableOpacity
            onPress={() => router.push("/(app)/(app-athlete)/connect-device")}
            className="bg-blue-500 p-4 rounded-lg mb-4 flex-row items-center justify-center gap-2"
          >
            <FontAwesome6 name="bluetooth" size={18} color="white" />
            <Text className="text-white font-semibold text-base">
              Connect Your Device
            </Text>
          </TouchableOpacity>

          <Accordion type="multiple">
            <AccordionItem value="sessionsFilters">
              <AccordionTrigger>
                <Text className="text-lg font-medium">
                  Upcoming Sessions ({filteredCards.length})
                </Text>
              </AccordionTrigger>
              <AccordionContent>
                <View className="mb-4 mt-2 bg-yellow-50 rounded-lg p-4">
                  {cardsForUI.length ? (
                    <>
                      <SessionFilters
                        value={filter}
                        onChange={setFilter}
                        count={filteredCards.length}
                      />
                      <SessionCardMapperByDate
                        childrenProps={{
                          title: "Upcoming Sessions",
                          sessionCards: cardsForUI,
                          onStartTracking: startTracking,
                          onOpenCalendar: openInCalendar,
                        }}
                      />
                    </>
                  ) : (
                    <View className="flex flex-row items-center justify-center gap-2">
                      <Text className="text-md text-slate-900 text-center">
                        Oops, no sessions found
                      </Text>
                      <FontAwesome6
                        name="beer-mug-empty"
                        size={14}
                        color="black"
                      />
                    </View>
                  )}
                </View>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
