import { GoogleAuthProvider, User, linkWithPopup, signInWithPopup } from "firebase/auth";

import { auth } from "@/components/db/realtimedatabase";

export async function signInWithGoogleAccount(): Promise<User> {
  const provider = new GoogleAuthProvider();

  if (auth.currentUser?.isAnonymous) {
    return (await linkWithPopup(auth.currentUser, provider)).user;
  }

  return (await signInWithPopup(auth, provider)).user;
}
