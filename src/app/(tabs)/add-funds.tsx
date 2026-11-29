import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams } from "expo-router";
import HotelierWorkspace from "@/components/HotelierWorkspace";
import { useAuth } from "@/components/auth/AuthProvider";
import { createReservation, HotelRoom, HotelSummary, subscribeToHotelRooms, subscribeToPublicHotels } from "@/components/db/hotelRepository";

export default function Book() {
  const { accountType } = useAuth(); const insets = useSafeAreaInsets(); const params = useLocalSearchParams<{ hotelId?: string }>();
  const [hotels, setHotels] = useState<HotelSummary[]>([]); const [hotelId, setHotelId] = useState(params.hotelId || ""); const [rooms, setRooms] = useState<HotelRoom[]>([]); const [roomId, setRoomId] = useState("");
  const [checkIn, setCheckIn] = useState(""); const [checkOut, setCheckOut] = useState(""); const [guests, setGuests] = useState("2"); const [quantity, setQuantity] = useState("1"); const [specialRequest, setSpecialRequest] = useState(""); const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState(""); const [maxPrice, setMaxPrice] = useState(""); const [minStars, setMinStars] = useState("");
  useEffect(() => subscribeToPublicHotels((items) => { setHotels(items); setHotelId((current) => current || items[0]?.id || ""); }), []);
  useEffect(() => { if (!hotelId) return; return subscribeToHotelRooms(hotelId, (items) => { const active = items.filter((room) => room.active); setRooms(active); setRoomId((current) => active.some((room) => room.id === current) ? current : active[0]?.id || ""); }); }, [hotelId]);
  const hotel = hotels.find((item) => item.id === hotelId);
  const visibleHotels = hotels.filter((item) => `${item.name} ${item.city} ${item.country}`.toLowerCase().includes(search.toLowerCase()) && (!minStars || (item.stars || 0) >= Number(minStars)));
  const visibleRooms = rooms.filter((room) => !maxPrice || room.pricePerNight <= Number(maxPrice));
  const selected = rooms.find((room) => room.id === roomId);
  const nights = useMemo(() => checkIn && checkOut && checkOut > checkIn ? Math.round((new Date(`${checkOut}T00:00:00`).getTime() - new Date(`${checkIn}T00:00:00`).getTime()) / 86400000) : 0, [checkIn, checkOut]);
  const total = (selected?.pricePerNight || 0) * nights * Math.max(1, Number(quantity) || 1);
  if (accountType === "hotelier") return <HotelierWorkspace section="rooms" />;
  async function submit() {
    if (!hotelId || !selected) { Alert.alert("Aucun séjour disponible", "Choisissez un établissement avec des chambres actives."); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(checkIn) || !/^\d{4}-\d{2}-\d{2}$/.test(checkOut) || checkOut <= checkIn) { Alert.alert("Dates à vérifier", "Utilisez AAAA-MM-JJ et choisissez un départ après l’arrivée."); return; }
    const guestCount = Number(guests); const roomCount = Number(quantity);
    if (guestCount < 1 || guestCount > selected.capacity * roomCount || roomCount < 1 || roomCount > selected.quantity) { Alert.alert("Capacité dépassée", "Ajustez le nombre de voyageurs ou de chambres disponibles."); return; }
    setSubmitting(true);
    try { await createReservation({ room: selected.name, roomId: selected.id, hotelId, checkIn, checkOut, guests: guestCount, rooms: roomCount, totalPrice: total, specialRequest: specialRequest.trim() || undefined }); Alert.alert("Demande enregistrée", `${hotel?.name || "L’établissement"} · ${total.toLocaleString("fr-FR")} €`); setSpecialRequest(""); }
    catch (error) { Alert.alert("Envoi impossible", error instanceof Error ? error.message : "Vérifiez votre connexion."); } finally { setSubmitting(false); }
  }
  return <SafeAreaView style={s.safe}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[s.content, { paddingBottom: 100 + insets.bottom }]}>
    <Text style={s.kicker}>SÉLECTION POUR VOTRE SÉJOUR</Text><Text style={s.title}>Trouver un hôtel</Text>
    <TextInput value={search} onChangeText={setSearch} placeholder="Ville ou nom d’hôtel" placeholderTextColor="#786c66" style={s.input} />
    <View style={s.row}><TextInput value={minStars} onChangeText={setMinStars} placeholder="Étoiles min." keyboardType="number-pad" placeholderTextColor="#786c66" style={[s.input, s.half]} /><TextInput value={maxPrice} onChangeText={setMaxPrice} placeholder="Prix max / nuit" keyboardType="decimal-pad" placeholderTextColor="#786c66" style={[s.input, s.half]} /></View>
    <Text style={s.label}>ÉTABLISSEMENTS</Text>
    {hotels.length === 0 ? <View style={s.panel}><ActivityIndicator color="#c8a36f" /><Text style={s.muted}>Aucun établissement publié pour le moment.</Text></View> : visibleHotels.map((item) => <TouchableOpacity key={item.id} onPress={() => setHotelId(item.id)} style={[s.option, hotelId === item.id && s.selected]}><View style={{ flex: 1 }}><Text style={s.optionTitle}>{item.name}</Text><Text style={s.muted}>{[item.city, item.country].filter(Boolean).join(", ")}{item.stars ? ` · ${"★".repeat(item.stars)}` : ""}</Text></View><Text style={s.radio}>{hotelId === item.id ? "●" : "○"}</Text></TouchableOpacity>)}
    {hotelId ? <><Text style={s.label}>CHAMBRES À {hotel?.name?.toLocaleUpperCase()}</Text>{visibleRooms.map((room) => <TouchableOpacity key={room.id} onPress={() => setRoomId(room.id)} style={[s.option, roomId === room.id && s.selected]}><View style={{ flex: 1 }}><Text style={s.optionTitle}>{room.name}</Text><Text style={s.muted}>{room.description || `${room.capacity} voyageurs · ${room.quantity} disponible(s)`}</Text></View><Text style={s.price}>{room.pricePerNight.toLocaleString("fr-FR")} € / nuit</Text></TouchableOpacity>)}{rooms.length === 0 && <Text style={s.muted}>Aucune chambre active.</Text>}</> : null}
    <View style={s.panel}><Field label="ARRIVÉE (AAAA-MM-JJ)" value={checkIn} onChangeText={setCheckIn} placeholder="2026-11-14" /><Field label="DÉPART (AAAA-MM-JJ)" value={checkOut} onChangeText={setCheckOut} placeholder="2026-11-17" /><Field label="VOYAGEURS" value={guests} onChangeText={setGuests} keyboardType="number-pad" /><Field label="CHAMBRES" value={quantity} onChangeText={setQuantity} keyboardType="number-pad" />{nights > 0 && <Text style={s.total}>{nights} nuit(s) · Total estimé {total.toLocaleString("fr-FR")} €</Text>}</View>
    <Text style={s.label}>DEMANDE SPÉCIALE</Text><TextInput multiline value={specialRequest} onChangeText={setSpecialRequest} placeholder="Anniversaire, transfert, allergies…" placeholderTextColor="#786c66" style={s.input} />
    <TouchableOpacity disabled={submitting || !selected} onPress={() => void submit()} style={[s.button, (submitting || !selected) && { opacity: 0.55 }]}><Text style={s.buttonText}>{submitting ? "ENVOI…" : "CONFIRMER MA DEMANDE"}</Text></TouchableOpacity>
  </ScrollView></SafeAreaView>;
}
function Field(props: { label: string; value: string; onChangeText: (value: string) => void; placeholder?: string; keyboardType?: "number-pad" }) { return <View style={{ marginTop: 14 }}><Text style={s.label}>{props.label}</Text><TextInput value={props.value} onChangeText={props.onChangeText} placeholder={props.placeholder} placeholderTextColor="#786c66" keyboardType={props.keyboardType} style={s.input} /></View>; }
const s = StyleSheet.create({ safe: { flex: 1, backgroundColor: "#110e11" }, content: { padding: 22 }, kicker: { color: "#c8a36f", fontSize: 10, letterSpacing: 1.8, marginTop: 14 }, title: { color: "#f0dfcc", fontFamily: "serif", fontSize: 35, marginTop: 6, marginBottom: 22 }, label: { color: "#c9a772", fontSize: 9, letterSpacing: 1.5, marginTop: 18, marginBottom: 8 }, option: { borderWidth: 1, borderColor: "#493936", padding: 14, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 9, backgroundColor: "#181316" }, selected: { borderColor: "#c5a06b", backgroundColor: "#241b1c" }, optionTitle: { color: "#e8d9ca", fontFamily: "serif", fontSize: 16 }, radio: { color: "#d2ad72", fontSize: 18 }, price: { color: "#d2ad72", fontSize: 12 }, muted: { color: "#9e9087", fontSize: 11, lineHeight: 17, marginTop: 5 }, panel: { backgroundColor: "#1b1518", borderWidth: 1, borderColor: "#554039", padding: 16, marginTop: 15 }, input: { minHeight: 45, borderWidth: 1, borderColor: "#493936", color: "#e4d5c7", padding: 12, backgroundColor: "#181316", marginTop: 5 }, row: { flexDirection: "row", gap: 8 }, half: { flex: 1 }, total: { color: "#e8c787", marginTop: 16, fontSize: 14 }, button: { backgroundColor: "#9d6b35", alignItems: "center", paddingVertical: 15, marginTop: 17 }, buttonText: { color: "#fff4e2", fontSize: 10, letterSpacing: 1.2 } });
