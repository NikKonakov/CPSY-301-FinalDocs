import React from 'react';
import { View } from 'react-native';
import MetricCard from './MetricCard';

type Data = {
  heartRate?: number | null;
  cadence?: number | null;
  power?: number | null;
  speed?: number | null;
  distance?: number | null;
  signalStrength?: number | null;
};
type Props = { data: Data; active: boolean };

export default function MetricsGrid({ data, active }: Props) {
  const d = (n?: number | null) => (n == null ? null : n);
  return (
    <View className="flex-row flex-wrap justify-between">
      <MetricCard
        label="Heart Rate"
        value={d(data.heartRate)}
        unit="BPM"
        disabled={!active}
      />
      <MetricCard
        label="Cadence"
        value={d(data.cadence)}
        unit="RPM"
        disabled={!active}
      />
      <MetricCard
        label="Power"
        value={d(data.power)}
        unit="W"
        disabled={!active}
      />
      <MetricCard
        label="Speed"
        value={d(data.speed)}
        unit="km/h"
        disabled={!active}
      />
      <MetricCard
        label="Distance"
        value={d(data.distance)?.toFixed?.(1)}
        unit="km"
        disabled={!active}
      />
      <MetricCard
        label="Signal"
        value={d(data.signalStrength)}
        unit=""
        disabled={!active}
      />
    </View>
  );
}
