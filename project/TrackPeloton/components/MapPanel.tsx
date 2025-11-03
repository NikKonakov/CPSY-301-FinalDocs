import React from "react";
import { Image, Text, View } from "react-native";

type Pos = { id: string; name: string; latitude: number; longitude: number };
type Props = {
  region: {
    latitude: number;
    longitude: number;
    latitudeDelta: number;
    longitudeDelta: number;
  };
  markers: Pos[];
};

export default function MapPanel({ region, markers }: Props) {
  return (
    <View className="overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-100 h-52 mb-6">
      {/* Temporary fallback using the existing mock image */}
      <View className="flex-1 relative">
        <Image
          source={require("@/assets/fakemap/map.png")}
          style={{ width: '100%', height: '100%' }}
          resizeMode="cover"
        />
        
        {/* Overlay with region info */}
        <View className="absolute top-2 left-2 bg-black/70 rounded px-2 py-1">
          <Text className="text-white text-xs">
            📍 {region.latitude.toFixed(4)}, {region.longitude.toFixed(4)}
          </Text>
        </View>
        
        {/* Markers overlay */}
        <View className="absolute bottom-2 right-2 bg-black/70 rounded px-2 py-1">
          <Text className="text-white text-xs">
            {markers.length} marker{markers.length !== 1 ? 's' : ''}
          </Text>
        </View>
      </View>
    </View>
  );
}
