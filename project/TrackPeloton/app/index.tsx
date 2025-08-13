import { Text, View, StyleSheet, TouchableOpacity } from "react-native";
import React, { Component, use } from "react";
import { getAuth, GoogleAuthProvider, signInWithCredential } from "firebase/auth";
import { APP } from "../firebase/firebaseConfig";
import * as WebBrowser from "expo-web-browser";
import {
  GoogleSignin,
  GoogleSigninButton,
  isErrorWithCode,
  isSuccessResponse,
  statusCodes,
} from '@react-native-google-signin/google-signin';

WebBrowser.maybeCompleteAuthSession();

const auth = getAuth(APP);
const authProvider = new GoogleAuthProvider();

//TODO: Change .env variables, current ones are compromised.

//TODO: Create on next stages backend to store API keys

GoogleSignin.configure({
  webClientId: "43200367894-np93n4o4muur3lgtt70kat994seipf0i.apps.googleusercontent.com", // client ID of type WEB for your server. Required to get the `idToken` on the user object, and for offline access.
  scopes: ['https://www.googleapis.com/auth/drive.readonly'], // what API you want to access on behalf of the user, default is email and profile
  offlineAccess: true, // if you want to access Google API on behalf of the user FROM YOUR SERVER
  hostedDomain: '', // specifies a hosted domain restriction
  forceCodeForRefreshToken: false, // [Android] related to `serverAuthCode`, read the docs link below *.
  accountName: '', // [Android] specifies an account name on the device that should be used
  iosClientId: "43200367894-ttrgq867kobkkguf2j60kmg98ted1ehp.apps.googleusercontent.com ", // [iOS] if you want to specify the client ID of type iOS (otherwise, it is taken from GoogleService-Info.plist)
  googleServicePlistPath: '', // [iOS] if you renamed your GoogleService-Info file, new name here, e.g. "GoogleService-Info-Staging"
  openIdRealm: '', // [iOS] The OpenID2 realm of the home web server. This allows Google to include the user's OpenID Identifier in the OpenID Connect ID token.
  profileImageSize: 120, // [iOS] The desired height (and width) of the profile image. Defaults to 120px
});
const handleGoogleSignIn = async () => {
  try{
    await GoogleSignin.hasPlayServices();
    const response = await GoogleSignin.signIn();
    if (isSuccessResponse(response)){
      console.log(response)
      //Implement Save state here!
    } else {
      //Implement user's login denial procedure
    }
  }catch(error){
    console.error('RN_LOGIN_ERROR', error)
    if (isErrorWithCode(error)) {
      switch (error.code) {
        case statusCodes.IN_PROGRESS:
          // operation (eg. sign in) already in progress
          break;
        case statusCodes.PLAY_SERVICES_NOT_AVAILABLE:
          // Android only, play services not available or outdated
          break;
        default:
        // some other error happened
      }
    } else {
      // an error that's not related to google sign in occurred
    }
  }
};
export default function LoginPage() {
  return (
    <View style={styles.background}>
      <View style={styles.loginBox}>
        <Text style={styles.loginText}>Login With Google</Text>
        <Text style={styles.line}></Text>
        <TouchableOpacity onPress={handleGoogleSignIn}>
          <GoogleSigninButton/>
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
    borderWidth: 1,
    borderRadius: 30,
    margin: 5,
  },
});
