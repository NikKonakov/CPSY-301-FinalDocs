// Import the functions you need from the SDKs you need
import { getApp } from "@react-native-firebase/app";
import { getAuth } from "@react-native-firebase/auth";
import { getFirestore } from "@react-native-firebase/firestore";
import { initializeApp } from "firebase/app";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
export const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

// Initialize Firebase JS
// export const APP = initializeApp(firebaseConfig);

// Initialize Firebase RN
export const FIREBASE_RN_APP = getApp();

// For backwards compatibility with existing code
export const db = getFirestore();
export const auth = getAuth();

// export const collection = _collection;
// export const addDoc = _addDoc;
// export const getDocs = _getDocs;
// export const query = _query;
// export const where = _where;
// export const Timestamp = _Timestamp;
// export const serverTimestamp = _serverTimestamp;
// Initialize Firebase

export default firebaseConfig;
