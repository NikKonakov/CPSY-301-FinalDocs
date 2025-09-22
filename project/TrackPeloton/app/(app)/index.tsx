import styles from "@/_utils/css";
import { getRandomGreeting } from "@/_utils/randomGreeting";
import { SessionCardProps } from "@/components/SessionCard";
import { SmartMessageDisplayer } from "@/components/ui/SmartMessageDisplayer";
import { useSession } from "@/context/ctx";
import { User } from "@react-native-google-signin/google-signin";
import { Image } from "expo-image";
import React, { useEffect, useMemo, useState } from "react";
import { Text, TouchableOpacity, View, ScrollView } from "react-native";
import { router } from "expo-router";
import { collection, onSnapshot, query, where, orderBy, Timestamp } from "firebase/firestore";
import { db } from "@/firebase/firebaseConfig";
import { MaterialCommunityIcons } from "@expo/vector-icons";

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
    cardTitle: d.title ?? "Team Session",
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

  const [userData, setUserData] = useState<User>(mockUser);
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
    <ScrollView contentContainerStyle={styles.scrollContainer}>
      <View style={styles.topContainer}>
        {/* Greeting Row */}
        <View style={styles.greetingRow}>
          <View style={styles.greetingLeft}>
            <SmartMessageDisplayer name={userData.user.name} />
            <Text style={styles.headerText}>{greeting}</Text>
          </View>
          {userData.user.photo && (
            <Image
              source={{ uri: userData.user.photo }}
              style={[styles.userImage, styles.userImageFixed]}
            />
          )}
        </View>

        {/* Section header + filter chips */}
        <View style={styles.sectionHeaderRow}>
          <View style={styles.sectionTitleWrap}>
            <Text style={styles.sectionTitle}>Upcoming Sessions</Text>
            {!!filteredCards?.length && (
              <Text style={styles.sectionCounter}>{filteredCards.length}</Text>
            )}
          </View>

        <View style={styles.filterChipsRow}>
            {(["TODAY", "WEEK"] as const).map((k) => {
              const selected = filter === k;
              return (
                <TouchableOpacity
                  key={k}
                  onPress={() => setFilter(k)}
                  style={[styles.chip, selected && styles.chipSelected]}
                >
                  <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                    {k === "WEEK" ? "Next 7 Days" : "Today"}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Cards */}
        {filteredCards?.length ? (
          <View style={styles.cardsWrapper}>
            {cardsForUI.map((c, idx) => {
              const start = c.time?.startTime ? new Date(c.time.startTime) : null;
              const end = c.time?.endTime ? new Date(c.time.endTime) : null;
              const canTrack = !!c.isTracking;
              return (
                <View key={`${c.cardTitle}-${idx}`} style={styles.dayCard}>
                  {/* Title */}
                  <View style={[styles.cardRow, styles.rowFix]}>
                    <Text style={[styles.textFix, { fontWeight: "600", fontSize: 18 }]}>
                      {c.cardTitle || "Session"}
                    </Text>
                  </View>

                  {/* Team */}
                  <View style={[styles.cardRow, styles.rowFix]}>
                    <MaterialCommunityIcons name="account-group" size={14} color="#031926" style={styles.iconFix} />
                    <Text style={styles.textFix}>{(c as any).teamName || "TBD"}</Text>
                  </View>

                  {/* Time */}
                  {start && end && (
                    <View style={[styles.cardRow, styles.rowFix]}>
                      <MaterialCommunityIcons name="clock-time-four-outline" size={14} style={styles.iconFix} />
                      <Text style={styles.textFix}>
                        {start.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })} -{" "}
                        {end.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
                      </Text>
                    </View>
                  )}

                  {/* Location (optional) */}
                  {c.location?.locationName ? (
                    <View style={[styles.cardRow, styles.rowFix]}>
                      <MaterialCommunityIcons name="map-marker" size={14} color="#031926" style={styles.iconFix} />
                      <Text style={[styles.textFix, styles.textPadRight40]}>{c.location.locationName}</Text>
                    </View>
                  ) : null}

                  {/* Divider above coach's note */}
                  {(c.coachNote ?? "").length > 0 && <View style={styles.sectionDivider} />}

                  {/* Coach note (optional) */}
                  {(c.coachNote ?? "").length > 0 && (
                    <View style={[styles.cardRow, styles.rowFix]}>
                      <MaterialCommunityIcons name="note-text-outline" size={14} color="#031926" style={styles.iconFix} />
                      <Text style={[styles.textFix, styles.textPadRight40]}>{c.coachNote}</Text>
                    </View>
                  )}

                  <View style={styles.actionRow}>
                  {/* Start Tracking */}
                  <TouchableOpacity
                    onPress={() => {
                      if (!c.isTracking) {
                        return alert("Live tracking is only available within 30 minutes before or after the session start time.");
                      }
                      startTracking(c);
                    }}
                    style={[
                      styles.actionBtn,
                      c.isTracking ? styles.editBtn : styles.disabledBtn
                    ]}
                  >
                    <Text style={[styles.actionText, { color: c.isTracking ? "#ffffff" : "#999999" }]}>
                      Start Tracking
                    </Text>
                  </TouchableOpacity>
                  

                  {/* Open in Calendar: move to calendar view */}
                  <TouchableOpacity
                    onPress={() => openInCalendar(c)}
                    style={[styles.actionBtn, styles.editBtnOutline]}
                  >
                    <Text style={[styles.actionText, { color: "#468189" }]}>
                      Open in Calendar
                    </Text>
                  </TouchableOpacity>
                </View>
                </View>
              );
            })}
          </View>
        ) : (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>No sessions found</Text>
            <Text style={styles.emptyDesc}>Create a session from the Calendar.</Text>
          </View>
        )}


        {/* Athlete Manager */}
        <View style={styles.managerBtnWrap}>
          <TouchableOpacity
            style={[styles.actionFooterBtn, styles.managerBtn]}
            onPress={() => router.push("/athlete-manager")}
          >
            <Text style={styles.managerBtnText}>Manage Teams</Text>
          </TouchableOpacity>
        </View>

        {/* Sign Out */}
        <View style={styles.bottomContainer}>
          <TouchableOpacity
            style={[styles.actionFooterBtn, styles.signOutBtn]}
            onPress={signOutFunc}
          >
            <Text style={styles.signOutText}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}
