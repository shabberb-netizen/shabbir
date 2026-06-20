import { useRouter } from "expo-router";
import { useEffect } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import LivingRubyAvatar from "@/src/components/LivingRubyAvatar";
import { useUser } from "@/src/contexts/UserContext";

export default function Splash() {
  const { user, loading } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    const t = setTimeout(() => {
      if (!user) router.replace("/onboarding");
      else router.replace("/lock");
    }, 900);
    return () => clearTimeout(t);
  }, [user, loading, router]);

  return (
    <View style={styles.container} testID="splash-screen">
      <LivingRubyAvatar state="thinking" size={240} />
      <Text style={styles.title}>Ruby</Text>
      <Text style={styles.subtitle}>Your AI Companion</Text>
      <ActivityIndicator color="#00E676" style={{ marginTop: 24 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#08080A",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  title: {
    color: "#fff",
    fontSize: 44,
    fontWeight: "300",
    letterSpacing: 8,
    marginTop: 56,
  },
  subtitle: {
    color: "rgba(255,255,255,0.5)",
    marginTop: 6,
    letterSpacing: 3,
    fontSize: 11,
    textTransform: "uppercase",
  },
});
