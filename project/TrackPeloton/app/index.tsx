import { Text, View, StyleSheet, TouchableOpacity } from "react-native";
import React, { Component, use } from "react";
import {getAuth, GoogleAuthProvider, signInWithPopup} from "firebase/auth";
import { APP } from "../firebase/firebaseConfig"; 


const auth = getAuth(APP);
const provider = new GoogleAuthProvider();
const onPress = () => {
  sig
  signInWithPopup(auth, provider)
    .then((result) => {
      // This gives you a Google Access Token. You can use it to access the Google API.
      const credential = GoogleAuthProvider.credentialFromResult(result);
      const token = credential.accessToken;
      // The signed-in user info.
      const user = result.user;
      console.log("User signed in:", user);
    })
    .catch((error) => {
      // Handle Errors here.
      const errorCode = error.code;
      const errorMessage = error.message;
      // The email of the user's account used.
      const email = error.customData.email;
      // The AuthCredential type that was used.
      const credential = GoogleAuthProvider.credentialFromError(error);
      console.error("Error signing in:", errorCode, errorMessage);
    });
}
export default function LoginPage() {
  return (
    <View style={styles.background}>
      <View style={styles.loginBox}>
        <Text style={styles.loginText}>Login With Google</Text>
        <Text style={styles.line}></Text>
        <TouchableOpacity style={styles.loginButton} onPress={onPress}>Sign In</TouchableOpacity>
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
  line:{
    borderWidth: 1,
    borderRadius: 30,
    margin: 5
  }
});
