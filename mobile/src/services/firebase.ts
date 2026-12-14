import AsyncStorage from "@react-native-async-storage/async-storage";
import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import {
  getAuth,
  getReactNativePersistence,
  initializeAuth,
  type Auth,
} from "firebase/auth";
import {
  getFirestore,
  initializeFirestore,
  type Firestore,
} from "firebase/firestore";
import { Platform } from "react-native";

const envValues = {
  EXPO_PUBLIC_FIREBASE_API_KEY: process.env.EXPO_PUBLIC_FIREBASE_API_KEY?.trim(),
  EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN:
    process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim(),
  EXPO_PUBLIC_FIREBASE_PROJECT_ID:
    process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID?.trim(),
  EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET:
    process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim(),
  EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID:
    process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID?.trim(),
  EXPO_PUBLIC_FIREBASE_APP_ID: process.env.EXPO_PUBLIC_FIREBASE_APP_ID?.trim(),
};

const missingKeys = Object.entries(envValues)
  .filter(([, value]) => !value)
  .map(([key]) => key);

if (missingKeys.length > 0) {
  const message = `Missing Firebase environment variables: ${missingKeys.join(
    ", ",
  )}. Check mobile/.env and restart Expo with -c.`;
  console.error(`[Phonix Firebase] ${message}`);
  throw new Error(message);
}

const firebaseConfig = {
  apiKey: envValues.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: envValues.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: envValues.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: envValues.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: envValues.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: envValues.EXPO_PUBLIC_FIREBASE_APP_ID,
};

const app: FirebaseApp =
  getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

let auth: Auth;

if (Platform.OS === "web") {
  auth = getAuth(app);
} else {
  try {
    auth = initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
  } catch {
    auth = getAuth(app);
  }
}

let db: Firestore;

if (Platform.OS === "web") {
  db = getFirestore(app);
} else {
  try {
    db = initializeFirestore(app, {
      experimentalForceLongPolling: true,
    });
  } catch {
    db = getFirestore(app);
  }
}

export { app, auth, db };
