import { useEffect, useState } from "react";
import { Alert, SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";

import { signOutCurrentUser } from "@/components/auth/authService";
import { useAuth } from "@/components/auth/AuthProvider";
import { MemberProfile, subscribeToMemberProfile } from "@/components/db/hotelRepository";

const clientRows = [
  { label: "Informations personnelles", action: "personal" },
  { label: "Changer le mot de passe", action: "security" },
  { label: "Préférences de séjour", action: "stay" },
  { label: "Moyens de paiement", action: "payment" },
  { label: "Notifications", action: "notifications" },
  { label: "Aide & assistance", action: "help" },
];
const hotelierRows = [
  { label: "Informations de l’établissement", action: "hotel" },
  { label: "Coordonnées", action: "hotel" },
  { label: "Notifications", action: "notifications" },
  { label: "Aide & assistance", action: "help" },
];

export default function Profile() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [profile, setProfile] = useState<MemberProfile | null>(null);

  useEffect(() => {
    return subscribeToMemberProfile(setProfile, () => {
      Alert.alert("Profil indisponible", "Impossible de charger vos informations pour le moment.");
    });
  }, [user?.uid]);

  const displayName = profile?.displayName || user?.displayName || "Chargement…";
  const initials = displayName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toLocaleUpperCase()).join("");
  const formattedPoints = (profile?.reservePoints ?? 0).toLocaleString("fr-FR");
  const pointsUntilReward = Math.max(0, 3000 - (profile?.reservePoints ?? 0));
  const isHotelier = profile?.accountType === "hotelier";
  const rows = isHotelier ? hotelierRows : clientRows;

  function openAction(action: string) {
    if (action === "hotel") { router.push("/(tabs)/cards"); return; }
    if (action === "payment") { Alert.alert("Moyens de paiement", "L’ajout sécurisé de cartes sera disponible lors de l’intégration du prestataire de paiement."); return; }
    router.push({ pathname: "/(tabs)/profile-settings", params: { type: action } });
  }

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={[s.content, { paddingBottom: 96 + insets.bottom }]}>
        <Text style={s.kicker}>ESPACE MEMBRE</Text>
        <Text style={s.title}>Mon profil</Text>
        <View style={s.profile}>
          <View style={s.avatar}><Text style={s.initials}>{initials || "M"}</Text></View>
          <View>
            <Text style={s.name}>{displayName}</Text>
            <Text style={s.level}>{profile?.membershipLevel || "MEMBRE"}</Text>
            {isHotelier && <Text style={s.muted}>{profile?.hotelName || "Nom de l’hôtel à compléter"}</Text>}
            <Text style={s.muted}>{user?.email || ""}</Text>
          </View>
        </View>
        {!isHotelier && <View style={s.points}>
          <Text style={s.pointsLabel}>VOS PRIVILÈGES</Text>
          <Text style={s.pointsValue}>{formattedPoints} <Text style={s.pointsUnit}>points réserve</Text></Text>
          <Text style={s.muted}>{pointsUntilReward} points avant votre prochaine attention.</Text>
        </View>}
        <Text style={s.section}>{isHotelier ? "Mon établissement" : "Mon compte"}</Text>
        <View style={s.menu}>{rows.map((row) => <TouchableOpacity accessibilityRole="button" key={row.action + row.label} onPress={() => openAction(row.action)} style={s.row}><Text style={s.rowText}>{row.label}</Text><Text style={s.chevron}>›</Text></TouchableOpacity>)}</View>
        <TouchableOpacity onPress={() => void signOutCurrentUser().catch(() => Alert.alert("Déconnexion impossible", "Veuillez réessayer."))} style={s.logout}>
          <Text style={s.logoutText}>SE DÉCONNECTER</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({ safe: { flex: 1, backgroundColor: "#110e11" }, content: { padding: 22 }, kicker: { color: "#c8a36f", fontSize: 10, letterSpacing: 1.8, marginTop: 14 }, title: { color: "#f0dfcc", fontFamily: "serif", fontSize: 35, marginTop: 6, marginBottom: 24 }, profile: { flexDirection: "row", alignItems: "center", gap: 15, paddingVertical: 20, borderTopWidth: 1, borderBottomWidth: 1, borderColor: "#493936" }, avatar: { width: 55, height: 55, borderRadius: 28, borderWidth: 1, borderColor: "#c8a36f", alignItems: "center", justifyContent: "center" }, initials: { color: "#dec18e", fontFamily: "serif", fontSize: 20 }, name: { color: "#e7d8c9", fontFamily: "serif", fontSize: 21 }, level: { color: "#c8a36f", fontSize: 9, letterSpacing: 1.3, marginTop: 5 }, points: { backgroundColor: "#1b1518", marginTop: 22, padding: 18, borderWidth: 1, borderColor: "#554039" }, pointsLabel: { color: "#c8a36f", fontSize: 9, letterSpacing: 1.5 }, pointsValue: { color: "#f0dfcc", fontFamily: "serif", fontSize: 29, marginTop: 7 }, pointsUnit: { fontSize: 15, color: "#d1c0af" }, muted: { color: "#998b83", fontSize: 11, lineHeight: 17, marginTop: 5 }, section: { color: "#ead9c6", fontFamily: "serif", fontSize: 22, marginTop: 33, marginBottom: 13 }, menu: { borderTopWidth: 1, borderColor: "#392d2d" }, row: { height: 57, borderBottomWidth: 1, borderColor: "#392d2d", flexDirection: "row", alignItems: "center", justifyContent: "space-between" }, rowText: { color: "#ded0c1", fontSize: 14 }, chevron: { color: "#c8a36f", fontSize: 25 }, logout: { alignItems: "center", paddingVertical: 17, marginTop: 28 }, logoutText: { color: "#b48a78", fontSize: 10, letterSpacing: 1.3 } });
