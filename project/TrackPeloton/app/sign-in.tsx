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
import {
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

// Complete any pending authentication sessions from WebBrowser
WebBrowser.maybeCompleteAuthSession();

const PRIMARY_COLOR = "#468189";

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

      {/* ---- Top Teal Strip ---- */}
      <View style={styles.topStrip} />

      {/* ---- Middle White Area (Logo + Name Only) ---- */}
      <View style={styles.middleWhiteArea}>
        <Image
          source={require("../assets/images/small_logo.png")}
          style={styles.logo}
          resizeMode="contain"
        />
        <Text style={styles.appName}>TrackPeloton</Text>
      </View>

      {/* ---- Bottom Teal Section (Login Button) ---- */}
      <View style={styles.bottomSection}>
        <Text style={styles.subtitle}>Sign in to continue</Text>

        <TouchableOpacity onPress={signIn}>
          <GoogleSigninButton style={styles.googleButton} />
        </TouchableOpacity>

        <Text style={styles.footerText}>Secure Google authentication</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: PRIMARY_COLOR,
  },

  /* ---------- Top Teal Strip ---------- */
  topStrip: {
    flex: 0.7,
    backgroundColor: PRIMARY_COLOR,
  },

  /* ---------- White Center Area ---------- */
  middleWhiteArea: {
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    height: 150,
  
  },
  logo: {
    width: 100,
    height: 100,
  },
  appName: {
    fontSize: 30,
    fontWeight: "800",
    color: PRIMARY_COLOR,
    letterSpacing: 1,
    marginBottom: 15,
  },

  /* ---------- Bottom Teal Section ---------- */
  bottomSection: {
    flex: 0.7,
    backgroundColor: PRIMARY_COLOR,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 30,
    alignItems: "center",
    paddingHorizontal: 30,
  },
  subtitle: {
    fontSize: 15,
    fontWeight: "500", 
    color: "#E3F4F4",
    marginBottom: 10,
  },
  googleButton: {
    width: 230,
    height: 50,
  },
  footerText: {
    fontSize: 12,
    color: "#E0F2F2",
    marginTop: 10,
  },
});