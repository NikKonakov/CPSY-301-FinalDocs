import React from "react";
import { Text, View } from "react-native";

export default function NewChatScreen() {
  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#f9fafb" }}>
      <Text style={{ fontSize: 22, fontWeight: "bold", color: "#222" }}>Start a New Chat</Text>
      <Text style={{ marginTop: 8, color: "#6b7280" }}>This is a placeholder for the new chat screen.</Text>
    </View>
  );
}
