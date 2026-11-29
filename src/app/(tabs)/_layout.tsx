import { Redirect, Tabs } from "expo-router";

import { useAuth } from "@/components/auth/AuthProvider";
import BottomTabBar from "@/components/BottomTabBar";

export default function TabsLayout() {
  const { isLoading, user, accountType } = useAuth();
  const isHotelier = accountType === "hotelier";

  if (isLoading) return null;
  if (!user) return <Redirect href="/login" />;

  return (
    <Tabs tabBar={(props) => <BottomTabBar {...props} />} screenOptions={{ headerShown: false, tabBarHideOnKeyboard: true }}>
      <Tabs.Screen name="index" options={{ title: isHotelier ? "Tableau" : "Accueil", tabBarLabel: isHotelier ? "Tableau" : "Accueil" }} />
      <Tabs.Screen name="cards" options={{ title: isHotelier ? "Mon hôtel" : "Séjours", tabBarLabel: isHotelier ? "Hôtel" : "Séjours" }} />
      <Tabs.Screen name="add-funds" options={{ title: isHotelier ? "Chambres" : "Réserver", tabBarLabel: isHotelier ? "Chambres" : "Réserver" }} />
      <Tabs.Screen name="transactions" options={{ title: isHotelier ? "Demandes" : "Agenda", tabBarLabel: isHotelier ? "Demandes" : "Agenda" }} />
      <Tabs.Screen name="hotel/[hotelId]" options={{ href: null }} />
      <Tabs.Screen name="profile" options={{ title: "Profil", tabBarLabel: "Profil" }} />
    </Tabs>
  );
}
