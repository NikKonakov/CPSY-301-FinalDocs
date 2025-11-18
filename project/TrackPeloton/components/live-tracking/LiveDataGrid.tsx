import { formatTimeDuration } from "@/_utils/bleDataParsers";
import { liveTrackingStyles } from "@/_utils/css";
import React from "react";
import { Text, View } from "react-native";

interface LiveDataGridProps {
  liveData: {
    heartRate: number;
    cadence: number;
    power: number;
    speed: number;
    timeDuration: number;
  };
  deviceCount: number;
  athleteDataExists?: boolean;
}

/**
 * LiveDataGrid Component
 * Displays live tracking data in a grid format
 * Shows "--" when no data is available (no connected devices and no athlete data)
 * 
 * @author Harry Chu - 2025-11-15
 */
const LiveDataGrid: React.FC<LiveDataGridProps> = ({
  liveData,
  deviceCount,
  athleteDataExists = false,
}) => {
  // Show data if there are connected devices OR athlete data exists in Firebase
  const showData = deviceCount > 0 || athleteDataExists;

  return (
    <View style={liveTrackingStyles.dataGrid}>
      <View style={liveTrackingStyles.dataRow}>
        <View style={liveTrackingStyles.dataItem}>
          <Text style={liveTrackingStyles.dataLabel}>Heart Rate</Text>
          <Text style={liveTrackingStyles.dataValue}>
            {showData ? `${liveData.heartRate} bpm` : "--"}
          </Text>
        </View>
        <View style={liveTrackingStyles.dataItem}>
          <Text style={liveTrackingStyles.dataLabel}>Speed</Text>
          <Text style={liveTrackingStyles.dataValue}>
            {showData ? `${liveData.speed.toFixed(1)} km/h` : "--"}
          </Text>
        </View>
      </View>
      <View style={liveTrackingStyles.dataRow}>
        <View style={liveTrackingStyles.dataItem}>
          <Text style={liveTrackingStyles.dataLabel}>Power</Text>
          <Text style={liveTrackingStyles.dataValue}>
            {showData ? `${liveData.power} W` : "--"}
          </Text>
        </View>
        <View style={liveTrackingStyles.dataItem}>
          <Text style={liveTrackingStyles.dataLabel}>Cadence</Text>
          <Text style={liveTrackingStyles.dataValue}>
            {showData ? `${liveData.cadence} rpm` : "--"}
          </Text>
        </View>
      </View>
      <View style={liveTrackingStyles.dataRow}>
        <View style={liveTrackingStyles.dataItem}>
          <Text style={liveTrackingStyles.dataLabel}>Time</Text>
          <Text style={liveTrackingStyles.dataValue}>
            {showData ? formatTimeDuration(liveData.timeDuration) : "--"}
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
