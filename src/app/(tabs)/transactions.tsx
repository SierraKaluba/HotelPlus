import { useEffect, useState } from "react";
import { Alert, SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useAuth } from "@/components/auth/AuthProvider";
import HotelierWorkspace from "@/components/HotelierWorkspace";
import { Reservation, subscribeToReservations } from "@/components/db/hotelRepository";

export default function Agenda() {
  const insets = useSafeAreaInsets(); const { accountType, user } = useAuth(); const [reservations, setReservations] = useState<Reservation[]>([]);
  useEffect(() => subscribeToReservations(setReservations, () => Alert.alert("Réservations indisponibles", "Impossible de charger vos demandes pour le moment.")), [user?.uid]);
  if (accountType === "hotelier") return <HotelierWorkspace section="bookings" />;
  const next = reservations.filter((item) => item.status === "confirmed" && item.checkOut >= new Date().toISOString().slice(0, 10)).sort((a, b) => a.checkIn.localeCompare(b.checkIn))[0];
  return <SafeAreaView style={s.safe}><ScrollView contentContainerStyle={[s.content, { paddingBottom: 100 + insets.bottom }]}>
    <Text style={s.kicker}>VOTRE SÉJOUR, EN TOUTE SIMPLICITÉ</Text><Text style={s.title}>Votre agenda</Text>
    {next ? <View style={s.card}><Text style={s.status}>PROCHAIN SÉJOUR CONFIRMÉ</Text><Text style={s.heading}>{next.room}</Text><Text style={s.date}>{next.checkIn} → {next.checkOut}</Text><Text style={s.muted}>{next.guests} voyageurs · {next.rooms} chambre(s)</Text></View> : null}
    <Text style={s.section}>Suivi des demandes</Text>
    {reservations.length === 0 ? <View style={s.card}><Text style={s.heading}>Aucune demande pour le moment</Text><Text style={s.muted}>Choisissez un établissement pour envoyer votre première demande.</Text><TouchableOpacity onPress={() => router.push("/(tabs)/add-funds")}><Text style={s.link}>DÉCOUVRIR LES HÔTELS  →</Text></TouchableOpacity></View> : reservations.map((item) => <View key={item.id} style={s.card}>
      <View style={s.row}><Text style={s.status}>{item.status === "pending" ? "EN ATTENTE" : item.status === "confirmed" ? "CONFIRMÉE" : item.status === "checked-in" ? "ARRIVÉ" : item.status === "checked-out" ? "TERMINÉE" : "ANNULÉE"}</Text><Text style={s.ref}>#{item.id.slice(-6).toUpperCase()}</Text></View>
      <Text style={s.heading}>{item.room}</Text><Text style={s.date}>{item.checkIn} → {item.checkOut}</Text><Text style={s.muted}>{item.guests} voyageurs · {item.rooms} chambre(s)</Text>
      {item.specialRequest ? <Text style={s.muted}>Votre demande : {item.specialRequest}</Text> : null}
      {item.totalPrice ? <Text style={s.muted}>Total estimé · {item.totalPrice.toLocaleString("fr-FR")} €</Text> : null}<Text style={s.hotel}>{item.status === "pending" ? "L’établissement doit confirmer votre demande." : item.status === "confirmed" ? "Votre séjour est confirmé." : item.status === "cancelled" ? "Cette demande a été annulée." : "Merci d’avoir séjourné chez nous."}</Text>
    </View>)}
  </ScrollView></SafeAreaView>;
}
const s = StyleSheet.create({ safe: { flex: 1, backgroundColor: "#110e11" }, content: { padding: 22 }, kicker: { color: "#c8a36f", fontSize: 10, letterSpacing: 1.5, marginTop: 14 }, title: { color: "#f0dfcc", fontFamily: "serif", fontSize: 35, marginTop: 6, marginBottom: 24 }, section: { color: "#ead9c6", fontFamily: "serif", fontSize: 22, marginVertical: 14 }, card: { borderWidth: 1, borderColor: "#554039", backgroundColor: "#1b1518", padding: 17, marginBottom: 12 }, row: { flexDirection: "row", justifyContent: "space-between" }, status: { color: "#d7b47b", letterSpacing: 1, fontSize: 9 }, ref: { color: "#998b83", fontSize: 9 }, heading: { color: "#f1e2d2", fontFamily: "serif", fontSize: 21, marginTop: 12 }, date: { color: "#ddcdbd", fontSize: 13, marginTop: 7 }, muted: { color: "#9e9087", fontSize: 11, lineHeight: 17, marginTop: 6 }, hotel: { color: "#d7b47b", fontSize: 11, lineHeight: 16, marginTop: 12 }, link: { color: "#d7b47b", fontSize: 10, letterSpacing: 1, marginTop: 15 } });
