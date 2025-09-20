import { useSession } from "@/context/ctx";
import { GoogleSigninButton } from "@react-native-google-signin/google-signin";
import * as WebBrowser from "expo-web-browser";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import "@/_utils/global.css";
import { verifyInstallation } from "nativewind";

WebBrowser.maybeCompleteAuthSession();

//TODO: Change .env variables, current ones are compromised.

//TODO: Create on next stages backend to store API keys

export default function LoginPage() {
  const { signIn, session } = useSession();
  verifyInstallation();
  return (
    <View style={styles.background}>
    <Text style={styles.welcomeText}>Welcome</Text>
      <View style={styles.loginBox}>
        <Text style={styles.loginText}>Login With Google</Text>
        <Text style={styles.line}></Text>
        <TouchableOpacity
          onPress={() => {
            signIn();
          }}
        >
          <GoogleSigninButton />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
    backgroundColor: "#f0f0f0", // Light background color
    justifyContent: "center",
    alignItems: "center",
  },
  loginBox: {
    borderColor: "black",
    borderWidth: 1,
    padding: 15,
    borderRadius: 10,
  },
  loginText: {
    textAlign: "center",
    fontSize: 20,
  },
  loginButton: {
    textAlign: "center",
    backgroundColor: "#4285F4",
    color: "white",
    padding: 5,
    borderRadius: 15,
  },
  line: {
    borderBottomColor: "#bbb",
    borderBottomWidth: StyleSheet.hairlineWidth * 5, // thinnest line supported
    marginBottom: 10,
  },
});
