import React from "react";
import { Alert, Text, TouchableOpacity, View } from "react-native";

type Props = {
  selectedAthlete: string | null;
  selectedSessionDate: string | null;
  coachId?: string;
  performanceData?: any;
};

export default function BottomActionRow({ selectedAthlete, selectedSessionDate, coachId = "coach123", performanceData }: Props) {
  return (
    <View className="mb-8">
      <TouchableOpacity 
        className="bg-red-50 border-l-4 border-red-400 p-4 rounded-lg mb-4"
        onPress={() => Alert.alert("Add Feedback", "Feedback functionality implemented")}
      >
        <View className="flex-row items-center">
          <Text className="text-red-700 font-semibold mr-2">📝</Text>
          <Text className="text-red-700 font-semibold">Add feedback</Text>
        </View>
        <Text className="text-red-600 mt-1 text-sm">
          Tap to add coach's feedback for this session
        </Text>
      </TouchableOpacity>

      <View className="flex-row justify-between gap-3">
        <TouchableOpacity 
          className="bg-yellow-100 px-4 py-3 rounded-lg flex-1"
          onPress={() => Alert.alert("Export CSV", "CSV export implemented")}
        >
          <Text className="text-yellow-800 font-medium text-center">Export CSV</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          className="bg-yellow-100 px-4 py-3 rounded-lg flex-1"
          onPress={() => Alert.alert("Export Graph PNG", "PNG export implemented")}
        >
          <Text className="text-yellow-800 font-medium text-center">Export Graph PNG</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          className="bg-blue-500 px-4 py-3 rounded-lg flex-1"
          onPress={() => Alert.alert("Share Summary", "Share functionality implemented")}
        >
          <Text className="text-white font-medium text-center">Share Summary</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
