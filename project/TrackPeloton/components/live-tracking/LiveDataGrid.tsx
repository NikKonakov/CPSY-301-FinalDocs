import { formatTimeDuration } from '@/_utils/bleDataParsers';
import { liveTrackingStyles } from '@/_utils/css';
import React from 'react';
import { Text, View } from 'react-native';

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

const LiveDataGrid: React.FC<LiveDataGridProps> = ({
  liveData,
  deviceCount,
}) => {
  return (
    <View style={liveTrackingStyles.dataGrid}>
      <View style={liveTrackingStyles.dataRow}>
        <View style={liveTrackingStyles.dataItem}>
          <Text style={liveTrackingStyles.dataLabel}>Heart Rate</Text>
          <Text style={liveTrackingStyles.dataValue}>
            {liveData.heartRate} bpm
          </Text>
        </View>
        <View style={liveTrackingStyles.dataItem}>
          <Text style={liveTrackingStyles.dataLabel}>Speed</Text>
          <Text style={liveTrackingStyles.dataValue}>
            {liveData.speed.toFixed(1)} km/h
          </Text>
        </View>
      </View>
      <View style={liveTrackingStyles.dataRow}>
        <View style={liveTrackingStyles.dataItem}>
          <Text style={liveTrackingStyles.dataLabel}>Power</Text>
          <Text style={liveTrackingStyles.dataValue}>{liveData.power} W</Text>
        </View>
        <View style={liveTrackingStyles.dataItem}>
          <Text style={liveTrackingStyles.dataLabel}>Cadence</Text>
          <Text style={liveTrackingStyles.dataValue}>
            {liveData.cadence} rpm
          </Text>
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
