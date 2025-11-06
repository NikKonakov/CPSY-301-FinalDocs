/**
 * @fileoverview Sign Up as Coach - Athlete-to-coach registration screen
 *
 * Features:
 * - Coach application form submission
 * - Contact information collection
 * - Bio and experience input
 * - Professional UI with whistle icon
 *
 * Form Fields:
 * - Full Name
 * - Email address
 * - Phone Number (stored as "experience" - needs refactoring)
 * - Short Bio (multiline text)
 *
 * TODO: Integrate with Firestore to save coach applications
 * TODO: Add form validation (required fields, email format, phone format)
 * TODO: Rename "experience" field to "phoneNumber" for clarity
 * TODO: Add success/error toast notifications
 * TODO: Navigate to coach dashboard on approval
 * TODO: Add photo upload for coach profile
 *
 * Navigation: Accessed from athlete tab bar (conditional display)
 */

import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

/**
 * SignUpAsCoach - Coach registration form component
 *
 * Allows athletes to apply to become coaches
 * Currently displays an alert on submission (placeholder)
 *
 * @returns {JSX.Element} Coach registration form
 */
export default function SignUpAsCoach() {
  /** Form state for coach application */
  const [form, setForm] = useState({
    name: "",
    email: "",
    experience: "", // TODO: Rename to phoneNumber
    bio: "",
  });

  /**
   * handleChange - Updates form field value
   *
   * @param key - Form field key
   * @param value - New field value
   */
  const handleChange = (key: string, value: string) =>
    setForm({ ...form, [key]: value });

  /**
   * handleSubmit - Submits coach application
   *
   * TODO: Replace alert with Firestore submission
   * TODO: Add validation before submission
   * TODO: Show loading state during submission
   * TODO: Navigate to confirmation screen on success
   */
  const handleSubmit = () => {
    // TODO: Validate form data
    // TODO: Save to Firestore coaches collection
    alert("Coach sign-up submitted!");
    console.log(form);
  };

  /**
   * Render: Coach registration form
   *
   * Layout:
   * - Whistle icon (brand identity for coaches)
   * - Title and subtitle
   * - Form inputs: name, email, phone, bio
   * - Submit button
   */
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.card}>
        {/* Whistle Icon - Coach branding */}
        <Icon name="whistle" size={64} color="#468189" style={styles.icon} />

        <Text style={styles.title}>Sign Up as a Coach</Text>
        <Text style={styles.subtitle}>
          Help athletes reach their goals by joining TrackPeloton as a certified
          coach.
        </Text>

        {/* Full Name Input */}
        <TextInput
          style={styles.input}
          placeholder="Full Name"
          value={form.name}
          onChangeText={(v) => handleChange("name", v)}
          placeholderTextColor="#888"
        />

        {/* Email Input */}
        <TextInput
          style={styles.input}
          placeholder="Email"
          value={form.email}
          onChangeText={(v) => handleChange("email", v)}
          keyboardType="email-address"
          placeholderTextColor="#888"
        />

        {/* Phone Number Input - TODO: Rename state key to phoneNumber */}
        <TextInput
          style={styles.input}
          placeholder="Phone Number"
          value={form.experience}
          onChangeText={(v) => handleChange("experience", v)}
          keyboardType="numeric"
          placeholderTextColor="#888"
        />

        {/* Bio Input - Multiline */}
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Short Bio"
          value={form.bio}
          onChangeText={(v) => handleChange("bio", v)}
          multiline
          numberOfLines={4}
          placeholderTextColor="#888"
        />

        {/* Submit Button */}
        <TouchableOpacity style={styles.button} onPress={handleSubmit}>
          <Text style={styles.buttonText}>Submit Application</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: "#F8F9FA",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  card: {
    backgroundColor: "#FFFFFF",
    width: "90%",
    borderRadius: 16,
    padding: 25,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  icon: {
    marginBottom: 10,
  },
  title: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#000",
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 14,
    color: "#777",
    textAlign: "center",
    marginBottom: 20,
  },
  input: {
    backgroundColor: "#F1F3F4",
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    fontSize: 16,
    color: "#000",
    width: "100%",
  },
  textArea: {
    height: 100,
    textAlignVertical: "top",
  },
  button: {
    backgroundColor: "#468189",
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 40,
    marginTop: 10,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 5,
    elevation: 3,
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
});
