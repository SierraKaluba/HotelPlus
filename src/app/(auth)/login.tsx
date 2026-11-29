import { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Link, Redirect } from "expo-router";

import { useAuth } from "@/components/auth/AuthProvider";
import { sendResetLink, signInWithEmail, signInWithGoogle } from "@/components/auth/authService";

export default function Login() {
  const { isLoading, user } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isLoading && user) {
    return <Redirect href="/(tabs)" />;
  }

  const signIn = async () => {
    setIsSubmitting(true);
    try {
      await signInWithEmail(email, password);
    } catch {
      Alert.alert("Connexion impossible", "Vérifie ton e-mail et ton mot de passe.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const signInGoogle = async () => {
    setIsSubmitting(true);
    try {
      await signInWithGoogle();
    } catch {
      Alert.alert("Connexion Google impossible", "Vérifie la configuration Google/Firebase puis réessaie.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return <AuthScreen><Text style={styles.kicker}>SIERRA RESERVE</Text><Text style={styles.title}>Bienvenue</Text><Text style={styles.subtitle}>Connectez-vous pour retrouver vos séjours et vos demandes.</Text><Field label="E-MAIL" value={email} onChangeText={setEmail} keyboardType="email-address" /><Field label="MOT DE PASSE" value={password} onChangeText={setPassword} secureTextEntry /><Pressable onPress={() => { if (!email.trim()) { Alert.alert("Adresse e-mail requise", "Saisissez votre e-mail pour recevoir un lien de réinitialisation."); return; } void sendResetLink(email).then(() => Alert.alert("E-mail envoyé", "Consultez votre boîte de réception pour réinitialiser le mot de passe.")).catch(() => Alert.alert("Envoi impossible", "Vérifiez l’adresse e-mail et réessayez.")); }}><Text style={styles.link}>Mot de passe oublié ?</Text></Pressable><Pressable disabled={isSubmitting} onPress={signIn} style={[styles.button, isSubmitting && styles.disabled]}><Text style={styles.buttonText}>{isSubmitting ? "CONNEXION…" : "SE CONNECTER"}</Text></Pressable><Pressable disabled={isSubmitting} onPress={signInGoogle} style={[styles.googleButton, isSubmitting && styles.disabled]}><Text style={styles.googleButtonText}>CONTINUER AVEC GOOGLE</Text></Pressable><Text style={styles.footer}>Pas encore membre ? <Link href="/register" style={styles.link}>Créer un compte</Link></Text></AuthScreen>;
}

function AuthScreen({ children }: { children: React.ReactNode }) { return <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.safe}><View style={styles.content}>{children}</View></KeyboardAvoidingView>; }
function Field(props: { label: string; value: string; onChangeText: (text: string) => void; keyboardType?: "email-address"; secureTextEntry?: boolean }) { return <View><Text style={styles.label}>{props.label}</Text><TextInput autoCapitalize="none" autoCorrect={false} style={styles.input} {...props} /></View>; }

const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: "#110e11", justifyContent: "center" }, content: { padding: 26 }, kicker: { color: "#c8a36f", fontSize: 11, letterSpacing: 3 }, title: { color: "#f0dfcc", fontFamily: "serif", fontSize: 42, marginTop: 10 }, subtitle: { color: "#aa9c92", fontSize: 14, lineHeight: 21, marginTop: 10, marginBottom: 36 }, label: { color: "#c9a772", fontSize: 10, letterSpacing: 1.5, marginBottom: 8, marginTop: 18 }, input: { borderWidth: 1, borderColor: "#554039", color: "#f0dfcc", fontSize: 16, padding: 14, backgroundColor: "#1b1518" }, button: { alignItems: "center", backgroundColor: "#9d6b35", marginTop: 30, paddingVertical: 16 }, googleButton: { alignItems: "center", borderColor: "#d7b47b", borderWidth: 1, marginTop: 12, paddingVertical: 16 }, disabled: { opacity: 0.6 }, buttonText: { color: "#fff4e2", fontSize: 11, letterSpacing: 1.3 }, googleButtonText: { color: "#f0dfcc", fontSize: 11, letterSpacing: 1.3 }, footer: { color: "#aa9c92", textAlign: "center", marginTop: 24 }, link: { color: "#d7b47b" } });
