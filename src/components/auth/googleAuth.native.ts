import { GoogleAuthProvider, User, linkWithCredential, signInWithCredential } from "firebase/auth";
import Constants from "expo-constants";

import { auth } from "@/components/db/realtimedatabase";

const googleWebClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
let isConfigured = false;

/** Returns null when the user dismisses the Google account picker. */
export async function signInWithGoogleAccount(): Promise<User | null> {
  if (Constants.appOwnership === "expo") {
    throw new Error("Google sign-in requires a HotelPlus development or production build.");
  }

  if (!googleWebClientId) {
    throw new Error("EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID is missing.");
  }

  // Loading this module only after the Expo Go check keeps Expo Go usable.
  const { GoogleSignin, isSuccessResponse } = await import("@react-native-google-signin/google-signin");

  if (!isConfigured) {
    GoogleSignin.configure({ webClientId: googleWebClientId });
    isConfigured = true;
  }

  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const response = await GoogleSignin.signIn();

  if (!isSuccessResponse(response)) {
    return null;
  }

  if (!response.data.idToken) {
    throw new Error("Google did not return an identity token.");
  }

  const credential = GoogleAuthProvider.credential(response.data.idToken);

  if (auth.currentUser?.isAnonymous) {
    return (await linkWithCredential(auth.currentUser, credential)).user;
  }

  return (await signInWithCredential(auth, credential)).user;
}
