import { MapPolyline } from '@/types/sessionTypes';
import { useTheme } from '@react-navigation/native';
import { GoogleMaps } from 'expo-maps';
import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { Region } from 'react-native-maps';

type Props = {
  region: Region;
  polylines?: MapPolyline[];
};

export default function MapPanel({ region, polylines }: Props) {
  /** Map error state */
  const [mapError] = useState<string | null>(null);
  const isDark = useTheme().dark;
  return (
    <View className="mb-16 h-52 rounded-2xl border border-neutral-200 bg-neutral-100 ">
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
                  latitude: region.latitude,
                  longitude: region.longitude,
                },
                zoom: 14,
              }}
              polylines={polylines}
            />
          )}
        </View>
      </View>
    </View>
  );
}
