import { createContext, PropsWithChildren, useContext, useEffect, useMemo, useState } from "react";
import { User, onAuthStateChanged } from "firebase/auth";
import { onValue, ref } from "firebase/database";

import { auth, database } from "@/components/db/realtimedatabase";
import type { AccountType } from "@/components/db/hotelRepository";

type AuthContextValue = {
  isLoading: boolean;
  user: User | null;
  accountType: AccountType | null;
  authError: string | null;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<User | null>(null);
  const [accountType, setAccountType] = useState<AccountType | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const authError = !auth || typeof onAuthStateChanged !== "function"
    ? "Firebase Authentication n’a pas pu démarrer. Vérifiez la configuration Firebase et redémarrez l’application."
    : null;

  useEffect(() => {
    let unsubscribeProfile = () => {};
    const unsubscribeAuth = onAuthStateChanged(auth, (nextUser) => {
      unsubscribeProfile();
      setUser(nextUser);
      setAccountType(null);
      if (!nextUser) {
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      unsubscribeProfile = onValue(ref(database, `users/${nextUser.uid}/profile/accountType`), (snapshot) => {
        setAccountType(snapshot.val() === "hotelier" ? "hotelier" : "client");
        setIsLoading(false);
      }, () => {
        setAccountType("client");
        setIsLoading(false);
      });
    });

    return () => {
      unsubscribeAuth();
      unsubscribeProfile();
    };
  }, []);

  const value = useMemo(() => ({ isLoading, user, accountType, authError }), [isLoading, user, accountType, authError]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth doit être utilisé dans AuthProvider.");
  }

  return context;
}
