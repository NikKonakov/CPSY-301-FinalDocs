/**
 * @fileoverview Sign Up as Coach - Athlete-to-coach registration screen
 *
 * Features:
 * TODO: Integrate with Firestore to save coach applications
 * - Form validation (required fields, email/phone format)
 * - Toast notifications for success/error
 * - Loading states during submission
 * - Photo upload capability
 * - Proper field naming (phoneNumber)
 * - Auto-navigation on success
 * - Local state management (no Firebase for now)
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
  Alert,
  ActivityIndicator,
  Image,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { useNavigation } from "@react-navigation/native";

/**
 * Form validation helper functions
 */
const validators = {
  email: (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),
  phone: (phone: string) => /^\+?[\d\s\-()]{10,}$/.test(phone),
  required: (value: string) => value.trim().length > 0,
  minLength: (value: string, min: number) => value.trim().length >= min,
};

export default function SignUpAsCoach() {
  const navigation = useNavigation();

  const [form, setForm] = useState({
    name: "",
    email: "",
    phoneNumber: "",
    bio: "",
    photoUri: null as string | null,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);

  /**
   * handleChange - Updates form field and clears its error
   */
  const handleChange = (key: string, value: string) => {
    setForm({ ...form, [key]: value });
    if (errors[key]) {
      setErrors({ ...errors, [key]: "" });
    }
  };

  /**
   * validateForm - Validates all form fields
   * @returns {boolean} True if form is valid
   */
  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!validators.required(form.name)) {
      newErrors.name = "Full name is required";
    }

    if (!validators.required(form.email)) {
      newErrors.email = "Email is required";
    } else if (!validators.email(form.email)) {
      newErrors.email = "Please enter a valid email address";
    }

    if (!validators.required(form.phoneNumber)) {
      newErrors.phoneNumber = "Phone number is required";
    } else if (!validators.phone(form.phoneNumber)) {
      newErrors.phoneNumber = "Please enter a valid phone number";
    }

    if (!validators.required(form.bio)) {
      newErrors.bio = "Bio is required";
    } else if (!validators.minLength(form.bio, 50)) {
      newErrors.bio = "Bio must be at least 50 characters";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  /**
   * pickImage - Opens image picker for profile photo
   */
  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled) {
        setForm({ ...form, photoUri: result.assets[0].uri });
      }
    } catch (error) {
      Alert.alert("Error", "Failed to pick image");
    }
  };

  /**
   * showToast - Shows success/error notification
   */
  const showToast = (type: "success" | "error", message: string) => {
    Alert.alert(
      type === "success" ? "Success! 🎉" : "Error",
      message,
      [{ text: "OK" }]
    );
  };

  /**
   * handleSubmit - Submits coach application
   */
  const handleSubmit = async () => {
    // Validate form
    if (!validateForm()) {
      showToast("error", "Please fix the errors in the form");
      return;
    }

    setIsLoading(true);

    try {
      // Simulate API call delay
      await new Promise((resolve) => setTimeout(resolve, 1500));

      // Create application object
      const coachApplication = {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        phoneNumber: form.phoneNumber.trim(),
        bio: form.bio.trim(),
        photoUri: form.photoUri,
        status: "pending",
        submittedAt: new Date().toISOString(),
      };

      // Log to console (replace with actual API call later)
      console.log("Coach Application Submitted:", coachApplication);

      // Show success message
      showToast(
        "success",
        "Application submitted successfully! We'll review it soon and get back to you."
      );

      // Reset form
      setForm({
        name: "",
        email: "",
        phoneNumber: "",
        bio: "",
        photoUri: null,
      });

      // Navigate back after a short delay
      setTimeout(() => {
        navigation.goBack();
      }, 2000);
    } catch (error) {
      console.error("Submission error:", error);
      showToast("error", "Failed to submit application. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.card}>
        {/* Whistle Icon */}
        <Icon name="whistle" size={64} color="#468189" style={styles.icon} />

        <Text style={styles.title}>Sign Up as a Coach</Text>
        <Text style={styles.subtitle}>
          Help athletes reach their goals by joining TrackPeloton as a certified
          coach.
        </Text>

        {/* Photo Upload */}
        <TouchableOpacity
          style={styles.photoButton}
          onPress={pickImage}
          disabled={isLoading}
        >
          {form.photoUri ? (
            <Image source={{ uri: form.photoUri }} style={styles.photo} />
          ) : (
            <View style={styles.photoPlaceholder}>
              <Icon name="camera-plus" size={32} color="#468189" />
              <Text style={styles.photoText}>Add Photo</Text>
            </View>
          )}
        </TouchableOpacity>

        {/* Full Name Input */}
        <TextInput
          style={[styles.input, errors.name && styles.inputError]}
          placeholder="Full Name *"
          value={form.name}
          onChangeText={(v) => handleChange("name", v)}
          placeholderTextColor="#888"
          editable={!isLoading}
        />
        {errors.name && <Text style={styles.errorText}>{errors.name}</Text>}

        {/* Email Input */}
        <TextInput
          style={[styles.input, errors.email && styles.inputError]}
          placeholder="Email *"
          value={form.email}
          onChangeText={(v) => handleChange("email", v)}
          keyboardType="email-address"
          autoCapitalize="none"
          placeholderTextColor="#888"
          editable={!isLoading}
        />
        {errors.email && <Text style={styles.errorText}>{errors.email}</Text>}

        {/* Phone Number Input */}
        <TextInput
          style={[styles.input, errors.phoneNumber && styles.inputError]}
          placeholder="Phone Number *"
          value={form.phoneNumber}
          onChangeText={(v) => handleChange("phoneNumber", v)}
          keyboardType="phone-pad"
          placeholderTextColor="#888"
          editable={!isLoading}
        />
        {errors.phoneNumber && (
          <Text style={styles.errorText}>{errors.phoneNumber}</Text>
        )}

        {/* Bio Input */}
        <TextInput
          style={[styles.input, styles.textArea, errors.bio && styles.inputError]}
          placeholder="Short Bio (minimum 50 characters) *"
          value={form.bio}
          onChangeText={(v) => handleChange("bio", v)}
          multiline
          numberOfLines={4}
          placeholderTextColor="#888"
          editable={!isLoading}
        />
        {errors.bio && <Text style={styles.errorText}>{errors.bio}</Text>}
        <Text style={styles.charCount}>{form.bio.length} characters</Text>

        {/* Submit Button */}
        <TouchableOpacity
          style={[styles.button, isLoading && styles.buttonDisabled]}
          onPress={handleSubmit}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Submit Application</Text>
          )}
        </TouchableOpacity>

        <Text style={styles.requiredNote}>* Required fields</Text>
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
  photoButton: {
    marginBottom: 20,
  },
  photoPlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "#F1F3F4",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#468189",
    borderStyle: "dashed",
  },
  photo: {
    width: 120,
    height: 120,
    borderRadius: 60,
  },
  photoText: {
    marginTop: 8,
    color: "#468189",
    fontSize: 14,
    fontWeight: "600",
  },
  input: {
    backgroundColor: "#F1F3F4",
    borderRadius: 12,
    padding: 12,
    marginBottom: 4,
    fontSize: 16,
    color: "#000",
    width: "100%",
    borderWidth: 1,
    borderColor: "transparent",
  },
  inputError: {
    borderColor: "#E74C3C",
  },
  textArea: {
    height: 100,
    textAlignVertical: "top",
  },
  errorText: {
    color: "#E74C3C",
    fontSize: 12,
    alignSelf: "flex-start",
    marginBottom: 8,
    marginLeft: 4,
  },
  charCount: {
    alignSelf: "flex-end",
    fontSize: 12,
    color: "#888",
    marginBottom: 8,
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
    minWidth: 200,
  },
  buttonDisabled: {
    backgroundColor: "#A0A0A0",
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    textAlign: "center",
  },
  requiredNote: {
    marginTop: 12,
    fontSize: 12,
    color: "#888",
    fontStyle: "italic",
  },
});