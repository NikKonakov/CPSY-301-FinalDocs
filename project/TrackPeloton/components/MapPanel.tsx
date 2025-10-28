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
    <View style={{ 
      overflow: 'hidden', 
      borderRadius: 16, 
      borderWidth: 1, 
      borderColor: '#d4d4d8', 
      backgroundColor: '#f5f5f5', 
      height: 208, 
      marginBottom: 24 
    }}>
      {/* Temporary fallback using the existing mock image */}
      <View style={{ flex: 1, position: 'relative' }}>
        <Image
          source={require("@/assets/fakemap/map.png")}
          style={{ width: '100%', height: '100%' }}
          resizeMode="cover"
        />
        
        {/* Overlay with region info */}
        <View style={{ 
          position: 'absolute', 
          top: 8, 
          left: 8, 
          backgroundColor: 'rgba(0, 0, 0, 0.7)', 
          borderRadius: 4, 
          paddingHorizontal: 8, 
          paddingVertical: 4 
        }}>
          <Text style={{ color: 'white', fontSize: 12 }}>
            📍 {region.latitude.toFixed(4)}, {region.longitude.toFixed(4)}
          </Text>
        </View>
        
        {/* Markers overlay */}
        <View style={{ 
          position: 'absolute', 
          bottom: 8, 
          right: 8, 
          backgroundColor: 'rgba(0, 0, 0, 0.7)', 
          borderRadius: 4, 
          paddingHorizontal: 8, 
          paddingVertical: 4 
        }}>
          <Text style={{ color: 'white', fontSize: 12 }}>
            {markers.length} marker{markers.length !== 1 ? 's' : ''}
          </Text>
        </View>
      </View>
    </View>
  );
}
