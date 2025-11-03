import { getDocument } from "@/firebase/firestoreFunctions";
import { FirebaseTeamSessionDoc } from "@/types/dbTypes";
import React, { useEffect, useState } from "react";
import { Text, View } from "react-native";

type Props = {
  selectedAthlete: string | null;
  selectedSessionDate: string | null;
};

// Mock data based on the image - would be replaced with actual session data
const mockMetrics = {
  distance: "42.1 km",
  movingTime: "1h 31m",
  elapsedTime: "1h 44m",
  pausedTime: "13 m",
  startingTime: "08:05 AM",
  endingTime: "09:49 AM",
  avgPower: "198 w",
  avgHeartRate: "138 bpm",
  avgSpeed: "27.6 km/h",
  avgCadence: "85 rpm",
};

export default function PerformanceMetrics({
  selectedAthlete,
  selectedSessionDate,
}: Props) {
  const [sessionData, setSessionData] = useState<FirebaseTeamSessionDoc | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (selectedSessionDate) {
      loadSessionData();
    } else {
      setSessionData(null);
    }
  }, [selectedSessionDate]);

  const loadSessionData = async () => {
    if (!selectedSessionDate) return;
    
    setLoading(true);
    try {
      const session = await getDocument<FirebaseTeamSessionDoc>(
        selectedSessionDate,
        "teamSessions"
      );
      setSessionData(session);
    } catch (error) {
      console.error("Error loading session data:", error);
      setSessionData(null);
    } finally {
      setLoading(false);
    }
  };

  const hasData = selectedAthlete && selectedSessionDate;
  
  // Format session times for display
  const formatSessionTimes = (session: FirebaseTeamSessionDoc) => {
    const startTime = session.startAt?.toDate ? session.startAt.toDate() : new Date(session.startAt as any);
    const endTime = session.endAt?.toDate ? session.endAt.toDate() : new Date(session.endAt as any);
    
    return {
      startingTime: startTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      endingTime: endTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      duration: Math.round((endTime.getTime() - startTime.getTime()) / (1000 * 60)) // minutes
    };
  };

  const getDisplayMetrics = () => {
    if (!sessionData) return mockMetrics;
    
    const times = formatSessionTimes(sessionData);
    return {
      ...mockMetrics,
      startingTime: times.startingTime,
      endingTime: times.endingTime,
      elapsedTime: `${Math.floor(times.duration / 60)}h ${times.duration % 60}m`,
    };
  };

  const displayMetrics = getDisplayMetrics();

  return (
    <View className="mb-6">
      {/* Distance and Moving Time Row */}
      <View className="flex-row justify-between mb-4">
        <View className="bg-white rounded-xl p-4 flex-1 mr-2 shadow-sm">
          <Text className="text-sm text-gray-600 mb-1">Distance</Text>
          <Text className="text-2xl font-bold text-gray-900">
            {hasData ? displayMetrics.distance : "--"}
          </Text>
        </View>
        <View className="bg-white rounded-xl p-4 flex-1 mr-2 shadow-sm">
          <Text className="text-sm text-gray-600 mb-1">Moving Time</Text>
          <Text className="text-2xl font-bold text-gray-900">
            {hasData ? displayMetrics.movingTime : "--"}
          </Text>
        </View>
        <View className="bg-white rounded-xl p-4 flex-1 shadow-sm">
          <Text className="text-sm text-gray-600 mb-1">Elapsed Time</Text>
          <Text className="text-2xl font-bold text-gray-900">
            {hasData ? displayMetrics.elapsedTime : "--"}
          </Text>
        </View>
      </View>

      {/* Time Details Row */}
      <View className="flex-row justify-between mb-4">
        <View className="bg-white rounded-xl p-4 flex-1 mr-2 shadow-sm">
          <Text className="text-sm text-gray-600 mb-1">Paused Time</Text>
          <Text className="text-2xl font-bold text-gray-900">
            {hasData ? displayMetrics.pausedTime : "--"}
          </Text>
        </View>
        <View className="bg-white rounded-xl p-4 flex-1 mr-2 shadow-sm">
          <Text className="text-sm text-gray-600 mb-1">Starting Time</Text>
          <Text className="text-2xl font-bold text-gray-900">
            {hasData ? displayMetrics.startingTime : "--"}
          </Text>
        </View>
        <View className="bg-white rounded-xl p-4 flex-1 shadow-sm">
          <Text className="text-sm text-gray-600 mb-1">Ending Time</Text>
          <Text className="text-2xl font-bold text-gray-900">
            {hasData ? displayMetrics.endingTime : "--"}
          </Text>
        </View>
      </View>

      {/* Performance Metrics Row */}
      <View className="flex-row justify-between mb-4">
        <View className="bg-white rounded-xl p-4 flex-1 mr-2 shadow-sm">
          <Text className="text-sm text-gray-600 mb-1">Avg Power</Text>
          <Text className="text-2xl font-bold text-gray-900">
            {hasData ? displayMetrics.avgPower : "--"}
          </Text>
        </View>
        <View className="bg-white rounded-xl p-4 flex-1 shadow-sm">
          <Text className="text-sm text-gray-600 mb-1">Avg Heart Rate</Text>
          <Text className="text-2xl font-bold text-gray-900">
            {hasData ? displayMetrics.avgHeartRate : "--"}
          </Text>
        </View>
      </View>

      {/* Speed and Cadence Row */}
      <View className="flex-row justify-between">
        <View className="bg-white rounded-xl p-4 flex-1 mr-2 shadow-sm">
          <Text className="text-sm text-gray-600 mb-1">Avg Speed</Text>
          <Text className="text-2xl font-bold text-gray-900">
            {hasData ? displayMetrics.avgSpeed : "--"}
          </Text>
        </View>
        <View className="bg-white rounded-xl p-4 flex-1 shadow-sm">
          <Text className="text-sm text-gray-600 mb-1">Avg Cadence</Text>
          <Text className="text-2xl font-bold text-gray-900">
            {hasData ? displayMetrics.avgCadence : "--"}
          </Text>
        </View>
      </View>
    </View>
  );
}