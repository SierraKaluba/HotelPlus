import { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Link, Redirect } from "expo-router";

import { useAuth } from "@/components/auth/AuthProvider";
import { registerWithEmail } from "@/components/auth/authService";
import { AccountType, saveProfile } from "@/components/db/hotelRepository";

export default function Register() {
  const { isLoading, user, accountType: signedInAccountType } = useAuth();
  const [accountType, setAccountType] = useState<AccountType>("client");
  const [name, setName] = useState("");
  const [hotelName, setHotelName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isLoading && user && signedInAccountType === accountType) return <Redirect href="/(tabs)" />;

  const register = async () => {
    if (!name.trim() || (accountType === "hotelier" && !hotelName.trim())) {
      Alert.alert("Informations manquantes", accountType === "hotelier" ? "Indiquez votre nom et celui de votre hôtel." : "Indiquez votre nom.");
      return;
    }
    if (password.length < 6) {
      Alert.alert("Mot de passe trop court", "Choisissez au moins 6 caractères.");
      return;
    }

    setIsSubmitting(true);
    try {
      await registerWithEmail(email, password);
      await saveProfile({
        accountType,
        displayName: name.trim(),
        membershipLevel: accountType === "client" ? "MEMBRE" : "HÔTELIER",
        reservePoints: 0,
        ...(accountType === "hotelier" ? { hotelName: hotelName.trim() } : {}),
      });
    } catch {
      Alert.alert("Inscription impossible", "Vérifiez votre adresse e-mail ou connectez-vous si elle possède déjà un compte.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.kicker}>SIERRA RESERVE</Text>
        <Text style={styles.title}>Créer un compte</Text>
        <Text style={styles.subtitle}>Choisissez votre espace pour commencer.</Text>

        <View style={styles.typeChoices}>
          <RoleChoice title="Client" description="Découvrir les hôtels et réserver un séjour." selected={accountType === "client"} onPress={() => setAccountType("client")} />
          <RoleChoice title="Hôtelier" description="Présenter votre hôtel et gérer votre activité." selected={accountType === "hotelier"} onPress={() => setAccountType("hotelier")} />
        </View>

        <Field label={accountType === "client" ? "NOM COMPLET" : "NOM DU RESPONSABLE"} value={name} onChangeText={setName} />
        {accountType === "hotelier" && <Field label="NOM DE L’HÔTEL" value={hotelName} onChangeText={setHotelName} />}
        <Field label="E-MAIL" value={email} onChangeText={setEmail} keyboardType="email-address" />
        <Field label="MOT DE PASSE" value={password} onChangeText={setPassword} secureTextEntry />

        <Pressable disabled={isSubmitting} onPress={register} style={[styles.button, isSubmitting && styles.disabled]}>
          <Text style={styles.buttonText}>{isSubmitting ? "CRÉATION…" : `CRÉER MON COMPTE ${accountType === "client" ? "CLIENT" : "HÔTELIER"}`}</Text>
        </Pressable>
        <Text style={styles.footer}>Déjà inscrit ? <Link href="/login" style={styles.link}>Se connecter</Link></Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function RoleChoice({ title, description, selected, onPress }: { title: string; description: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ selected }} onPress={onPress} style={[styles.role, selected && styles.roleSelected]}>
      <View style={[styles.radio, selected && styles.radioSelected]} />
      <View style={styles.roleCopy}><Text style={styles.roleTitle}>{title}</Text><Text style={styles.roleDescription}>{description}</Text></View>
    </Pressable>
  );
}

function Field(props: { label: string; value: string; onChangeText: (text: string) => void; keyboardType?: "email-address"; secureTextEntry?: boolean }) {
  return <View><Text style={styles.label}>{props.label}</Text><TextInput autoCapitalize="none" autoCorrect={false} style={styles.input} {...props} /></View>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#110e11" }, content: { flexGrow: 1, justifyContent: "center", padding: 26, paddingVertical: 36 },
  kicker: { color: "#c8a36f", fontSize: 11, letterSpacing: 3 }, title: { color: "#f0dfcc", fontFamily: "serif", fontSize: 38, marginTop: 10 },
  subtitle: { color: "#aa9c92", fontSize: 14, lineHeight: 21, marginTop: 8, marginBottom: 20 }, typeChoices: { gap: 10 },
  role: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderWidth: 1, borderColor: "#554039", backgroundColor: "#1b1518" },
  roleSelected: { borderColor: "#c8a36f", backgroundColor: "#241b1a" }, radio: { width: 18, height: 18, borderRadius: 9, borderWidth: 1, borderColor: "#8a7667" },
  radioSelected: { borderWidth: 5, borderColor: "#c8a36f" }, roleCopy: { flex: 1 }, roleTitle: { color: "#f0dfcc", fontSize: 15, fontFamily: "serif" },
  roleDescription: { color: "#aa9c92", fontSize: 11, lineHeight: 16, marginTop: 3 }, label: { color: "#c9a772", fontSize: 10, letterSpacing: 1.5, marginBottom: 8, marginTop: 15 },
  input: { borderWidth: 1, borderColor: "#554039", color: "#f0dfcc", fontSize: 16, padding: 14, backgroundColor: "#1b1518" },
  button: { alignItems: "center", backgroundColor: "#9d6b35", marginTop: 25, paddingVertical: 16 }, disabled: { opacity: 0.6 },
  buttonText: { color: "#fff4e2", fontSize: 11, letterSpacing: 1.1 }, footer: { color: "#aa9c92", textAlign: "center", marginTop: 22 }, link: { color: "#d7b47b" },
});
