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
import { getTeamsForMember } from "@/firebase/firestoreFunctions";
import { useUpcomingSessionsForTeams } from "@/firebase/hooks/useTeamSessions";
import { FirebaseAuthUser } from "@/types/authTypes";
import { FontAwesome6 } from "@expo/vector-icons";
import React, { useEffect, useMemo, useState } from "react";
import { SafeAreaView, ScrollView, Text, View } from "react-native";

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

function mapModelToCard(d: any): SessionCardProps & { teamName?: string; teamColor?: string } {
  const start = d?.startAt?.toDate ? d.startAt.toDate() : d.startAt;
  const end = d?.endAt?.toDate ? d.endAt.toDate() : d.endAt;

  return {
    cardTitle: d?.title ?? "TBD",
    time: { startTime: start ?? new Date(), endTime: end ?? new Date() },
    location: d?.location
      ? { locationName: String(d.location), latitude: 0, longitude: 0 }
      : { locationName: "", latitude: 0, longitude: 0 },
    coachNote: d?.coachNote ?? "",
    timeFormat: 24,
    permissionLevel: 1,
    isTracking: false,
    teamName: d?.teamName,
    teamColor: d?.teamColor ?? d?.color,
    meta: { eventId: d?.id },
    showActions: false,
  };
}

export default function HomeScreen() {

  const { userData } = useSession() as { userData: FirebaseAuthUser[] | FirebaseAuthUser | undefined };
  const sessionUser = Array.isArray(userData) ? userData[0] : userData;
  function getSessionUserInfo(user: unknown): { uid?: string; displayName: string } {
      if (user && typeof user === "object") {
        // @ts-ignore
        if ("user" in user && typeof (user as any).user === "object") {
          const innerUser = (user as any).user;
          return {
            uid: innerUser.id ?? undefined,
            displayName: innerUser.name ?? "",
          };
        }
        // @ts-ignore
        return {
          uid: (user as any).id ?? undefined,
          displayName: (user as any).name ?? "",
        };
      }
      return { displayName: "" };
    }
    const { uid, displayName } = getSessionUserInfo(sessionUser);

  const [teamIds, setTeamIds] = useState<string[]>([]);
  useEffect(() => {
    (async () => {
      if (!uid) return;
      const teams = await getTeamsForMember(uid);
      setTeamIds(teams.map((t) => t.id));
    })();
  }, [uid]);

  const { sessions } = useUpcomingSessionsForTeams({ teamIds });

  const cards = useMemo<SessionCardProps[]>(
    () => (sessions || []).map(mapModelToCard),
    [sessions]
  );

  const [greeting] = useState<string>(getRandomGreeting("athlete"));
  if (IS_TEST_LOGGING_ENABLED) {
    console.log("[ATHLETE HOME] Greeting:", greeting);
  }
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
          <GreetingRow name={displayName} greeting={greeting} />
          <Accordion type="multiple">
            <AccordionItem value="sessionsFilters">
              <AccordionTrigger>
                <Text className="text-lg font-medium">
                  Upcoming Sessions ({filteredCards.length})
                </Text>
              </AccordionTrigger>
              <AccordionContent>
                <View>
                  <SessionFilters
                    value={filter}
                    onChange={setFilter}
                    count={filteredCards.length}
                    showTitle={false}
                  />
                  <View style={{ height: 10 }} />
                  {cardsForUI.length > 0 ? (
                    <SessionCardMapperByDate
                      childrenProps={{
                        title: "Upcoming Sessions",
                        sessionCards: cardsForUI.map((c) => ({ ...c, showActions: false })),
                        onStartTracking: undefined,
                        onOpenCalendar: undefined,
                      }}
                    />
                  ) : (
                    <View className="flex flex-row items-center justify-center gap-2">
                      <Text className="text-md text-slate-900 text-center">
                        {filter === "TODAY"
                          ? "No sessions for Today"
                          : "No sessions in the next 7 days"}
                      </Text>
                      <FontAwesome6 name="beer-mug-empty" size={14} color="black" />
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
