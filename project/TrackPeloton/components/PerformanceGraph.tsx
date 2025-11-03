import React from "react";
import { Text, View } from "react-native";

type Props = {
  selectedAthlete: string | null;
  selectedSessionDate: string | null;
};

export default function PerformanceGraph({
  selectedAthlete,
  selectedSessionDate,
}: Props) {
  const hasData = selectedAthlete && selectedSessionDate;

  return (
    <View className="bg-white rounded-xl p-4 mb-6 shadow-sm">
      <Text className="text-lg font-semibold text-gray-900 mb-4">Performance Graph</Text>
      
      {hasData ? (
        <View className="h-48 bg-gray-50 rounded-lg justify-center items-center">
          {/* Placeholder for actual graph */}
          <View className="bg-gray-200 rounded-lg p-4">
            <Text className="text-sm text-gray-600 text-center">
              Graph visualization would appear here
            </Text>
            <Text className="text-xs text-gray-500 text-center mt-2">
              Heart rate, power, speed, and cadence over time
            </Text>
          </View>
          
          {/* Mock graph elements */}
          <View className="flex-row justify-between w-full px-4 mt-4">
            <Text className="text-xs text-gray-500">0</Text>
            <Text className="text-xs text-gray-500">1</Text>
            <Text className="text-xs text-gray-500">2</Text>
            <Text className="text-xs text-gray-500">3</Text>
            <Text className="text-xs text-gray-500">4</Text>
            <Text className="text-xs text-gray-500">5</Text>
          </View>
          <Text className="text-xs text-gray-500 mt-1">Time (hours)</Text>
        </View>
      ) : (
        <View className="h-48 bg-gray-50 rounded-lg justify-center items-center">
          <Text className="text-gray-500">Select an athlete and session to view performance graph</Text>
        </View>
      )}
    </View>
  );
}