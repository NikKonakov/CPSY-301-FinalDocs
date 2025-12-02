import MyPerformanceCard from "@/components/myPerformanceCard";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordionAthlete";
import { MOCK_PERFORMANCE_SESSIONS } from "@/mock/performanceData";
import { MyPerformanceCardProps } from "@/types/sessionTypes";
import React, { useState } from "react";
import { ScrollView, Text } from "react-native";
import { useTheme } from "@/context/themeContext";

export default function Performance() {
  // Using mock data for development/testing - replace with Firestore data later
  // setSessions will be used when fetching real data from Firestore
  const [sessions] = useState<MyPerformanceCardProps[]>(
    MOCK_PERFORMANCE_SESSIONS
  );

  /** Formatted current date for display */
  const currentDate = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  // TODO: Get sessionId from route parameters
  // TODO: Fetch session data from Firestore and replace MOCK_PERFORMANCE_SESSIONS

  const { theme } = useTheme();
  const isDark = theme === "dark";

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
    </ScrollView>
  );
}