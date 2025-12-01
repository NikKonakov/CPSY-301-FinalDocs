import MyPerformanceCard from '@/components/myPerformanceCard';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useTheme } from '@/context/themeContext';
import { MOCK_TRAINING_SESSIONS } from '@/mock/performanceData';
import { NOSE_CREEK_LOOP } from '@/mock/route_loops';
import { MyPerformanceCardProps } from '@/types/sessionTypes';
import { TriggerRef } from '@rn-primitives/popover';
import { GoogleMaps } from 'expo-maps';
import React, { useState } from 'react';
import { Platform, SafeAreaView, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function Performance() {
  // Using mock data for development/testing - replace with Firestore data later
  // setSessions will be used when fetching real data from Firestore
  const [trainingSessions] = useState<MyPerformanceCardProps[]>(
    MOCK_TRAINING_SESSIONS
  );

  /** Map error state */
  const [mapError] = useState<string | null>(null);

  // === MAP SETUP ===
  /**
   * Calculate midpoint of route for initial map camera position
   * TODO: Replace with actual session route data from Firestore
   */
  const midIndex = Math.floor((NOSE_CREEK_LOOP.length / 5) * 3.5);
  const midPoint = NOSE_CREEK_LOOP[midIndex];

  /** Initial map region centered on route midpoint */
  const initialRegion = {
    latitude: midPoint?.latitude || 51.0447, // Default: Calgary coordinates
    longitude: midPoint?.longitude || -114.0719,
    latitudeDelta: 0.05, // Zoom level
    longitudeDelta: 0.05,
  };

  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(
    null
  );

  const ref = React.useRef<TriggerRef>(null);
  const insets = useSafeAreaInsets();
  const contentInsets = {
    top: insets.top,
    bottom: Platform.select({
      ios: insets.bottom,
      android: insets.bottom + 24,
    }),
    left: 12,
    right: 12,
  };

  function onTouchStart() {
    ref.current?.open();
  }

  /** Formatted current date for display */
  const currentDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  // TODO: Get sessionId from route parameters
  // TODO: Fetch session data from Firestore and replace MOCK_PERFORMANCE_SESSIONS

  const { theme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: isDark ? '#020617' : '#ffffff' }}
    >
      <ScrollView
        className={`flex-1 px-4 pt-10 ${isDark ? 'bg-slate-950' : 'bg-white'}`}
      >
        <Text
          className={`mb-1 text-[22px] font-bold ${
            isDark ? 'text-slate-100' : 'text-gray-900'
          }`}
        >
          My Performance
        </Text>

        <Text
          className={`mb-4 text-sm ${
            isDark ? 'text-slate-400' : 'text-gray-500'
          }`}
        >
          {currentDate}
        </Text>

        {/* Map Container */}
        <View
          className={`mb-6 overflow-hidden rounded-2xl shadow-sm ${
            isDark ? 'bg-slate-900' : 'bg-white'
          }`}
        >
          <View className={`h-64 ${isDark ? 'bg-slate-950' : 'bg-gray-100'}`}>
            {mapError ? (
              <View
                className={`flex-1 items-center justify-center p-5 ${
                  isDark ? 'bg-red-950' : 'bg-red-50'
                }`}
              >
                <Text
                  className={`mb-2 text-lg font-bold ${
                    isDark ? 'text-red-200' : 'text-red-600'
                  }`}
                >
                  ❌ Map Error
                </Text>
                <Text
                  className={`mb-3 text-center text-sm ${
                    isDark ? 'text-red-100' : 'text-red-800'
                  }`}
                >
                  {mapError}
                </Text>
                <Text
                  className={`text-center text-xs italic ${
                    isDark ? 'text-slate-300' : 'text-gray-600'
                  }`}
                >
                  Check: 1) API key is valid, 2) SHA1 fingerprint is added, 3)
                  Maps SDK is enabled
                </Text>
              </View>
            ) : (
              <GoogleMaps.View
                style={{ flex: 1, width: '100%', height: '100%' }}
                cameraPosition={{
                  coordinates: {
                    latitude: initialRegion.latitude,
                    longitude: initialRegion.longitude,
                  },
                  zoom: 14,
                }}
              />
            )}
          </View>
        </View>

        {/* Performance Sessions List */}
        <Select
          onValueChange={(option) => {
            setSelectedSessionId(option?.value || null);
          }}
        >
          <SelectTrigger className="w-full" onTouchStart={onTouchStart}>
            <SelectValue placeholder="Select a training session" />
          </SelectTrigger>
          <SelectContent insets={contentInsets} className="w-full">
            <SelectGroup>
              <SelectLabel>Training Sessions</SelectLabel>
              {trainingSessions.map((session) => {
                let date: Date = session.trainingDate || new Date(1970, 0, 1);
                return (
                  <SelectItem
                    key={session.id}
                    label={`Session at ${date.toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}`}
                    value={session.id}
                  />
                );
              })}
            </SelectGroup>
          </SelectContent>
        </Select>
        {selectedSessionId ? (
          <View className="mb-4 mt-4">
            <MyPerformanceCard
              {...trainingSessions.find((s) => s.id === selectedSessionId)!}
            />
          </View>
        ) : (
          <View className="mt-6 items-center rounded-xl border border-dashed border-red-400 bg-red-50/20 p-6">
            <Text className="text-lg text-red-400">
              Please select a training session to view performance details.
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
