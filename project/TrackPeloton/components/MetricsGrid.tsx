/**
 * MetricsGrid component - Grid layout of performance metrics for live tracking
 * 
 * Displays multiple fitness metrics in a responsive grid layout.
 * Shows real-time data from connected BLE sensors including:
 * - Heart Rate (BPM)
 * - Cadence (RPM)
 * - Power (Watts)
 * - Speed (km/h)
 * - Distance (km)
 * - Signal Strength
 * 
 * Automatically handles disabled state when tracking is inactive.
 * 
 * @component
 */

import React from 'react';
import { View } from 'react-native';
import MetricCard from './MetricCard';

/**
 * Data structure for metrics
 * 
 * @interface Data
 * @property {number | null} [heartRate] - Heart rate in BPM
 * @property {number | null} [cadence] - Cadence in RPM (revolutions per minute)
 * @property {number | null} [power] - Power output in Watts
 * @property {number | null} [speed] - Speed in km/h
 * @property {number | null} [distance] - Distance covered in km
 * @property {number | null} [signalStrength] - BLE signal strength indicator
 */
type Data = {
  heartRate?: number | null;
  cadence?: number | null;
  power?: number | null;
  speed?: number | null;
  distance?: number | null;
  signalStrength?: number | null;
};

/**
 * Props for MetricsGrid component
 * 
 * @interface Props
 * @property {Data} data - Object containing all metric values
 * @property {boolean} active - Whether tracking is active (controls disabled state)
 */
type Props = { data: Data; active: boolean };

/**
 * MetricsGrid - Renders a grid of metric cards
 * 
 * @param {Props} props - Component props
 * @returns {JSX.Element} Grid of metric cards
 * 
 * @example
 * ```tsx
 * <MetricsGrid
 *   data={{
 *     heartRate: 145,
 *     cadence: 85,
 *     power: 250,
 *     speed: 32.5,
 *     distance: 12.4,
 *     signalStrength: 95
 *   }}
 *   active={true}
 * />
 * ```
 */
export default function MetricsGrid({ data, active }: Props) {
  const d = (n?: number | null) => (n == null ? null : n);
  return (
    <View className="flex-row flex-wrap justify-between">
      <MetricCard label="Heart Rate" value={d(data.heartRate)} unit="BPM" disabled={!active} />
      <MetricCard label="Cadence" value={d(data.cadence)} unit="RPM" disabled={!active} />
      <MetricCard label="Power" value={d(data.power)} unit="W" disabled={!active} />
      <MetricCard label="Speed" value={d(data.speed)} unit="km/h" disabled={!active} />
      <MetricCard
        label="Distance"
        value={d(data.distance)?.toFixed?.(1)}
        unit="km"
        disabled={!active}
      />
      <MetricCard label="Signal" value={d(data.signalStrength)} unit="" disabled={!active} />
    </View>
  );
}
