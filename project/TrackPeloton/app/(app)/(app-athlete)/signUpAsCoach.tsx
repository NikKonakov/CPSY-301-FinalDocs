/**
 * @fileoverview Sign Up as Coach - Athlete-to-coach registration screen
 *
 * Features:
 * ✅ Integrated with Firestore to save coach applications
 * - Form validation (required fields, email/phone format)
 * - Toast notifications for success/error
 * - Loading states during submission
 * - Photo upload capability (local preview)
 * - Proper field naming (phoneNumber)
 * - Auto-navigation on success
 * - Firebase integration for persistent storage
 */

import { useSession } from "@/context/authContext";
import { useTheme } from "@/context/themeContext";
import { addDocument, updateDocument } from "@/firebase/firestoreFunctions";
import { FirebaseAuthUser } from "@/types/authTypes";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import * as ImagePicker from "expo-image-picker";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

/**
 * Type definition for coach applications stored in Firestore
 */
type CoachApplication = {
  athleteId: string; // ID of the athlete applying to be a coach
  name: string;
  email: string;
  phoneNumber: string;
  bio: string;
  photoUri: string | null;
  status: "pending" | "approved" | "rejected";
  submittedAt: string;
};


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
  const { userData } = useSession();

  const [form, setForm] = useState({
    name: "",
    email: "",
    phoneNumber: "",
    bio: "",
    photoUri: null as string | null,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);

  const { theme } = useTheme();
  const isDark = theme === "dark";

  const placeholderColor = isDark ? "#9CA3AF" : "#888";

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
   * handleSubmit - Submits coach application to Firestore and requests role change
   */
  const handleSubmit = async () => {
    // Validate form
    if (!validateForm()) {
      showToast("error", "Please fix the errors in the form");
      return;
    }

    // Ensure user is authenticated
    if (!userData?.id) {
      showToast("error", "You must be signed in to apply as a coach");
      return;
    }

    setIsLoading(true);

    try {
      // Create application object for Firestore (timestamps are auto-added)
      const coachApplication = {
        athleteId: userData.id,
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        phoneNumber: form.phoneNumber.trim(),
        bio: form.bio.trim(),
        photoUri: form.photoUri,
        status: "pending",
        submittedAt: new Date().toISOString(),
      };

      // Add to Firestore collection (isTest=true for logging, autoTimestamp=true)
      const docId = await addDocument(coachApplication as any, "coachApplications", true, true);

      console.log("Coach Application Submitted to Firestore:", docId);

      // Update user document to indicate pending coach application
      // Keep the user as an athlete for now until application is approved
      const updatedUser: Partial<FirebaseAuthUser> & { id: string } = {
        id: userData.id,
        // Additional fields can be added here to track the application
        // The role remains 'athlete' until admin approves the request
      };

      await updateDocument(updatedUser as any, "authUsers", undefined, true);

      console.log("User record updated with coach application reference");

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
      showToast(
        "error",
        "Failed to submit application. Please check your connection and try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ScrollView
      className={`flex-grow p-5 ${
        isDark ? "bg-slate-950" : "bg-gray-50"
      }`}
      contentContainerStyle={{
        justifyContent: "center",
        alignItems: "center",
        paddingTop: 48,
      }}
    >
      <View
        className={`w-[90%] rounded-2xl p-6 items-center shadow-lg ${
          isDark ? "bg-slate-900" : "bg-white"
        }`}
      >
        {/* Whistle Icon */}
        <Icon
          name="whistle"
          size={64}
          color="#468189"
          className="mb-2"
        />

        <Text
          className={`text-2xl font-bold mb-1 ${
            isDark ? "text-slate-50" : "text-black"
          }`}
        >
          Sign Up as a Coach
        </Text>

        <Text
          className={`text-sm text-center mb-5 ${
            isDark ? "text-slate-300" : "text-gray-500"
          }`}
        >
          Help athletes reach their goals by joining TrackPeloton as a certified
          coach.
        </Text>

        {/* Photo Upload */}
        <TouchableOpacity
          className="mb-5"
          onPress={pickImage}
          disabled={isLoading}
        >
          {form.photoUri ? (
            <Image
              source={{ uri: form.photoUri }}
              className="w-[120px] h-[120px] rounded-full"
            />
          ) : (
            <View
              className={`w-[120px] h-[120px] rounded-full justify-center items-center border-2 border-dashed ${
                isDark
                  ? "bg-slate-800 border-[#468189]"
                  : "bg-gray-100 border-[#468189]"
              }`}
            >
              <Icon name="camera-plus" size={32} color="#468189" />
              <Text className="mt-2 text-[#468189] text-sm font-semibold">
                Add Photo
              </Text>
            </View>
          )}
        </TouchableOpacity>

        {/* Full Name Input */}
        <TextInput
          className={`rounded-xl p-3 mb-1 text-base w-full border ${
            isDark ? "bg-slate-900 text-slate-100 border-slate-600"
            : "bg-gray-100 text-black border-transparent"
          } ${errors.name ? "border-red-500" : ""}`}
          placeholder="Full Name *"
          value={form.name}
          onChangeText={(v) => handleChange("name", v)}
          placeholderTextColor={placeholderColor}
          editable={!isLoading}
        />

        {errors.name && (
          <Text className="text-red-500 text-xs self-start mb-2 ml-1">
            {errors.name}
          </Text>
        )}

        {/* Email Input */}
        <TextInput
          className={`rounded-xl p-3 mb-1 text-base w-full border ${
            isDark ? "bg-slate-900 text-slate-100 border-slate-600"
            : "bg-gray-100 text-black border-transparent"
          } ${errors.email ? "border-red-500" : ""}`}
          placeholder="Email *"
          value={form.email}
          onChangeText={(v) => handleChange("email", v)}
          keyboardType="email-address"
          autoCapitalize="none"
          placeholderTextColor={placeholderColor}
          editable={!isLoading}
        />

        {errors.email && (
          <Text className="text-red-500 text-xs self-start mb-2 ml-1">
            {errors.email}
          </Text>
        )}

        {/* Phone Number Input */}
        <TextInput
          className={`rounded-xl p-3 mb-1 text-base w-full border ${
            isDark ? "bg-slate-900 text-slate-100 border-slate-600"
            : "bg-gray-100 text-black border-transparent"
          } ${errors.phoneNumber ? "border-red-500" : ""}`}
          placeholder="Phone Number *"
          value={form.phoneNumber}
          onChangeText={(v) => handleChange("phoneNumber", v)}
          keyboardType="phone-pad"
          placeholderTextColor={placeholderColor}
          editable={!isLoading}
        />

        {errors.phoneNumber && (
          <Text className="text-red-500 text-xs self-start mb-2 ml-1">
            {errors.phoneNumber}
          </Text>
        )}

        {/* Bio Input */}
        <TextInput
          className={`rounded-xl p-3 mb-1 text-base w-full h-24 border ${
            isDark ? "bg-slate-900 text-slate-100 border-slate-600"
            : "bg-gray-100 text-black border-transparent"
          } ${errors.bio ? "border-red-500" : ""}`}
          style={{ textAlignVertical: "top" }}
          placeholder="Short Bio (minimum 50 characters) *"
          value={form.bio}
          onChangeText={(v) => handleChange("bio", v)}
          multiline
          numberOfLines={4}
          placeholderTextColor={placeholderColor}
          editable={!isLoading}
        />

        {errors.bio && (
          <Text className="text-red-500 text-xs self-start mb-2 ml-1">
            {errors.bio}
          </Text>
        )}
        <Text
          className={`self-end text-xs mb-2 ${
            isDark ? "text-slate-400" : "text-gray-500"
          }`}
        >
          {form.bio.length} characters
        </Text>

        {/* Submit Button */}
        <TouchableOpacity
          className={`rounded-xl py-3.5 px-10 mt-2 min-w-[200px] shadow ${
            isLoading ? "bg-gray-400" : "bg-[#468189]"
          }`}
          onPress={handleSubmit}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text className="text-white text-base font-semibold text-center">
              Submit Application
            </Text>
          )}
        </TouchableOpacity>

        <Text
          className={`mt-3 text-xs italic ${
            isDark ? "text-slate-400" : "text-gray-500"
          }`}
        >
          * Required fields
        </Text>
      </View>
    </ScrollView>
  );
}