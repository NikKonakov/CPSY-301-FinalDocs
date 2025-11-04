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

export default function Performance() {
  // Using mock data for development/testing - replace with Firestore data later
  // setSessions will be used when fetching real data from Firestore
  const [sessions, setSessions] = useState<MyPerformanceCardProps[]>(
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

  return (
    <ScrollView className="flex-1 bg-white px-4 pt-10">
      <Text className="text-[22px] font-bold mb-1">My Performance</Text>
      <Text className="text-sm text-gray-500 mb-4">{currentDate}</Text>
      <Accordion type="multiple">
        {sessions.map((session, index) => (
          <AccordionItem
            key={session.id || index}
            value={session.id || `session_${index}`}
          >
            <AccordionTrigger>
              <Text className="text-md font-medium">
                {`Session ${index + 1}
                `}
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
