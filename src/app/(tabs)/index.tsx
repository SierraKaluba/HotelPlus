import { Image } from "expo-image";
import { useVideoPlayer, VideoView } from "expo-video";
import { useEffect, useState } from "react";
import { SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useAuth } from "@/components/auth/AuthProvider";
import HotelierWorkspace from "@/components/HotelierWorkspace";
import { HotelSummary, subscribeToPublicHotels } from "@/components/db/hotelRepository";

const rooms = [
  { name: "Suite Deluxe", image: require("../../../assets/images/Deluxesuite.jpg") },
  { name: "Suite Premium", image: require("../../../assets/images/Personnesuit.jpg") },
  { name: "Suite Penthouse", image: require("../../../assets/images/Penthousesuite.jpg") },
];

const amenities = [
  ["\u2740", "Spa & bien-\u00eatre"],
  ["\u2668", "Table gastronomique"],
  ["\u2659", "Piscine panoramique"],
  ["\u2318", "Espace fitness"],
  ["\u25b1", "Navette a\u00e9roport"],
  ["\u265c", "Service voiturier"],
  ["\u2667", "Conciergerie"],
  ["\u2667", "Service d'\u00e9tage"],
];

const heroVideo = require("../../../assets/videos/4935203_House_Furniture_1280x720.mp4");

function GoldButton({ children }: { children: string }) {
  return (
    <TouchableOpacity activeOpacity={0.8} onPress={() => router.push("/(tabs)/add-funds")} style={styles.goldButton}>
      <Text style={styles.goldButtonText}>{children}</Text>
    </TouchableOpacity>
  );
}

function SectionTitle({ title }: { title: string }) {
  return (
    <View style={styles.sectionTitleWrap}>
      <View style={styles.line} />
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.line} />
    </View>
  );
}

export default function Home() {
  const { accountType } = useAuth();
  if (accountType === "hotelier") return <HotelierWorkspace section="dashboard" />;
  return <ClientHome />;
}

function ClientHome() {
  const insets = useSafeAreaInsets();
  const [hotels, setHotels] = useState<HotelSummary[]>([]);
  useEffect(() => subscribeToPublicHotels(setHotels), []);
  const player = useVideoPlayer(heroVideo, (videoPlayer) => {
    videoPlayer.loop = true;
    videoPlayer.muted = true;
  });

  useEffect(() => {
    player.play();

    return () => {
      player.pause();
    };
  }, [player]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        style={styles.page}
        contentContainerStyle={{ paddingBottom: 88 + insets.bottom }}
      >
        <View style={styles.hero}>
          <View style={styles.brand}>
            <Text style={styles.crown}>{"\u2655"}</Text>
            <View style={styles.crest}><Text style={styles.crestText}>SR</Text></View>
            <Text style={styles.brandName}>SIERRA_RESERVE</Text>
          </View>
          <View pointerEvents="none" style={styles.heroMedia}>
            <VideoView contentFit="cover" nativeControls={false} player={player} surfaceType="textureView" style={styles.heroVideo} />
          </View>
          <View pointerEvents="none" style={styles.heroShade} />
          <View style={styles.heroContent}>
            <Text style={styles.eyebrow}>BIENVENUE CHEZ SIERRA_RESERVE</Text>
            <Text style={styles.heroTitle}>Le luxe{"\n"}{"\u00e0"} son apog{"\u00e9"}e</Text>
            <Text style={styles.intro}>Une adresse d{"’"}exception, o{"ù"} chaque d{"é"}tail c{"é"}l{"è"}bre l{"’"}art de recevoir.</Text>
            <GoldButton>{"R\u00c9SERVER VOTRE S\u00c9JOUR"}</GoldButton>
          </View>
        </View>

        <View style={styles.highlights}>
          {[["\u2302", "Chambres d’exception"], ["\u265c", "Suites Signature"], ["\u265b", "Espaces Exécutifs"]].map(([icon, title]) => (
            <View style={styles.highlight} key={title}>
              <Text style={styles.highlightIcon}>{icon}</Text>
              <View>
                <Text style={styles.highlightTitle}>{title}</Text>
                <Text style={styles.highlightText}>Des espaces pensés pour votre confort et votre sérénité.</Text>
              </View>
            </View>
          ))}
        </View>

        <SectionTitle title="Nos chambres et suites d’exception" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rooms}>
          {rooms.map((room) => (
            <TouchableOpacity activeOpacity={0.85} key={room.name} onPress={() => router.push("/(tabs)/add-funds")} style={styles.roomCard}>
              <Image source={room.image} contentFit="cover" transition={250} style={styles.roomImage} />
              <View style={styles.roomOverlay}>
                <Text style={styles.roomName}>{room.name}</Text>
                <Text style={styles.roomMore}>Découvrir {"\u2192"}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <SectionTitle title="Services & attentions" />
        <SectionTitle title="Adresses à découvrir" />
        <View style={styles.hotelList}>{hotels.map((hotel) => <TouchableOpacity key={hotel.id} onPress={() => router.push({ pathname: "/hotel/[hotelId]", params: { hotelId: hotel.id } })} style={styles.hotelCard}><Text style={styles.hotelStars}>{hotel.stars ? "★".repeat(hotel.stars) : "SÉLECTION"}</Text><Text style={styles.hotelTitle}>{hotel.name}</Text><Text style={styles.highlightText}>{[hotel.city, hotel.country].filter(Boolean).join(", ")}</Text><Text style={styles.hotelLink}>DÉCOUVRIR →</Text></TouchableOpacity>)}</View>
        <View style={styles.amenities}>
          {amenities.map(([icon, title]) => (
            <View style={styles.amenity} key={title}>
              <Text style={styles.amenityIcon}>{icon}</Text>
              <Text style={styles.amenityTitle}>{title}</Text>
              <Text style={styles.amenityText}>Des attentions choisies pour sublimer chaque instant.</Text>
            </View>
          ))}
        </View>
        <View style={styles.footer}>
          <Text style={styles.footerText}>SIERRA_RESERVE</Text>
          <Text style={styles.footerSubtext}>Votre parenthèse d’exception commence ici.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#110e11" },
  page: { backgroundColor: "#110e11" },
  hero: { height: 550, paddingHorizontal: 22, overflow: "hidden", backgroundColor: "#161216" },
  heroContent: { position: "absolute", left: 28, bottom: 38, width: "69%" },
  heroMedia: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, overflow: "hidden" },
  heroVideo: { width: "100%", height: "100%" },
  heroShade: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: "rgba(16, 10, 11, 0.38)" },
  brand: { alignItems: "center", marginTop: 18, zIndex: 2 },
  crown: { color: "#c7a069", fontSize: 21, height: 22 },
  crest: { width: 42, height: 46, borderWidth: 1, borderColor: "#c7a069", borderRadius: 20, alignItems: "center", justifyContent: "center" },
  crestText: { color: "#d6b47d", fontSize: 15, fontFamily: "serif" },
  brandName: { color: "#eadcc9", letterSpacing: 3, fontSize: 16, marginTop: 6, fontFamily: "serif" },
  eyebrow: { color: "#d3b17a", letterSpacing: 2.5, fontSize: 10, marginBottom: 6 },
  heroTitle: { color: "#f4e8da", fontSize: 40, lineHeight: 42, fontFamily: "serif" },
  intro: { color: "#ccbeb1", fontSize: 11, lineHeight: 17, marginTop: 12, marginBottom: 20 },
  goldButton: { alignSelf: "flex-start", borderWidth: 1, borderColor: "#ddb574", backgroundColor: "#9d6b35", paddingHorizontal: 15, paddingVertical: 11 },
  goldButtonText: { color: "#fff4e2", fontSize: 10, letterSpacing: 1.3 },
  highlights: { paddingHorizontal: 20, paddingVertical: 24, gap: 20, borderBottomWidth: 1, borderBottomColor: "#382b2c" },
  highlight: { flexDirection: "row", gap: 13 },
  highlightIcon: { color: "#c8a36f", fontSize: 26, width: 30, textAlign: "center" },
  highlightTitle: { color: "#e7d8c3", fontSize: 17, fontFamily: "serif" },
  highlightText: { color: "#9e9087", fontSize: 10, marginTop: 3, lineHeight: 14, maxWidth: 265 },
  sectionTitleWrap: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 37, marginHorizontal: 18 },
  line: { flex: 1, height: 1, backgroundColor: "#705741" },
  sectionTitle: { color: "#f0dfcc", fontFamily: "serif", fontSize: 20, textAlign: "center", maxWidth: "76%" },
  rooms: { paddingHorizontal: 20, gap: 13, paddingTop: 22 },
  roomCard: { width: 205, height: 215, backgroundColor: "#2d2628", borderWidth: 1, borderColor: "#4d3b38", overflow: "hidden" },
  roomImage: { flex: 1, width: "100%", backgroundColor: "#30292b" },
  roomOverlay: { backgroundColor: "#1b1518", padding: 10 },
  roomName: { color: "#ecdfd0", fontFamily: "serif", fontSize: 15 },
  roomMore: { color: "#c69e67", fontSize: 10, marginTop: 3 },
  amenities: { flexDirection: "row", flexWrap: "wrap", paddingHorizontal: 15, paddingTop: 26 },
  hotelList: { paddingHorizontal: 20, gap: 10, marginTop: 14 },
  hotelCard: { borderWidth: 1, borderColor: "#554039", backgroundColor: "#1b1518", padding: 18 },
  hotelStars: { color: "#d7b47b", fontSize: 10, letterSpacing: 1.5 },
  hotelTitle: { color: "#f0dfcc", fontFamily: "serif", fontSize: 21, marginTop: 7 },
  hotelLink: { color: "#d7b47b", fontSize: 9, letterSpacing: 1, marginTop: 12 },
  amenity: { width: "50%", alignItems: "center", paddingHorizontal: 11, paddingBottom: 28 },
  amenityIcon: { color: "#d3b078", fontSize: 33, height: 43 },
  amenityTitle: { color: "#ecdfcf", fontFamily: "serif", fontSize: 16, textAlign: "center" },
  amenityText: { color: "#9b8d83", textAlign: "center", fontSize: 9, lineHeight: 13, marginTop: 5 },
  footer: { borderTopWidth: 1, borderColor: "#493836", marginHorizontal: 20, alignItems: "center", paddingVertical: 26, marginTop: 3 },
  footerText: { color: "#c5a06b", letterSpacing: 2, fontSize: 12 },
  footerSubtext: { color: "#96877e", fontFamily: "serif", fontSize: 13, marginTop: 7 },
});
