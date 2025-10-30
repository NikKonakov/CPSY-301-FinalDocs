/**
 * @file Sign In Page
 * @description Authentication page using Google Sign-In for TrackPeloton
 *
 * Features:
 * - Google OAuth authentication
 * - Responsive card-based UI
 * - WebBrowser session completion handling
 *
 * @module app/sign-in
 */

import { useSession } from "@/context/authContext";
import "@/global.css";
import { GoogleSigninButton } from "@react-native-google-signin/google-signin";
import * as WebBrowser from "expo-web-browser";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

// Complete any pending authentication sessions from WebBrowser
WebBrowser.maybeCompleteAuthSession();

/**
 * Login Page Component
 * Provides Google Sign-In interface for user authentication
 *
 * @returns {JSX.Element} Login page with Google authentication button
 */
export default function LoginPage() {
  const { signIn } = useSession();

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Welcome to TrackPeloton</Text>
        <Text style={styles.subtitle}>Sign In with Google</Text>
        <View style={styles.divider} />
        <TouchableOpacity onPress={signIn} style={styles.signInContainer}>
          <GoogleSigninButton style={styles.googleButton} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8F9FA",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  card: {
    backgroundColor: "#FFFFFF",
    width: "90%",
    borderRadius: 16,
    paddingVertical: 30,
    paddingHorizontal: 20,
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
    marginBottom: 15,
  },
  divider: {
    height: 1,
    backgroundColor: "#E0E0E0",
    width: "80%",
    marginVertical: 10,
  },
  signInContainer: {
    width: "100%",
    alignItems: "center",
    marginTop: 10,
  },
  googleButton: {
    width: 200,
    height: 48,
  },
});
