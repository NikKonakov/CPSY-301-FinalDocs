/**
 * MapPanel component - Displays workout route on Google Maps
 * 
 * Renders a map view showing:
 * - Centered map region (latitude, longitude, zoom)
 * - Route polylines (workout path visualization)
 * - Theme-aware styling (light/dark backgrounds)
 * 
 * Uses Expo Maps with Google Maps provider for route visualization
 * in performance screens and session details.
 * 
 * @component
 */

import { MapPolyline } from '@/types/sessionTypes';
import { useTheme } from '@react-navigation/native';
import { GoogleMaps } from 'expo-maps';
import React from 'react';
import { View } from 'react-native';
import { Region } from 'react-native-maps';

/**
 * Props for MapPanel component
 * 
 * @interface Props
 * @property {Region} region - Map region with center coordinates and span
 * @property {MapPolyline[]} [polylines] - Array of polylines to draw workout routes
 */
type Props = {
  region: Region;
  polylines?: MapPolyline[];
};

/**
 * MapPanel - Renders Google Maps view with route visualization
 * 
 * @param {Props} props - Component props
 * @returns {JSX.Element} Map panel with routes
 * 
 * @example
 * ```tsx
 * <MapPanel
 *   region={{
 *     latitude: 51.5074,
 *     longitude: -0.1278,
 *     latitudeDelta: 0.01,
 *     longitudeDelta: 0.01
 *   }}
 *   polylines={[{
 *     coordinates: [
 *       { latitude: 51.5074, longitude: -0.1278 },
 *       { latitude: 51.5084, longitude: -0.1288 }
 *     ],
 *     strokeColor: '#4b7b7c',
 *     strokeWidth: 3
 *   }]}
 * />
 * ```
 */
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
