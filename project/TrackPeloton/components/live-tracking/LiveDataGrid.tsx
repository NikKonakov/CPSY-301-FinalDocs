/**
 * LiveDataGrid component - Real-time fitness metrics grid display
 * 
 * Displays live performance data from connected BLE sensors in a grid layout.
 * Shows real-time updates for:
 * - Heart Rate (BPM)
 * - Speed (km/h)
 * - Power (Watts)
 * - Cadence (RPM)
 * - Time Duration (formatted)
 * - Connected Device Count
 * 
 * Data is updated in real-time as it arrives from Bluetooth sensors.
 * 
 * @component
 * @module live-tracking
 */

import { formatTimeDuration } from '@/_utils/bleDataParsers';
import { liveTrackingStyles } from '@/_utils/css';
import React from 'react';
import { Text, View } from 'react-native';

/**
 * Props for LiveDataGrid component
 * 
 * @interface LiveDataGridProps
 * @property {Object} liveData - Object containing all live metrics
 * @property {number} liveData.heartRate - Current heart rate in BPM
 * @property {number} liveData.cadence - Current cadence in RPM
 * @property {number} liveData.power - Current power output in Watts
 * @property {number} liveData.speed - Current speed in km/h
 * @property {number} liveData.timeDuration - Session duration in seconds
 * @property {number} deviceCount - Number of connected devices
 */
interface LiveDataGridProps {
  liveData: {
    heartRate: number;
    cadence: number;
    power: number;
    speed: number;
    timeDuration: number;
  };
  deviceCount: number;
}

/**
 * LiveDataGrid - Renders a grid of live performance metrics
 * 
 * @param {LiveDataGridProps} props - Component props
 * @returns {JSX.Element} Grid of real-time metrics
 * 
 * @example
 * ```tsx
 * <LiveDataGrid
 *   liveData={{
 *     heartRate: 145,
 *     cadence: 85,
 *     power: 250,
 *     speed: 32.5,
 *     timeDuration: 1800
 *   }}
 *   deviceCount={3}
 * />
 * ```
 */
const LiveDataGrid: React.FC<LiveDataGridProps> = ({ liveData, deviceCount }) => {
  return (
    <View style={liveTrackingStyles.dataGrid}>
      <View style={liveTrackingStyles.dataRow}>
        <View style={liveTrackingStyles.dataItem}>
          <Text style={liveTrackingStyles.dataLabel}>Heart Rate</Text>
          <Text style={liveTrackingStyles.dataValue}>{liveData.heartRate} bpm</Text>
        </View>
        <View style={liveTrackingStyles.dataItem}>
          <Text style={liveTrackingStyles.dataLabel}>Speed</Text>
          <Text style={liveTrackingStyles.dataValue}>{liveData.speed.toFixed(1)} km/h</Text>
        </View>
      </View>
      <View style={liveTrackingStyles.dataRow}>
        <View style={liveTrackingStyles.dataItem}>
          <Text style={liveTrackingStyles.dataLabel}>Power</Text>
          <Text style={liveTrackingStyles.dataValue}>{liveData.power} W</Text>
        </View>
        <View style={liveTrackingStyles.dataItem}>
          <Text style={liveTrackingStyles.dataLabel}>Cadence</Text>
          <Text style={liveTrackingStyles.dataValue}>{liveData.cadence} rpm</Text>
        </View>
      </View>
      <View style={liveTrackingStyles.dataRow}>
        <View style={liveTrackingStyles.dataItem}>
          <Text style={liveTrackingStyles.dataLabel}>Time</Text>
          <Text style={liveTrackingStyles.dataValue}>
            {formatTimeDuration(liveData.timeDuration)}
          </Text>
        </View>
        <View style={liveTrackingStyles.dataItem}>
          <Text style={liveTrackingStyles.dataLabel}>Devices</Text>
          <Text style={liveTrackingStyles.dataValue}>{deviceCount}</Text>
        </View>
      </View>
    </View>
  );
};

export default LiveDataGrid;
