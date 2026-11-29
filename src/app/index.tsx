import { Redirect } from "expo-router";

import { useAuth } from "@/components/auth/AuthProvider";

export default function Index() {
  const { isLoading, user } = useAuth();

  if (isLoading) {
    return null;
  }

  return <Redirect href={user ? "/(tabs)" : "/login"} />;
}
