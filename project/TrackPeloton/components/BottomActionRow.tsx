import React from "react";
import { Alert, Text, TouchableOpacity, View } from "react-native";

export default function BottomActionRow() {
  const handleExportCSV = () => {
    Alert.alert("Export CSV", "CSV export functionality would be implemented here");
  };

  const handleExportGraphPNG = () => {
    Alert.alert("Export Graph PNG", "Graph PNG export functionality would be implemented here");
  };

  const handleShareSummary = () => {
    Alert.alert("Share Summary", "Share summary functionality would be implemented here");
  };

  const handleAddFeedback = () => {
    Alert.alert("Add Feedback", "Add feedback functionality would be implemented here");
  };

  // Define reusable styles
  const containerStyle = { marginBottom: 32 };
  const feedbackButtonStyle = {
    backgroundColor: '#fef2f2',
    borderLeftWidth: 4,
    borderLeftColor: '#f87171',
    padding: 16,
    borderRadius: 8,
    marginBottom: 16
  };
  const feedbackRowStyle = { flexDirection: 'row' as const, alignItems: 'center' as const };
  const iconTextStyle = { color: '#b91c1c', fontWeight: '600' as const, marginRight: 8 };
  const feedbackTitleStyle = { color: '#b91c1c', fontWeight: '600' as const };
  const feedbackDescStyle = { color: '#dc2626', marginTop: 4, fontSize: 14 };
  const actionRowStyle = { flexDirection: 'row' as const, justifyContent: 'space-between' as const, gap: 12 };
  const yellowButtonStyle = {
    backgroundColor: '#fef3c7',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    flex: 1
  };
  const blueButtonStyle = {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    flex: 1
  };
  const yellowTextStyle = { color: '#92400e', fontWeight: '500' as const, textAlign: 'center' as const };
  const whiteTextStyle = { color: 'white', fontWeight: '500' as const, textAlign: 'center' as const };

  return (
    <View style={containerStyle}>
      {/* Feedback Section */}
      <TouchableOpacity 
        style={feedbackButtonStyle}
        onPress={handleAddFeedback}
      >
        <View style={feedbackRowStyle}>
          <Text style={iconTextStyle}>📝</Text>
          <Text style={feedbackTitleStyle}>Add feedback</Text>
        </View>
        <Text style={feedbackDescStyle}>
          Tap to add coach's feedback for this session
        </Text>
      </TouchableOpacity>

      {/* Action Buttons Row */}
      <View style={actionRowStyle}>
        <TouchableOpacity 
          style={yellowButtonStyle}
          onPress={handleExportCSV}
        >
          <Text style={yellowTextStyle}>Export CSV</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={yellowButtonStyle}
          onPress={handleExportGraphPNG}
        >
          <Text style={yellowTextStyle}>Export Graph PNG</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={blueButtonStyle}
          onPress={handleShareSummary}
        >
          <Text style={whiteTextStyle}>Share Summary</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}