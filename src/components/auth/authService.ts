import {
  EmailAuthProvider,
  User,
  createUserWithEmailAndPassword,
  linkWithCredential,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
} from "firebase/auth";

import { auth } from "@/components/db/realtimedatabase";
import { signInWithGoogleAccount } from "./googleAuth";

export async function signInWithEmail(email: string, password: string): Promise<User> {
  return (await signInWithEmailAndPassword(auth, email.trim(), password)).user;
}

export async function sendResetLink(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function registerWithEmail(email: string, password: string): Promise<User> {
  const credential = EmailAuthProvider.credential(email.trim(), password);

  if (auth.currentUser?.isAnonymous) {
    return (await linkWithCredential(auth.currentUser, credential)).user;
  }

  return (await createUserWithEmailAndPassword(auth, email.trim(), password)).user;
}

export async function signInWithGoogle(): Promise<User | null> {
  return signInWithGoogleAccount();
}

export function signOutCurrentUser(): Promise<void> {
  return signOut(auth);
}
