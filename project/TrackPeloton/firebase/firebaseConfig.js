// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  // apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  // authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  // projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  // storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  // messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  // appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
  // measurementId: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID,
  apiKey: "AIzaSyCHBcPrefF6YwzCNb3jTRZEx_Jw7CxRng4",

  authDomain: "cpsy-301-final.firebaseapp.com",

  projectId: "cpsy-301-final",

  storageBucket: "cpsy-301-final.firebasestorage.app",

  messagingSenderId: "617316909330",

  appId: "1:617316909330:web:d6bf2e9cf68057a297b3cb",

  measurementId: "G-R0Y9QT59JE",
};

// Initialize Firebase
export const APP = initializeApp(firebaseConfig);
