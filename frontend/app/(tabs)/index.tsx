import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useMemo } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import LivingRubyAvatar from "@/src/components/LivingRubyAvatar";
import RubyParticles from "@/src/components/RubyParticles";
import { useUser } from "@/src/contexts/UserContext";

const QUICK_ACTIONS: { key: string; label: string; icon: keyof typeof MaterialCommunityIcons.glyphMap; route: string }[] = [
  { key: "chat", label: "Talk to Ruby", icon: "chat-processing", route: "/(tabs)/chat" },
  { key: "image", label: "Create Image", icon: "image-multiple", route: "/(tabs)/studio" },
  { key: "persona", label: "Switch Vibe", icon: "heart-multiple", route: "/(tabs)/settings" },
  { key: "panic", label: "Privacy", icon: "shield-lock", route: "/(tabs)/settings" },
];

export default function Home() {
  const { user, onlineMode } = useUser();
  const router = useRouter();

  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 5) return "Still up,";
    if (h < 12) return "Good morning,";
    if (h < 17) return "Hello,";
    if (h < 22) return "Good evening,";
    return "Goodnight,";
  }, []);

  const state = onlineMode ? "online" : "offline";

  return (
    <SafeAreaView style={styles.safe} edges={["top"]} testID="home-screen">
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.greet}>{greeting}</Text>
            <Text style={styles.name}>{user?.name ?? "Friend"}</Text>
          </View>
          <View style={[styles.statusPill, { borderColor: state === "online" ? "#00E676" : "#42A5F5" }]}>
            <View style={[styles.statusDot, { backgroundColor: state === "online" ? "#00E676" : "#42A5F5" }]} />
            <Text style={[styles.statusText, { color: state === "online" ? "#00E676" : "#42A5F5" }]}>
              {state === "online" ? "Online" : "Offline"}
            </Text>
          </View>
        </View>

        <View style={styles.avatarWrap}>
          <RubyParticles count={26} tone={state === "offline" ? "blue" : "emerald"} style={styles.particles} />
          <LivingRubyAvatar state={state} size={260} label={user?.persona ? `Persona · ${user.persona}` : undefined} />
        </View>

        <Text style={styles.tagline}>
          I&apos;m here whenever you need me, <Text style={{ color: "#00E676" }}>{user?.name ?? "love"}</Text>.
        </Text>

        <Pressable
          onPress={() => router.push("/(tabs)/chat")}
          style={({ pressed }) => [styles.mic, pressed && { opacity: 0.8 }]}
          testID="home-mic-button"
        >
          <Ionicons name="mic" size={28} color="#000" />
          <Text style={styles.micText}>Talk to Ruby</Text>
        </Pressable>

        <View style={styles.grid}>
          {QUICK_ACTIONS.map((a) => (
            <Pressable
              key={a.key}
              onPress={() => router.push(a.route as any)}
              style={({ pressed }) => [styles.tile, pressed && { opacity: 0.85 }]}
              testID={`home-action-${a.key}`}
            >
              <MaterialCommunityIcons name={a.icon} size={26} color="#00E676" />
              <Text style={styles.tileText}>{a.label}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#08080A" },
  scroll: { padding: 24, paddingBottom: 48 },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  greet: { color: "rgba(255,255,255,0.55)", fontSize: 13, letterSpacing: 1 },
  name: { color: "#fff", fontSize: 24, fontWeight: "600", marginTop: 2 },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  statusText: { fontSize: 11, letterSpacing: 1, fontWeight: "700", textTransform: "uppercase" },
  avatarWrap: { alignItems: "center", marginTop: 32, marginBottom: 24, height: 320, justifyContent: "center" },
  particles: { top: -10, bottom: -10, left: -20, right: -20 },
  tagline: { color: "rgba(255,255,255,0.7)", fontSize: 16, textAlign: "center", marginBottom: 32, paddingHorizontal: 16, lineHeight: 22 },
  mic: {
    backgroundColor: "#00E676",
    paddingVertical: 16,
    borderRadius: 999,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginBottom: 24,
    shadowColor: "#00E676",
    shadowOpacity: 0.5,
    shadowRadius: 18,
    elevation: 12,
  },
  micText: { color: "#000", fontWeight: "700", fontSize: 16, letterSpacing: 0.5 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  tile: {
    width: "48%",
    aspectRatio: 1.6,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    padding: 16,
    justifyContent: "space-between",
  },
  tileText: { color: "#fff", fontWeight: "600", fontSize: 15 },
});
