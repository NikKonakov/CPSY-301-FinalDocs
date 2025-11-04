import { deleteFeedback, getFeedbackForSession, saveFeedback } from "@/firebase/firestoreFunctions";
import { CoachFeedback } from "@/types/feedbackTypes";
import React, { useEffect, useState } from "react";
import { Alert, Share, Text, TextInput, TouchableOpacity, View } from "react-native";

type Props = {
  selectedAthlete: string | null;
  selectedSessionDate: string | null;
  coachId?: string;
  performanceData?: any;
};

export default function BottomActionRow({ selectedAthlete, selectedSessionDate, coachId, performanceData }: Props) {
  const [feedbackText, setFeedbackText] = useState("");
  const [rating, setRating] = useState(5);
  const [loading, setLoading] = useState(false);
  const [existingFeedback, setExistingFeedback] = useState<CoachFeedback | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  // Load existing feedback when athlete/session changes
  useEffect(() => {
    if (selectedAthlete && selectedSessionDate) {
      loadExistingFeedback();
    } else {
      setExistingFeedback(null);
      setFeedbackText("");
      setRating(5);
    }
  }, [selectedAthlete, selectedSessionDate]);

  const loadExistingFeedback = async () => {
    if (!selectedAthlete || !selectedSessionDate) return;
    
    try {
      const feedback = await getFeedbackForSession(selectedAthlete, selectedSessionDate);
      if (feedback) {
        setExistingFeedback(feedback);
        setFeedbackText(feedback.feedbackText);
        setRating(feedback.rating || 5);
      } else {
        setExistingFeedback(null);
        setFeedbackText("");
        setRating(5);
      }
    } catch (error) {
      console.error("Error loading existing feedback:", error);
    }
  };

  const handleSaveFeedback = async () => {
    if (!feedbackText.trim()) {
      Alert.alert("Invalid Input", "Please enter feedback text");
      return;
    }

    if (!selectedAthlete || !selectedSessionDate) {
      Alert.alert("Error", "Please select an athlete and session first");
      return;
    }

    setLoading(true);
    try {
      await saveFeedback({
        id: existingFeedback?.id,
        athleteId: selectedAthlete,
        sessionId: selectedSessionDate,
        teamId: "",
        coachId: coachId || "coach123",
        feedbackText: feedbackText,
        rating: rating,
      });
      
      Alert.alert("Success", existingFeedback ? "Feedback updated successfully" : "Feedback saved to Firestore");
      setIsEditing(false);
      loadExistingFeedback(); // Reload to get updated data
    } catch (error) {
      console.error("Error saving feedback:", error);
      Alert.alert("Error", "Failed to save feedback");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteFeedback = async () => {
    if (!existingFeedback?.id) {
      Alert.alert("Error", "No feedback to delete");
      return;
    }

    Alert.alert(
      "Delete Feedback",
      "Are you sure you want to delete this feedback?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            setLoading(true);
            try {
              await deleteFeedback(existingFeedback.id);
              Alert.alert("Success", "Feedback deleted successfully");
              setExistingFeedback(null);
              setFeedbackText("");
              setRating(5);
            } catch (error) {
              console.error("Error deleting feedback:", error);
              Alert.alert("Error", "Failed to delete feedback");
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  // Export CSV: generate simple CSV string and trigger file download/share
  const handleExportCSV = async () => {
    if (!selectedAthlete || !selectedSessionDate) {
      Alert.alert("No Data", "Please select an athlete and session first");
      return;
    }

    const csvData = `Metric,Value,Unit
Distance,42.1,km
Moving Time,1h 31m,time
Avg Power,198,watts
Avg Heart Rate,138,bpm
Avg Speed,27.6,km/h`;

    await Share.share({
      message: csvData,
      title: `Performance Data - ${selectedAthlete}`,
    });
  };

  // Export Graph PNG: TODO with react-native-view-shot
  const handleExportGraphPNG = () => {
    Alert.alert("Export Graph PNG", "TODO: Implement with react-native-view-shot");
  };

  // Share Summary: feedback will appear in athletes performance overview
  const handleShareSummary = async () => {
    const summary = `Performance Summary
Athlete: ${selectedAthlete}
Session: ${selectedSessionDate}
Key Metrics: Distance 42.1km, Power 198w
Feedback: ${feedbackText || "No feedback provided"}`;

    await Share.share({ message: summary, title: "Performance Summary" });
  };

  return (
    <View className="mb-8">
      {/* Show existing feedback if it exists */}
      {existingFeedback && !isEditing && (
        <View className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg">
          <View className="flex-row items-center mb-2">
            <Text className="text-green-600 mr-2">✅</Text>
            <Text className="text-green-700 font-semibold">Feedback Saved</Text>
            <Text className="text-green-600 ml-auto text-sm">
              {existingFeedback.rating}/5 ⭐
            </Text>
          </View>
          <Text className="text-green-800 mb-2">"{existingFeedback.feedbackText}"</Text>
          <View className="flex-row items-center justify-between">
            <Text className="text-green-600 text-xs">
              Saved on {existingFeedback.updatedAt?.toDate?.()?.toLocaleDateString() || 'Recently'}
            </Text>
            <View className="flex-row gap-2">
              <TouchableOpacity 
                className="bg-blue-500 px-3 py-1 rounded"
                onPress={() => setIsEditing(true)}
              >
                <Text className="text-white text-xs font-semibold">Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                className="bg-red-500 px-3 py-1 rounded"
                onPress={handleDeleteFeedback}
                disabled={loading}
              >
                <Text className="text-white text-xs font-semibold">Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {/* Input section - show when editing or no existing feedback */}
      {(!existingFeedback || isEditing) && (
        <View className="mb-4">
          <View className="flex-row items-center border border-gray-200 rounded-lg p-4 bg-gray-50">
            <Text className="text-gray-400 mr-3 text-lg">📝</Text>
            <TextInput
              className="flex-1 text-gray-900"
              placeholder={existingFeedback ? "Edit feedback" : "Add feedback"}
              placeholderTextColor="#9CA3AF"
              value={feedbackText}
              onChangeText={setFeedbackText}
              multiline={false}
              style={{ fontSize: 16 }}
            />
          </View>
          {feedbackText.length > 0 && (
            <>
              <Text className="text-xs text-gray-500 mt-2">
                This feedback will appear in the athletes performance overview page
              </Text>
              <View className="flex-row gap-2 mt-3">
                <TouchableOpacity 
                  className="bg-blue-500 py-3 rounded-lg flex-1"
                  onPress={handleSaveFeedback}
                  disabled={loading}
                >
                  <Text className="text-white text-center font-semibold">
                    {loading ? "Saving..." : existingFeedback ? "Update Feedback" : "Save Feedback"}
                  </Text>
                </TouchableOpacity>
                {isEditing && (
                  <TouchableOpacity 
                    className="bg-gray-500 py-3 rounded-lg px-6"
                    onPress={() => {
                      setIsEditing(false);
                      if (existingFeedback) {
                        setFeedbackText(existingFeedback.feedbackText);
                        setRating(existingFeedback.rating || 5);
                      }
                    }}
                  >
                    <Text className="text-white text-center font-semibold">Cancel</Text>
                  </TouchableOpacity>
                )}
              </View>
            </>
          )}
        </View>
      )}

      <View className="flex-row justify-between gap-3">
        <TouchableOpacity className="bg-yellow-100 px-4 py-3 rounded-lg flex-1" onPress={handleExportCSV}>
          <Text className="text-yellow-800 font-medium text-center">Export CSV</Text>
        </TouchableOpacity>
        <TouchableOpacity className="bg-yellow-100 px-4 py-3 rounded-lg flex-1" onPress={handleExportGraphPNG}>
          <Text className="text-yellow-800 font-medium text-center">Export Graph PNG</Text>
        </TouchableOpacity>
        <TouchableOpacity className="bg-blue-500 px-4 py-3 rounded-lg flex-1" onPress={handleShareSummary}>
          <Text className="text-white font-medium text-center">Share Summary</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
