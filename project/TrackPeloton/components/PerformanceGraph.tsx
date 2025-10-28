import React from "react";
import { Text, View } from "react-native";

type Props = {
  selectedAthlete: string | null;
  selectedSessionDate: string | null;
};

export default function PerformanceGraph({
  selectedAthlete,
  selectedSessionDate,
}: Props) {
  const hasData = selectedAthlete && selectedSessionDate;

  // Define reusable styles
  const containerStyle = {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 2
  };
  const titleStyle = { fontSize: 18, fontWeight: '600' as const, color: '#111827', marginBottom: 16 };
  const graphContainerStyle = { 
    height: 192, 
    backgroundColor: '#f9fafb', 
    borderRadius: 8, 
    justifyContent: 'center' as const, 
    alignItems: 'center' as const 
  };
  const placeholderBoxStyle = { backgroundColor: '#e5e7eb', borderRadius: 8, padding: 16 };
  const descriptionStyle = { fontSize: 14, color: '#4b5563', textAlign: 'center' as const };
  const subDescriptionStyle = { fontSize: 12, color: '#6b7280', textAlign: 'center' as const, marginTop: 8 };
  const timeRowStyle = { flexDirection: 'row' as const, justifyContent: 'space-between' as const, width: '100%' as const, paddingHorizontal: 16, marginTop: 16 };
  const timeTextStyle = { fontSize: 12, color: '#6b7280' };
  const timeLabelStyle = { fontSize: 12, color: '#6b7280', marginTop: 4 };
  const emptyTextStyle = { color: '#6b7280' };

  return (
    <View style={containerStyle}>
      <Text style={titleStyle}>Performance Graph</Text>
      
      {hasData ? (
        <View style={graphContainerStyle}>
          {/* Placeholder for actual graph */}
          <View style={placeholderBoxStyle}>
            <Text style={descriptionStyle}>
              Graph visualization would appear here
            </Text>
            <Text style={subDescriptionStyle}>
              Heart rate, power, speed, and cadence over time
            </Text>
          </View>
          
          {/* Mock graph elements */}
          <View style={timeRowStyle}>
            <Text style={timeTextStyle}>0</Text>
            <Text style={timeTextStyle}>1</Text>
            <Text style={timeTextStyle}>2</Text>
            <Text style={timeTextStyle}>3</Text>
            <Text style={timeTextStyle}>4</Text>
            <Text style={timeTextStyle}>5</Text>
          </View>
          <Text style={timeLabelStyle}>Time (hours)</Text>
        </View>
      ) : (
        <View style={graphContainerStyle}>
          <Text style={emptyTextStyle}>Select an athlete and session to view performance graph</Text>
        </View>
      )}
    </View>
  );
}