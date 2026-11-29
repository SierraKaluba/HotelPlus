import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/components/auth/AuthProvider";
import { deleteHotel, deleteHotelRoom, getHotelId, HotelProfile, HotelRoom, Reservation, ReservationStatus, saveHotelProfile, saveHotelRoom, setHotelReservationStatus, subscribeToHotelProfile, subscribeToHotelReservations, subscribeToHotelRooms } from "@/components/db/hotelRepository";

type WorkspaceSection = "dashboard" | "hotel" | "rooms" | "bookings";
const blankHotel: HotelProfile = { name: "", description: "", address: "", city: "", country: "", phone: "", email: "", amenities: [], updatedAt: 0 };
const blankRoom = { name: "", description: "", capacity: 2, quantity: 1, pricePerNight: 0, active: true };
const colors = { gold: "#c8a36f", text: "#f0dfcc", muted: "#aa9c92", panel: "#1b1518", border: "#554039" };

export default function HotelierWorkspace({ section }: { section: WorkspaceSection }) {
  const insets = useSafeAreaInsets(); const { user } = useAuth();
  const [hotel, setHotel] = useState<HotelProfile>(blankHotel); const [rooms, setRooms] = useState<HotelRoom[]>([]); const [bookings, setBookings] = useState<Reservation[]>([]);
  const [hotelId, setHotelId] = useState(""); const [loading, setLoading] = useState(true); const [saving, setSaving] = useState(false);
  const [roomDraft, setRoomDraft] = useState(blankRoom); const [editingRoom, setEditingRoom] = useState<string | undefined>();
  useEffect(() => {
    let stops: (() => void)[] = []; let active = true;
    if (!user) return;
    void getHotelId().then((id) => {
      if (!active) return; setHotelId(id);
      stops = [subscribeToHotelProfile(id, (value) => { setHotel({ ...blankHotel, ...value }); setLoading(false); }, fail), subscribeToHotelRooms(id, setRooms, fail), subscribeToHotelReservations(setBookings, fail)];
    }).catch(fail);
    return () => { active = false; stops.forEach((stop) => stop()); };
  }, [user]);
  function fail(error: Error) { setLoading(false); Alert.alert("Données indisponibles", error.message || "Vérifiez votre connexion et les règles Firebase."); }
  async function persistHotel() {
    setSaving(true); try { await saveHotelProfile(hotel); Alert.alert("Enregistré", "La fiche de votre établissement a été mise à jour."); } catch (error) { fail(error as Error); } finally { setSaving(false); }
  }
  async function persistRoom() {
    setSaving(true); try { await saveHotelRoom(roomDraft, editingRoom); setRoomDraft(blankRoom); setEditingRoom(undefined); Alert.alert("Chambre enregistrée", "Votre offre de séjour est à jour."); } catch (error) { fail(error as Error); } finally { setSaving(false); }
  }
  function edit(room: HotelRoom) { setRoomDraft({ name: room.name, description: room.description, capacity: room.capacity, quantity: room.quantity, pricePerNight: room.pricePerNight, active: room.active }); setEditingRoom(room.id); }
  async function changeStatus(booking: Reservation, status: ReservationStatus) {
    try { await setHotelReservationStatus(booking, status); } catch (error) { fail(error as Error); }
  }
  return <SafeAreaView style={s.safe}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[s.content, { paddingBottom: 100 + insets.bottom }]}>
    <Text style={s.kicker}>{section === "hotel" ? "VOTRE ÉTABLISSEMENT" : section === "rooms" ? "OFFRE DE SÉJOUR" : section === "bookings" ? "ACTIVITÉ DE L’HÔTEL" : "ESPACE PROFESSIONNEL"}</Text>
    <Text style={s.title}>{section === "hotel" ? "Mon hôtel" : section === "rooms" ? "Chambres" : section === "bookings" ? "Réservations" : "Tableau de bord"}</Text>
    {hotel.name ? <Text style={s.hotelName}>{hotel.name}</Text> : null}
    {loading ? <ActivityIndicator color={colors.gold} style={{ marginTop: 28 }} /> : null}
    {!loading && section === "dashboard" && <>
      <Text style={s.intro}>Bienvenue dans votre espace de gestion. Vos informations sont synchronisées en temps réel.</Text>
      {(() => { const totalRooms = rooms.reduce((sum, room) => sum + room.quantity, 0); const occupied = bookings.filter((booking) => booking.status === "checked-in").reduce((sum, booking) => sum + booking.rooms, 0); const revenue = bookings.filter((booking) => ["confirmed", "checked-in", "checked-out"].includes(booking.status)).reduce((sum, booking) => sum + (booking.totalPrice || 0), 0); return <View><View style={s.stats}><Stat label="CHAMBRES DISPONIBLES" value={String(Math.max(0, totalRooms - occupied))} /><Stat label="CHAMBRES OCCUPÉES" value={String(occupied)} /><Stat label="TAUX D’OCCUPATION" value={`${totalRooms ? Math.round(occupied / totalRooms * 100) : 0} %`} /></View><View style={s.panel}><Text style={s.panelTitle}>Revenus confirmés</Text><Text style={s.panelText}>{revenue.toLocaleString("fr-FR")} € · {bookings.length} réservation(s)</Text></View></View>; })()}
      <View style={s.panel}><Text style={s.panelTitle}>{hotel.name || "Configurez votre établissement"}</Text><Text style={s.panelText}>{hotel.address ? `${hotel.address}, ${hotel.city}` : "Complétez votre fiche et ajoutez vos chambres pour recevoir des voyageurs."}</Text></View>
    </>}
    {!loading && section === "hotel" && <>
      <Text style={s.intro}>Ces informations constituent la fiche visible par les voyageurs.</Text>
      <Field label="NOM DE L’ÉTABLISSEMENT" value={hotel.name} onChangeText={(name) => setHotel({ ...hotel, name })} />
      <Field label="DESCRIPTION" value={hotel.description} onChangeText={(description) => setHotel({ ...hotel, description })} multiline />
      <Field label="ADRESSE" value={hotel.address} onChangeText={(address) => setHotel({ ...hotel, address })} />
      <Field label="VILLE" value={hotel.city} onChangeText={(city) => setHotel({ ...hotel, city })} />
      <Field label="PAYS" value={hotel.country} onChangeText={(country) => setHotel({ ...hotel, country })} />
      <Field label="TÉLÉPHONE" value={hotel.phone} onChangeText={(phone) => setHotel({ ...hotel, phone })} keyboardType="phone-pad" />
      <Field label="E-MAIL DE CONTACT" value={hotel.email} onChangeText={(email) => setHotel({ ...hotel, email })} keyboardType="email-address" />
      <Field label="SERVICES (SÉPARÉS PAR DES VIRGULES)" value={hotel.amenities.join(", ")} onChangeText={(value) => setHotel({ ...hotel, amenities: value.split(",").map((item) => item.trim()).filter(Boolean) })} />
      <Action title={saving ? "ENREGISTREMENT…" : "ENREGISTRER LA FICHE"} onPress={() => void persistHotel()} disabled={saving} />
      <Action title="SUPPRIMER CET HÔTEL" secondary onPress={() => Alert.alert("Supprimer cet hôtel ?", "Cette action retire la fiche et ses chambres du catalogue.", [{ text: "Garder", style: "cancel" }, { text: "Supprimer", style: "destructive", onPress: () => void deleteHotel().then(() => Alert.alert("Hôtel supprimé", "La fiche a été retirée.")).catch(fail) }])} />
    </>}
    {!loading && section === "rooms" && <>
      <Text style={s.intro}>Créez les types de chambres et définissez leur tarif par nuit.</Text>
      <View style={s.panel}><Text style={s.panelTitle}>{editingRoom ? "Modifier la chambre" : "Ajouter une chambre"}</Text>
        <Field label="NOM" value={roomDraft.name} onChangeText={(name) => setRoomDraft({ ...roomDraft, name })} />
        <Field label="DESCRIPTION" value={roomDraft.description} onChangeText={(description) => setRoomDraft({ ...roomDraft, description })} multiline />
        <Field label="PRIX PAR NUIT" value={roomDraft.pricePerNight ? String(roomDraft.pricePerNight) : ""} onChangeText={(value) => setRoomDraft({ ...roomDraft, pricePerNight: Number(value.replace(",", ".")) || 0 })} keyboardType="decimal-pad" />
        <Field label="CAPACITÉ (VOYAGEURS)" value={String(roomDraft.capacity)} onChangeText={(value) => setRoomDraft({ ...roomDraft, capacity: Number(value) || 1 })} keyboardType="number-pad" />
        <Field label="CHAMBRES DISPONIBLES" value={String(roomDraft.quantity)} onChangeText={(value) => setRoomDraft({ ...roomDraft, quantity: Number(value) || 1 })} keyboardType="number-pad" />
        <Action title={saving ? "ENREGISTREMENT…" : editingRoom ? "ENREGISTRER LES MODIFICATIONS" : "AJOUTER LA CHAMBRE"} onPress={() => void persistRoom()} disabled={saving} />
        {editingRoom ? <Action title="ANNULER LA MODIFICATION" secondary onPress={() => { setEditingRoom(undefined); setRoomDraft(blankRoom); }} /> : null}
      </View>
      {rooms.length === 0 ? <Empty title="Aucune chambre configurée" text="Ajoutez vos types de chambres, leur capacité et leurs tarifs." /> : rooms.map((room) => <View style={s.listCard} key={room.id}>
        <View style={s.row}><Text style={s.panelTitle}>{room.name}</Text><Text style={s.badge}>{room.active ? "ACTIVE" : "INACTIVE"}</Text></View>
        <Text style={s.panelText}>{room.description || "Sans description"}</Text><Text style={s.meta}>{room.pricePerNight.toLocaleString("fr-FR")} € / nuit · {room.capacity} voyageurs · {room.quantity} disponible(s)</Text>
        <View style={s.actions}><Action title="MODIFIER" secondary onPress={() => edit(room)} /><Action title="SUPPRIMER" secondary onPress={() => Alert.alert("Supprimer la chambre ?", room.name, [{ text: "Annuler", style: "cancel" }, { text: "Supprimer", style: "destructive", onPress: () => void deleteHotelRoom(room.id).catch(fail) }])} /></View>
      </View>)}
    </>}
    {!loading && section === "bookings" && (bookings.length === 0 ? <Empty title="Aucune demande pour le moment" text="Les demandes envoyées à votre établissement apparaîtront ici." /> : bookings.map((booking) => <View style={s.listCard} key={booking.id}>
      <View style={s.row}><Text style={s.panelTitle}>{booking.room}</Text><Text style={s.badge}>{booking.status === "pending" ? "EN ATTENTE" : booking.status === "confirmed" ? "CONFIRMÉE" : booking.status === "checked-in" ? "ARRIVÉ" : booking.status === "checked-out" ? "TERMINÉE" : "ANNULÉE"}</Text></View>
      <Text style={s.meta}>{booking.checkIn} → {booking.checkOut} · {booking.guests} voyageurs · {booking.rooms} chambre(s)</Text>
      <Text style={s.panelText}>{booking.clientName || "Voyageur"}{booking.clientEmail ? ` · ${booking.clientEmail}` : ""}</Text>
      {booking.specialRequest ? <Text style={s.panelText}>Demande : {booking.specialRequest}</Text> : null}
      {booking.status === "pending" ? <View style={s.actions}><Action title="ACCEPTER" onPress={() => void changeStatus(booking, "confirmed")} /><Action title="REFUSER" secondary onPress={() => void changeStatus(booking, "cancelled")} /></View> : booking.status === "confirmed" ? <View style={s.actions}><Action title="CHECK-IN" onPress={() => void changeStatus(booking, "checked-in")} /><Action title="ANNULER" secondary onPress={() => void changeStatus(booking, "cancelled")} /></View> : booking.status === "checked-in" ? <Action title="CHECK-OUT" onPress={() => void changeStatus(booking, "checked-out")} /> : null}
    </View>))}
    {!loading && !hotelId ? <Empty title="Compte hôtelier requis" text="Reconnectez-vous avec un compte hôtelier pour gérer cet établissement." /> : null}
  </ScrollView></SafeAreaView>;
}
function Stat({ label, value }: { label: string; value: string }) { return <View style={s.stat}><Text style={s.statValue}>{value}</Text><Text style={s.statLabel}>{label}</Text></View>; }
function Empty({ title, text }: { title: string; text: string }) { return <View style={s.panel}><Text style={s.panelTitle}>{title}</Text><Text style={s.panelText}>{text}</Text></View>; }
function Field(props: { label: string; value: string; onChangeText: (text: string) => void; multiline?: boolean; keyboardType?: "phone-pad" | "email-address" | "decimal-pad" | "number-pad" }) { return <View style={{ marginTop: 15 }}><Text style={s.label}>{props.label}</Text><TextInput value={props.value} onChangeText={props.onChangeText} multiline={props.multiline} keyboardType={props.keyboardType} autoCapitalize={props.keyboardType === "email-address" ? "none" : "sentences"} placeholderTextColor="#786c66" style={[s.input, props.multiline && s.multiline]} /></View>; }
function Action({ title, onPress, disabled, secondary }: { title: string; onPress: () => void; disabled?: boolean; secondary?: boolean }) { return <TouchableOpacity disabled={disabled} onPress={onPress} style={[s.button, secondary && s.buttonSecondary, disabled && { opacity: 0.6 }]}><Text style={[s.buttonText, secondary && { color: colors.gold }]}>{title}</Text></TouchableOpacity>; }
const s = StyleSheet.create({ safe: { flex: 1, backgroundColor: "#110e11" }, content: { flexGrow: 1, padding: 22 }, kicker: { color: colors.gold, fontSize: 10, letterSpacing: 1.8, marginTop: 14 }, title: { color: colors.text, fontFamily: "serif", fontSize: 35, marginTop: 6 }, hotelName: { color: "#d7b47b", fontFamily: "serif", fontSize: 18, marginTop: 6 }, intro: { color: colors.muted, fontSize: 13, lineHeight: 20, marginTop: 10, marginBottom: 20 }, panel: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.panel, padding: 18, marginTop: 12 }, panelTitle: { color: colors.text, fontFamily: "serif", fontSize: 19 }, panelText: { color: colors.muted, fontSize: 12, lineHeight: 19, marginTop: 8 }, stats: { flexDirection: "row", gap: 8, marginVertical: 12 }, stat: { flex: 1, backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.border, padding: 13 }, statValue: { color: colors.gold, fontFamily: "serif", fontSize: 25 }, statLabel: { color: colors.muted, fontSize: 8, letterSpacing: 1, marginTop: 5 }, label: { color: "#c9a772", fontSize: 9, letterSpacing: 1.3, marginBottom: 7 }, input: { minHeight: 45, borderWidth: 1, borderColor: colors.border, color: colors.text, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: colors.panel, fontSize: 14 }, multiline: { minHeight: 82, textAlignVertical: "top" }, button: { alignItems: "center", backgroundColor: "#9d6b35", paddingVertical: 13, paddingHorizontal: 14, marginTop: 14, flex: 1 }, buttonSecondary: { backgroundColor: "#20191b", borderWidth: 1, borderColor: colors.border }, buttonText: { color: "#fff4e2", fontSize: 9, letterSpacing: 1 }, listCard: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.panel, padding: 16, marginTop: 12 }, row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }, badge: { color: colors.gold, fontSize: 8, letterSpacing: 1 }, meta: { color: "#d8c4b0", fontSize: 11, lineHeight: 17, marginTop: 9 }, actions: { flexDirection: "row", gap: 8, marginTop: 3 } });
