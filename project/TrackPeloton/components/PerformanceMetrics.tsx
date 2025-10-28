import React from "react";
import { Text, View } from "react-native";

type Props = {
  selectedAthlete: string | null;
  selectedSessionDate: string | null;
};

// Mock data based on the image
const mockMetrics = {
  distance: "42.1 km",
  movingTime: "1h 31m",
  elapsedTime: "1h 44m",
  pausedTime: "13 m",
  startingTime: "08:05 AM",
  endingTime: "09:49 AM",
  avgPower: "198 w",
  avgHeartRate: "138 bpm",
  avgSpeed: "27.6 km/h",
  avgCadence: "85 rpm",
};

export default function PerformanceMetrics({
  selectedAthlete,
  selectedSessionDate,
}: Props) {
  const hasData = selectedAthlete && selectedSessionDate;

  // Define reusable styles
  const containerStyle = { marginBottom: 24 };
  const rowStyle = { flexDirection: 'row' as const, justifyContent: 'space-between' as const, marginBottom: 16 };
  const lastRowStyle = { flexDirection: 'row' as const, justifyContent: 'space-between' as const };
  const cardWithMarginStyle = { 
    backgroundColor: 'white', 
    borderRadius: 12, 
    padding: 16, 
    flex: 1, 
    marginRight: 8, 
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 2
  };
  const cardStyle = { 
    backgroundColor: 'white', 
    borderRadius: 12, 
    padding: 16, 
    flex: 1,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 2
  };
  const labelStyle = { fontSize: 14, color: '#4b5563', marginBottom: 4 };
  const valueStyle = { fontSize: 24, fontWeight: 'bold' as const, color: '#111827' };

  return (
    <View style={containerStyle}>
      {/* Distance and Moving Time Row */}
      <View style={rowStyle}>
        <View style={cardWithMarginStyle}>
          <Text style={labelStyle}>Distance</Text>
          <Text style={valueStyle}>
            {hasData ? mockMetrics.distance : "--"}
          </Text>
        </View>
        <View style={cardWithMarginStyle}>
          <Text style={labelStyle}>Moving Time</Text>
          <Text style={valueStyle}>
            {hasData ? mockMetrics.movingTime : "--"}
          </Text>
        </View>
        <View style={cardStyle}>
          <Text style={labelStyle}>Elapsed Time</Text>
          <Text style={valueStyle}>
            {hasData ? mockMetrics.elapsedTime : "--"}
          </Text>
        </View>
      </View>

      {/* Time Details Row */}
      <View style={rowStyle}>
        <View style={cardWithMarginStyle}>
          <Text style={labelStyle}>Paused Time</Text>
          <Text style={valueStyle}>
            {hasData ? mockMetrics.pausedTime : "--"}
          </Text>
        </View>
        <View style={cardWithMarginStyle}>
          <Text style={labelStyle}>Starting Time</Text>
          <Text style={valueStyle}>
            {hasData ? mockMetrics.startingTime : "--"}
          </Text>
        </View>
        <View style={cardStyle}>
          <Text style={labelStyle}>Ending Time</Text>
          <Text style={valueStyle}>
            {hasData ? mockMetrics.endingTime : "--"}
          </Text>
        </View>
      </View>

      {/* Performance Metrics Row */}
      <View style={rowStyle}>
        <View style={cardWithMarginStyle}>
          <Text style={labelStyle}>Avg Power</Text>
          <Text style={valueStyle}>
            {hasData ? mockMetrics.avgPower : "--"}
          </Text>
        </View>
        <View style={cardStyle}>
          <Text style={labelStyle}>Avg Heart Rate</Text>
          <Text style={valueStyle}>
            {hasData ? mockMetrics.avgHeartRate : "--"}
          </Text>
        </View>
      </View>

      {/* Speed and Cadence Row */}
      <View style={lastRowStyle}>
        <View style={cardWithMarginStyle}>
          <Text style={labelStyle}>Avg Speed</Text>
          <Text style={valueStyle}>
            {hasData ? mockMetrics.avgSpeed : "--"}
          </Text>
        </View>
        <View style={cardStyle}>
          <Text style={labelStyle}>Avg Cadence</Text>
          <Text style={valueStyle}>
            {hasData ? mockMetrics.avgCadence : "--"}
          </Text>
        </View>
      </View>
    </View>
  );
}