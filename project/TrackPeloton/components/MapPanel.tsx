import React from 'react';
import { View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE, Region } from 'react-native-maps';

type Pos = { id: string; name: string; latitude: number; longitude: number };
type Props = {
  region: Region;
  markers: Pos[];
};

export default function MapPanel({ region, markers }: Props) {
  return (
    <View className="mb-6 h-52 overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-100">
      <MapView
        provider={PROVIDER_GOOGLE}
        style={{ flex: 1 }}
        initialRegion={region}
        showsUserLocation
        showsMyLocationButton={false}
      >
        {markers.map((m) => (
          <Marker
            key={m.id}
            coordinate={{ latitude: m.latitude, longitude: m.longitude }}
            title={m.name}
          />
        ))}
      </MapView>
    </View>
  );
}
