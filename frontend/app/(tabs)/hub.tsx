import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  DEFAULT_MESSAGING,
  loadMessagingSettings,
  MessagingApp,
  MessagingKey,
  MessagingSettings,
  saveMessagingSettings,
} from "@/src/lib/deviceSettings";

interface AppMeta {
  key: MessagingKey;
  label: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  tint: string;
  bridge: string;
}

const APPS: AppMeta[] = [
  { key: "whatsapp", label: "WhatsApp", icon: "whatsapp", tint: "#25D366", bridge: "Notification Listener (Android)" },
  { key: "messenger", label: "Messenger", icon: "facebook-messenger", tint: "#0084FF", bridge: "Notification Listener (Android)" },
  { key: "instagram", label: "Instagram", icon: "instagram", tint: "#E4405F", bridge: "Notification Listener (Android)" },
  { key: "telegram", label: "Telegram", icon: "send", tint: "#26A5E4", bridge: "MTProto · needs API ID + Hash" },
];

export default function Hub() {
  const [settings, setSettings] = useState<MessagingSettings>(DEFAULT_MESSAGING);
  const [loaded, setLoaded] = useState(false);
  const [expanded, setExpanded] = useState<MessagingKey | null>(null);

  useEffect(() => {
    loadMessagingSettings().then((s) => {
      setSettings(s);
      setLoaded(true);
    });
  }, []);

  const persist = (next: MessagingSettings) => {
    setSettings(next);
    saveMessagingSettings(next);
  };

  const updateApp = (k: MessagingKey, patch: Partial<MessagingApp>) => {
    const next: MessagingSettings = { ...settings, [k]: { ...settings[k], ...patch } };
    persist(next);
  };

  if (!loaded) return <View style={styles.safe} />;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]} testID="hub-screen">
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>Messaging Hub</Text>
          <Text style={styles.subtitle}>One Ruby. All your inboxes.</Text>

          <View style={styles.notice}>
            <Ionicons name="cube" size={16} color="#FFD700" />
            <Text style={styles.noticeText}>
              Activating these bridges needs the Android <Text style={{ color: "#FFD700" }}>APK build</Text>.
              Toggles save now and Ruby will start replying once the native module ships in your build.
            </Text>
          </View>

          <View style={styles.busyCard}>
            <View style={styles.row}>
              <MaterialCommunityIcons
                name={settings.busyMode ? "bell-sleep" : "bell-outline"}
                size={24}
                color={settings.busyMode ? "#FFD700" : "rgba(255,255,255,0.6)"}
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.rowLabel}>Busy mode</Text>
                <Text style={styles.rowSub}>Master switch — auto-reply across every enabled app.</Text>
              </View>
              <Switch
                value={settings.busyMode}
                onValueChange={(v) => persist({ ...settings, busyMode: v })}
                trackColor={{ false: "#333", true: "#FFD700" }}
                thumbColor="#fff"
                testID="hub-busy-toggle"
              />
            </View>
          </View>

          {APPS.map((meta) => {
            const app = settings[meta.key];
            const open = expanded === meta.key;
            return (
              <View key={meta.key} style={styles.card} testID={`hub-app-${meta.key}`}>
                <Pressable
                  style={styles.cardHeader}
                  onPress={() => setExpanded(open ? null : meta.key)}
                  testID={`hub-app-${meta.key}-toggle`}
                >
                  <View style={[styles.iconBox, { backgroundColor: `${meta.tint}22`, borderColor: meta.tint }]}>
                    <MaterialCommunityIcons name={meta.icon} size={22} color={meta.tint} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.appLabel}>{meta.label}</Text>
                    <Text style={styles.appBridge}>{meta.bridge}</Text>
                  </View>
                  <View
                    style={[
                      styles.statusPill,
                      app.enabled
                        ? { backgroundColor: "rgba(0,230,118,0.15)", borderColor: "#00E676" }
                        : { backgroundColor: "rgba(255,255,255,0.04)", borderColor: "rgba(255,255,255,0.15)" },
                    ]}
                  >
                    <Text style={{ color: app.enabled ? "#00E676" : "rgba(255,255,255,0.5)", fontSize: 11, fontWeight: "700", letterSpacing: 0.5 }}>
                      {app.enabled ? "ON" : "OFF"}
                    </Text>
                  </View>
                  <Ionicons name={open ? "chevron-up" : "chevron-down"} size={18} color="rgba(255,255,255,0.5)" />
                </Pressable>

                {open && (
                  <View style={styles.body}>
                    <View style={styles.row}>
                      <Ionicons name="link" size={20} color="rgba(255,255,255,0.6)" />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.rowLabel}>Bridge enabled</Text>
                        <Text style={styles.rowSub}>Let Ruby read incoming messages from this app.</Text>
                      </View>
                      <Switch
                        value={app.enabled}
                        onValueChange={(v) => updateApp(meta.key, { enabled: v })}
                        trackColor={{ false: "#333", true: meta.tint }}
                        thumbColor="#fff"
                        testID={`hub-${meta.key}-enabled`}
                      />
                    </View>

                    <View style={styles.row}>
                      <Ionicons name="chatbox-ellipses" size={20} color="rgba(255,255,255,0.6)" />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.rowLabel}>Auto-reply when busy</Text>
                        <Text style={styles.rowSub}>Active only while Busy Mode is ON.</Text>
                      </View>
                      <Switch
                        value={app.autoReply}
                        onValueChange={(v) => updateApp(meta.key, { autoReply: v })}
                        trackColor={{ false: "#333", true: meta.tint }}
                        thumbColor="#fff"
                        disabled={!app.enabled}
                        testID={`hub-${meta.key}-autoreply`}
                      />
                    </View>

                    <Text style={styles.fieldLabel}>Ruby&apos;s reply</Text>
                    <TextInput
                      style={styles.input}
                      multiline
                      value={app.reply}
                      onChangeText={(t) => updateApp(meta.key, { reply: t })}
                      placeholder="What should Ruby say?"
                      placeholderTextColor="rgba(255,255,255,0.35)"
                      testID={`hub-${meta.key}-reply-input`}
                      editable={app.enabled}
                    />
                  </View>
                )}
              </View>
            );
          })}

          <Text style={styles.footer}>
            All settings stored on-device. Cloud sync to other devices arrives with the desktop EXE build.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#08080A" },
  scroll: { padding: 20, paddingBottom: 60 },
  title: { color: "#fff", fontSize: 26, fontWeight: "600" },
  subtitle: { color: "rgba(255,255,255,0.5)", marginTop: 4, fontSize: 12, letterSpacing: 1 },
  notice: {
    flexDirection: "row",
    gap: 10,
    padding: 14,
    marginTop: 18,
    borderRadius: 14,
    backgroundColor: "rgba(255,215,0,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,215,0,0.35)",
  },
  noticeText: { color: "rgba(255,255,255,0.85)", fontSize: 12, flex: 1, lineHeight: 17 },
  busyCard: {
    marginTop: 18,
    backgroundColor: "rgba(255,215,0,0.06)",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(255,215,0,0.25)",
  },
  card: {
    marginTop: 12,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    overflow: "hidden",
  },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14 },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  appLabel: { color: "#fff", fontWeight: "600", fontSize: 16 },
  appBridge: { color: "rgba(255,255,255,0.45)", fontSize: 11, marginTop: 2 },
  statusPill: { paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999, borderWidth: 1 },
  body: { paddingHorizontal: 14, paddingBottom: 14, gap: 6, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.06)" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14 },
  rowLabel: { color: "#fff", fontWeight: "500", fontSize: 14 },
  rowSub: { color: "rgba(255,255,255,0.5)", fontSize: 11, marginTop: 2 },
  fieldLabel: { color: "rgba(255,255,255,0.55)", fontSize: 11, letterSpacing: 1.5, textTransform: "uppercase", fontWeight: "700", marginTop: 4 },
  input: {
    marginTop: 8,
    minHeight: 80,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    color: "#fff",
    padding: 12,
    fontSize: 14,
    textAlignVertical: "top",
  },
  footer: { color: "rgba(255,255,255,0.3)", fontSize: 11, textAlign: "center", marginTop: 28, lineHeight: 16 },
});
