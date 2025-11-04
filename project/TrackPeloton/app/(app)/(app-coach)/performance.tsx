import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Image,
  TextInput,
  Dimensions,
} from "react-native";
import { Picker } from "@react-native-picker/picker";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { NOSE_CREEK_LOOP } from "@/mock/route_loops";

// Mock athlete list
const mockAthletes = [
  { id: "john", name: "John P" },
  { id: "harry", name: "Harry C" },
  { id: "michael", name: "Michael" },
];

// Mock per-athlete data
const athleteStats: Record<string, any> = {
  john: {
    history: [
      { date: "Nov 3", power: "198 W", hr: "150", speed: "26.5" },
      { date: "Nov 4", power: "207 W", hr: "158", speed: "27.1" },
    ],
    summary: {
      power: "189 W",
      time: "1h 24m",
      pause: "10m",
      start: "08:05 AM",
      end: "09:19 AM",
      heartRate: "138 bpm",
      cadence: "85 rpm",
      speed: "14 km/h",
      feedback: "Strong ride today! Keep cadence steady on climbs.",
    },
  },
  harry: {
    history: [
      { date: "Nov 3", power: "210 W", hr: "145", speed: "28.2" },
      { date: "Nov 4", power: "205 W", hr: "147", speed: "27.8" },
    ],
    summary: {
      power: "202 W",
      time: "1h 15m",
      pause: "5m",
      start: "07:30 AM",
      end: "08:45 AM",
      heartRate: "140 bpm",
      cadence: "82 rpm",
      speed: "15.2 km/h",
      feedback: "Excellent pacing. Keep your heart rate consistent.",
    },
  },
  michael: {
    history: [
      { date: "Nov 3", power: "195 W", hr: "152", speed: "25.9" },
      { date: "Nov 4", power: "200 W", hr: "156", speed: "26.4" },
    ],
    summary: {
      power: "197 W",
      time: "1h 32m",
      pause: "12m",
      start: "09:10 AM",
      end: "10:42 AM",
      heartRate: "145 bpm",
      cadence: "87 rpm",
      speed: "13.9 km/h",
      feedback: "Solid effort! Improve cadence on final intervals.",
    },
  },
};

export default function Performance() {
  const [selectedAthlete, setSelectedAthlete] = useState<string | null>(null);
  const [coachNotes, setCoachNotes] = useState<Record<string, string>>({
    john: athleteStats.john.summary.feedback,
    harry: athleteStats.harry.summary.feedback,
    michael: athleteStats.michael.summary.feedback,
  });

  const currentDate = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const midIndex = Math.floor((NOSE_CREEK_LOOP.length / 5) * 3.5);
  const midPoint = NOSE_CREEK_LOOP[midIndex];

  return (
    <ScrollView className="flex-1 bg-white px-4 pt-10">
      <Text className="text-xl font-bold mb-1">Performance</Text>
      <Text className="text-sm text-gray-500 mb-4">{currentDate}</Text>

      {/* Dropdown */}
      <View className="mb-4">
        <Text className="font-semibold mb-2">Select Athlete</Text>
        <View className="border border-gray-300 rounded-md overflow-hidden">
          <Picker
            selectedValue={selectedAthlete}
            onValueChange={(itemValue) => setSelectedAthlete(itemValue)}
            dropdownIconColor="#000"
          >
            <Picker.Item label="Choose an athlete..." value={null} />
            {mockAthletes.map((a) => (
              <Picker.Item key={a.id} label={a.name} value={a.id} />
            ))}
          </Picker>
        </View>
      </View>

      {/* Previous Performance Table */}
      {selectedAthlete && (
        <View className="mb-6">
          <Text className="text-base font-semibold mb-2">
            {
              mockAthletes.find((a) => a.id === selectedAthlete)
                ?.name
            }'s Previous Performances
          </Text>

          <View className="flex-row justify-between border-b border-gray-300 pb-2 px-2">
            <Text className="font-semibold flex-1">Date</Text>
            <Text className="font-semibold flex-1">Power</Text>
            <Text className="font-semibold flex-1">HR</Text>
            <Text className="font-semibold flex-1">Speed</Text>
          </View>

          {athleteStats[selectedAthlete].history.map((row: any, index: number) => (
            <View key={index} className="flex-row justify-between py-2 px-2">
              <Text className="flex-1">{row.date}</Text>
              <Text className="flex-1">{row.power}</Text>
              <Text className="flex-1">{row.hr}</Text>
              <Text className="flex-1">{row.speed}</Text>
            </View>
          ))}
        </View>
      )}

      {/* Mock Map */}
     {selectedAthlete && (
      <View
        style={{
          width: Dimensions.get("window").width - 32,
          height: Dimensions.get("window").height * 0.35,
        }}
        className="mb-6 rounded-xl overflow-hidden self-center bg-gray-200 justify-center items-center">
      <Image
        source={require("@/assets/fakemap/map.png")}
        className="w-full h-full"
       resizeMode="cover"
      />
      </View>
    )}


      {/* Stats Grid */}
      {selectedAthlete && (
        <View className="flex-row flex-wrap justify-between mb-4">
          <View className="w-[48%] bg-gray-100 p-3 rounded-md mb-3">
            <Icon name="lightning-bolt" size={20} color="#ff9800" />
            <Text className="text-sm text-gray-600 mt-1">Avg Power</Text>
            <Text className="font-bold text-base">
              {athleteStats[selectedAthlete]?.summary.power}
            </Text>
          </View>

          <View className="w-[48%] bg-gray-100 p-3 rounded-md mb-3">
            <Text className="text-sm text-gray-600">Elapsed Time</Text>
            <Text className="font-bold text-base">
              {athleteStats[selectedAthlete]?.summary.time}
            </Text>
            <Text className="text-sm text-gray-600 mt-2">Paused Time</Text>
            <Text className="font-bold text-base">
              {athleteStats[selectedAthlete]?.summary.pause}
            </Text>
          </View>

          <View className="w-[48%] bg-gray-100 p-3 rounded-md mb-3">
            <Text className="text-sm text-gray-600">Starting Time</Text>
            <Text className="font-bold text-base">
              {athleteStats[selectedAthlete]?.summary.start}
            </Text>
            <Text className="text-sm text-gray-600 mt-2">Ending Time</Text>
            <Text className="font-bold text-base">
              {athleteStats[selectedAthlete]?.summary.end}
            </Text>
          </View>

          <View className="w-[48%] bg-gray-100 p-3 rounded-md mb-3">
            <Icon name="heart-pulse" size={20} color="#e53935" />
            <Text className="text-sm text-gray-600 mt-1">Avg Heart Rate</Text>
            <Text className="font-bold text-base">
              {athleteStats[selectedAthlete]?.summary.heartRate}
            </Text>
          </View>

          <View className="w-[48%] bg-gray-100 p-3 rounded-md mb-3">
            <Icon name="repeat" size={20} color="#9c27b0" />
            <Text className="text-sm text-gray-600 mt-1">Avg Cadence</Text>
            <Text className="font-bold text-base">
              {athleteStats[selectedAthlete]?.summary.cadence}
            </Text>
          </View>

          <View className="w-[48%] bg-gray-100 p-3 rounded-md mb-3">
            <Icon name="speedometer" size={20} color="#4caf50" />
            <Text className="text-sm text-gray-600 mt-1">Avg Speed</Text>
            <Text className="font-bold text-base">
              {athleteStats[selectedAthlete]?.summary.speed}
            </Text>
          </View>
        </View>
      )}

      {/* Editable Coach Feedback */}
      {selectedAthlete && (
        <View className="bg-red-50 border-l-4 border-red-400 p-3 rounded-md mb-8">
          <Text className="font-semibold mb-2">📝 Coach’s feedback</Text>
          <TextInput
            multiline
            placeholder="Write feedback..."
            className="text-gray-700"
            value={coachNotes[selectedAthlete]}
            onChangeText={(text) =>
              setCoachNotes((prev) => ({ ...prev, [selectedAthlete]: text }))
            }
          />
        </View>
      )}
    </ScrollView>
  );
}
