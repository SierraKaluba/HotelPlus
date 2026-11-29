import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth, initializeAuth } from "firebase/auth";
import * as FirebaseAuth from "firebase/auth";
import { getDatabase } from "firebase/database";
import { getFirestore } from "firebase/firestore";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
  databaseURL: process.env.EXPO_PUBLIC_FIREBASE_DATABASE_URL,
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const getNativePersistence = (FirebaseAuth as typeof FirebaseAuth & {
  getReactNativePersistence?: (storage: typeof AsyncStorage) => NonNullable<Parameters<typeof initializeAuth>[1]>["persistence"];
}).getReactNativePersistence;

export const auth =
  Platform.OS === "web"
    ? getAuth(app)
    : (() => {
        try {
          if (!getNativePersistence) throw new Error("Firebase Auth React Native persistence is unavailable in this bundle.");
          return initializeAuth(app, {
            persistence: getNativePersistence(AsyncStorage),
          });
        } catch {
          // Fast refresh or another module may have initialized Auth already.
          return getAuth(app);
        }
      })();

export const firestore = getFirestore(app);
export const database = getDatabase(app);
export const realtimeDb = database;
