import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { RubyAPI } from "@/src/api/client";
import { useUser } from "@/src/contexts/UserContext";

const PERSONAS: { key: string; label: string; icon: keyof typeof MaterialCommunityIcons.glyphMap }[] = [
  { key: "romantic", label: "Romantic", icon: "heart" },
  { key: "friendly", label: "Friendly", icon: "emoticon-happy-outline" },
  { key: "tutor", label: "Tutor", icon: "school-outline" },
  { key: "motivator", label: "Motivator", icon: "lightning-bolt" },
];

export default function Settings() {
  const { user, refresh, signOut } = useUser();
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  if (!user) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <Text style={styles.title}>Settings</Text>
      </SafeAreaView>
    );
  }

  const setPersona = async (key: string) => {
    setBusy("persona");
    try {
      if (onlineMode) {
        await RubyAPI.updateUser(user.id, { persona: key });
        await refresh();
      }
      setMessage("Ruby's persona updated.");
    } catch (e: any) {
      setMessage(e?.message ?? "Couldn't update persona.");
    } finally {
      setBusy(null);
    }
  };

  const toggleOnline = async (value: boolean) => {
    setBusy("online");
    try {
      await setOnlineMode(value);
      setMessage(value ? "Internet permission granted. Ruby is online." : "Internet permission revoked. Ruby is fully offline.");
    } finally {
      setBusy(null);
    }
  };

  const wipeChats = async () => {
    setBusy("wipe");
    try {
      if (onlineMode) await RubyAPI.chatWipe(user.id);
      setMessage("Chat history wiped.");
    } catch (e: any) {
      setMessage(e?.message ?? "Couldn't wipe.");
    } finally {
      setBusy(null);
    }
  };

  const panicWipe = async () => {
    setBusy("panic");
    try {
      if (onlineMode) {
        const res = await RubyAPI.panicWipe(user.id);
        setMessage(`Wiped ${res.messages_deleted} messages and ${res.images_deleted} images.`);
      } else {
        setMessage("Offline — cloud copies will be wiped next time you go online.");
      }
    } finally {
      setBusy(null);
    }
  };

  const lockNow = async () => {
    router.replace("/lock");
  };

  const fullReset = async () => {
    setBusy("reset");
    try {
      if (onlineMode) {
        try { await RubyAPI.panicWipe(user.id); } catch { /* ignore */ }
      }
      await signOut();
      router.replace("/onboarding");
    } finally {
      setBusy(null);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]} testID="settings-screen">
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>Settings</Text>
        <Text style={styles.subtitle}>{user.name} · ID {user.id.slice(0, 8)}</Text>

        {message && <View style={styles.toast}><Text style={styles.toastText} testID="settings-toast">{message}</Text></View>}

        <Text style={styles.section}>Persona</Text>
        <View style={styles.card}>
          {PERSONAS.map((p, idx) => {
            const selected = user.persona === p.key;
            return (
              <Pressable
                key={p.key}
                onPress={() => setPersona(p.key)}
                style={[styles.row, idx > 0 && styles.rowDivider]}
                testID={`settings-persona-${p.key}`}
                disabled={busy === "persona"}
              >
                <MaterialCommunityIcons name={p.icon} size={22} color={selected ? "#00E676" : "rgba(255,255,255,0.6)"} />
                <Text style={[styles.rowLabel, selected && { color: "#00E676" }]}>{p.label}</Text>
                {selected && <Ionicons name="checkmark-circle" size={20} color="#00E676" />}
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.section}>Internet</Text>
        <View style={styles.card}>
          <View style={styles.row}>
            <Ionicons
              name={onlineMode ? "wifi" : "wifi-outline"}
              size={22}
              color={onlineMode ? "#00E676" : "#42A5F5"}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.rowLabel}>Internet permission</Text>
              <Text style={styles.rowSub}>
                {onlineMode ? "Ruby can reach the cloud" : "Off — no network calls at all"}
              </Text>
            </View>
            <Switch
              value={onlineMode}
              onValueChange={toggleOnline}
              trackColor={{ false: "#333", true: "#00E676" }}
              thumbColor="#fff"
              testID="settings-online-toggle"
            />
          </View>
        </View>

        <Text style={styles.section}>Privacy & Security</Text>
        <View style={styles.card}>
          <Pressable style={styles.row} onPress={lockNow} testID="settings-lock-now">
            <Ionicons name="lock-closed" size={22} color="#FFD700" />
            <Text style={styles.rowLabel}>Lock Ruby now</Text>
          </Pressable>
          <Pressable style={[styles.row, styles.rowDivider]} onPress={wipeChats} disabled={busy === "wipe"} testID="settings-wipe-chats">
            <Ionicons name="trash" size={22} color="#FFB74D" />
            <Text style={styles.rowLabel}>Wipe chat history</Text>
          </Pressable>
          <Pressable
            style={[styles.row, styles.rowDivider]}
            onPress={panicWipe}
            disabled={busy === "panic"}
            testID="settings-panic-wipe"
          >
            <Ionicons name="warning" size={22} color="#FF6B6B" />
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowLabel, { color: "#FF6B6B" }]}>Panic wipe</Text>
              <Text style={styles.rowSub}>Erase all chats and gallery images</Text>
            </View>
          </Pressable>
        </View>

        <Pressable onPress={fullReset} style={styles.reset} disabled={busy === "reset"} testID="settings-full-reset">
          <Text style={styles.resetText}>Sign out & reset Ruby</Text>
        </Pressable>

        <Text style={styles.footer}>
          AI Ruby · v1 MVP · Phase 1–2{"\n"}Built with Gemini 3.5 Flash + Nano Banana
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#08080A" },
  scroll: { padding: 20, paddingBottom: 60 },
  title: { color: "#fff", fontSize: 26, fontWeight: "600" },
  subtitle: { color: "rgba(255,255,255,0.5)", marginTop: 4, fontSize: 12, letterSpacing: 1 },
  section: { color: "rgba(255,255,255,0.55)", fontSize: 11, letterSpacing: 2, textTransform: "uppercase", fontWeight: "700", marginTop: 28, marginBottom: 8 },
  card: {
    backgroundColor: "rgba(255,255,255,0.04)",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    overflow: "hidden",
  },
  row: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 16, paddingVertical: 16 },
  rowDivider: { borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.06)" },
  rowLabel: { color: "#fff", fontSize: 15, fontWeight: "500", flex: 1 },
  rowSub: { color: "rgba(255,255,255,0.5)", fontSize: 12, marginTop: 2 },
  reset: {
    marginTop: 24,
    paddingVertical: 14,
    borderRadius: 999,
    backgroundColor: "rgba(255,107,107,0.12)",
    borderWidth: 1,
    borderColor: "rgba(255,107,107,0.4)",
    alignItems: "center",
  },
  resetText: { color: "#FF6B6B", fontWeight: "700", letterSpacing: 0.5 },
  footer: { color: "rgba(255,255,255,0.3)", fontSize: 11, textAlign: "center", marginTop: 32, lineHeight: 16 },
  toast: {
    marginTop: 14,
    padding: 12,
    borderRadius: 12,
    backgroundColor: "rgba(0,230,118,0.12)",
    borderWidth: 1,
    borderColor: "rgba(0,230,118,0.4)",
  },
  toastText: { color: "#00E676", fontSize: 13 },
});
