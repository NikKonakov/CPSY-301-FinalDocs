import MyPerformanceCard from "@/components/myPerformanceCard";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordionAthlete";
import { useSession } from "@/context/authContext";
import { useTheme } from "@/context/themeContext";
import { DB, listenToCollection } from "@/firebase/firestoreFunctions";
import { MyPerformanceCardProps } from "@/types/sessionTypes";
import * as RNFB_DB from "@react-native-firebase/firestore";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, Text } from "react-native";

export default function Performance() {
  const [sessions, setSessions] = useState<MyPerformanceCardProps[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { userData } = useSession();
  const { theme } = useTheme();
  const isDark = theme === "dark";

  /** Formatted current date for display */
  const currentDate = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  // Subscribe to real-time session summaries from Firestore
  useEffect(() => {
    console.log("[Performance] useEffect triggered, userData:", userData?.id);

    if (!userData?.id) {
      console.log("[Performance] No user ID available");
      setIsLoading(false);
      return;
    }

    console.log("[Performance] User ID:", userData.id);
    console.log("[Performance] Setting up listener for sessionSummaries");

    try {
      // Build the query - filter by userId only (no orderBy to avoid index requirement)
      const q = RNFB_DB.query(
        RNFB_DB.collection(DB, "sessionSummaries"),
        RNFB_DB.where("userId", "==", userData.id)
      );
      console.log("[Performance] Query created");

      // Listen to sessionSummaries collection for current user
      const unsubscribe = listenToCollection<any>(
        (docs: any[]) => {
          console.log("[Performance] Listener callback - received", docs.length, "docs");
          
          // Sort by createdAt descending on the client side
          const sortedDocs = [...docs].sort((a, b) => {
            const aTime = a.createdAt?.toDate?.() ?? a.createdAt;
            const bTime = b.createdAt?.toDate?.() ?? b.createdAt;
            return new Date(bTime).getTime() - new Date(aTime).getTime();
          });
          
          const mappedSessions = sortedDocs.map((doc) => {
            // Convert Firestore Timestamps to Date objects
            const startedAtDate = doc.startedAt?.toDate?.() ?? doc.startedAt;
            const endedAtDate = doc.endedAt?.toDate?.() ?? doc.endedAt;
            const createdAtDate = doc.createdAt?.toDate?.() ?? doc.createdAt;
            
            // Calculate elapsedTime from durationSeconds
            const elapsedTimeMs = (doc.metrics?.durationSeconds ?? 0) * 1000;
            
            return {
              id: doc.id,
              trainingDate: createdAtDate,
              avgPower: doc.metrics?.power ?? 0,
              distance: doc.metrics?.distance ?? 0,
              elapsedTime: new Date(elapsedTimeMs),
              pausedTime: null,
              startTime: startedAtDate,
              endTime: endedAtDate,
              avgHeartRate: doc.metrics?.heartRate ?? 0,
              avgSpeed: doc.metrics?.speed ?? 0,
              avgCadence: doc.metrics?.cadence ?? 0,
              coachFeedback: null,
              powerUnit: "w",
              distanceUnit: "km",
              speedUnit: "km/h",
              heartRateUnit: "bpm",
              cadenceUnit: "rpm",
            } as MyPerformanceCardProps;
          });
          
          console.log("[Performance] Mapped", mappedSessions.length, "sessions");
          setSessions(mappedSessions);
          setIsLoading(false);
        },
        "sessionSummaries",
        q as any
      );

      console.log("[Performance] Listener set up");

      // Cleanup subscription on unmount
      return () => {
        console.log("[Performance] Cleaning up listener");
        unsubscribe?.();
      };
    } catch (error) {
      console.error("[Performance] Error setting up listener:", error);
      setIsLoading(false);
    }
  }, [userData?.id]);

  return (
    <ScrollView
      className={`flex-1 px-4 pt-10 ${
        isDark ? "bg-slate-950" : "bg-white"
      }`}
    >
      <Text
        className={`text-[22px] font-bold mb-1 ${
          isDark ? "text-slate-100" : "text-gray-900"
        }`}
      >
        My Performance
      </Text>

      <Text
        className={`text-sm mb-4 ${
          isDark ? "text-slate-400" : "text-gray-500"
        }`}
      >
        {currentDate}
      </Text>

      {isLoading ? (
        <ActivityIndicator
          size="large"
          color={isDark ? "#e2e8f0" : "#1f2937"}
          style={{ marginTop: 20 }}
        />
      ) : sessions.length === 0 ? (
        <Text
          className={`text-center mt-8 ${
            isDark ? "text-slate-400" : "text-gray-500"
          }`}
        >
          No sessions recorded yet. Start a session to see your performance data.
        </Text>
      ) : (
        <Accordion type="multiple">
          {sessions.map((session, index) => (
            <AccordionItem
              key={session.id || index}
              value={session.id || `session_${index}`}
            >
              <AccordionTrigger>
                <Text
                  className={`text-md font-medium ${
                    isDark ? "text-slate-200" : "text-gray-800"
                  }`}
                >
                  {`Session ${index + 1}`}
                </Text>
              </AccordionTrigger>

              <AccordionContent>
                <MyPerformanceCard {...session} />
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      )}
    </ScrollView>
  );
}