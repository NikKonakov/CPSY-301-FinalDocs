import { MapPolyline } from '@/types/sessionTypes';
import { useTheme } from '@react-navigation/native';
import { GoogleMaps } from 'expo-maps';
import React from 'react';
import { View } from 'react-native';
import { Region } from 'react-native-maps';

type Props = {
  region: Region;
  polylines?: MapPolyline[];
};

export default function MapPanel({ region, polylines }: Props) {
  const isDark = useTheme().dark;
  return (
    <View className="mb-16 h-52 rounded-2xl border border-neutral-200 bg-neutral-100 ">
      <View
        className={`mb-6 overflow-hidden rounded-2xl shadow-sm ${
          isDark ? 'bg-slate-900' : 'bg-white'
        }`}
      >
        <View className={`h-64 ${isDark ? 'bg-slate-950' : 'bg-gray-100'}`}>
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
        </View>
      </View>
    </View>
  );
}
