import { Ionicons } from "@expo/vector-icons";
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
import * as Speech from "expo-speech";
import { SafeAreaView } from "react-native-safe-area-context";

import { DEFAULT_PHONE, loadPhoneSettings, PhoneSettings, savePhoneSettings } from "@/src/lib/deviceSettings";

export default function Phone() {
  const [s, setS] = useState<PhoneSettings>(DEFAULT_PHONE);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    loadPhoneSettings().then((v) => {
      setS(v);
      setLoaded(true);
    });
  }, []);

  const persist = (next: PhoneSettings) => {
    setS(next);
    savePhoneSettings(next);
  };

  const preview = () => {
    Speech.stop();
    Speech.speak(s.greeting, { pitch: 1.15, rate: 0.96 });
  };

  if (!loaded) return <View style={styles.safe} />;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]} testID="phone-screen">
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>Phone Control</Text>
          <Text style={styles.subtitle}>Ruby answers calls when you can&apos;t.</Text>

          <View style={styles.notice}>
            <Ionicons name="cube" size={16} color="#FFD700" />
            <Text style={styles.noticeText}>
              Auto-pickup needs the Android <Text style={{ color: "#FFD700" }}>APK build</Text> + Default-Dialer / Phone-Account
              permission. Settings save now; activation happens in your installed app.
            </Text>
          </View>

          <Text style={styles.section}>Voice triggers</Text>
          <View style={styles.card}>
            <Row
              icon="hand-left"
              label="“Hey Ruby, pickup”"
              sub="Voice command to answer the current incoming call."
              testID="phone-cmd-pickup"
            />
            <Row
              icon="phone-portrait"
              label="“Hey Ruby, hangup”"
              sub="Voice command to end the current call."
              divider
              testID="phone-cmd-hangup"
            />
            <Row
              icon="mic-circle"
              label="Bluetooth-headphone trigger"
              sub="Long-press headset button to wake Ruby."
              divider
              testID="phone-cmd-bt"
            />
          </View>

          <Text style={styles.section}>Auto-answer when busy</Text>
          <View style={styles.card}>
            <View style={styles.row}>
              <Ionicons name={s.autoPickup ? "call" : "call-outline"} size={22} color={s.autoPickup ? "#00E676" : "rgba(255,255,255,0.6)"} />
              <View style={{ flex: 1 }}>
                <Text style={styles.rowLabel}>Auto-pickup calls</Text>
                <Text style={styles.rowSub}>Ruby answers and plays your greeting if you don&apos;t pick up.</Text>
              </View>
              <Switch
                value={s.autoPickup}
                onValueChange={(v) => persist({ ...s, autoPickup: v })}
                trackColor={{ false: "#333", true: "#00E676" }}
                thumbColor="#fff"
                testID="phone-auto-pickup"
              />
            </View>

            <View style={[styles.row, styles.rowDivider]}>
              <Ionicons name="document-text" size={22} color={s.transcribe ? "#00E676" : "rgba(255,255,255,0.6)"} />
              <View style={{ flex: 1 }}>
                <Text style={styles.rowLabel}>Transcribe caller</Text>
                <Text style={styles.rowSub}>Save the caller&apos;s message as searchable text.</Text>
              </View>
              <Switch
                value={s.transcribe}
                onValueChange={(v) => persist({ ...s, transcribe: v })}
                trackColor={{ false: "#333", true: "#00E676" }}
                thumbColor="#fff"
                testID="phone-transcribe"
              />
            </View>
          </View>

          <Text style={styles.section}>Ruby&apos;s greeting</Text>
          <View style={styles.card}>
            <TextInput
              style={styles.input}
              multiline
              value={s.greeting}
              onChangeText={(t) => persist({ ...s, greeting: t })}
              placeholder="What should Ruby say to the caller?"
              placeholderTextColor="rgba(255,255,255,0.35)"
              testID="phone-greeting-input"
            />
            <Pressable
              style={({ pressed }) => [styles.preview, pressed && { opacity: 0.85 }]}
              onPress={preview}
              testID="phone-preview-tts"
            >
              <Ionicons name="play" size={16} color="#000" />
              <Text style={styles.previewText}>Preview voice</Text>
            </Pressable>
          </View>

          <Text style={styles.footer}>
            Auto-pickup behaviour on Android is restricted by Google. Some devices may require the app to be the
            default dialer to fully control call audio.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Row({
  icon,
  label,
  sub,
  divider,
  testID,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  sub: string;
  divider?: boolean;
  testID?: string;
}) {
  return (
    <View style={[styles.row, divider && styles.rowDivider]} testID={testID}>
      <Ionicons name={icon} size={22} color="rgba(255,255,255,0.65)" />
      <View style={{ flex: 1 }}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={styles.rowSub}>{sub}</Text>
      </View>
    </View>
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
  section: { color: "rgba(255,255,255,0.55)", fontSize: 11, letterSpacing: 2, textTransform: "uppercase", fontWeight: "700", marginTop: 22, marginBottom: 8 },
  card: {
    backgroundColor: "rgba(255,255,255,0.04)",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    overflow: "hidden",
  },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, paddingVertical: 14 },
  rowDivider: { borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.06)" },
  rowLabel: { color: "#fff", fontSize: 15, fontWeight: "500" },
  rowSub: { color: "rgba(255,255,255,0.5)", fontSize: 12, marginTop: 2 },
  input: {
    minHeight: 90,
    color: "#fff",
    padding: 14,
    fontSize: 14,
    textAlignVertical: "top",
  },
  preview: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#00E676",
    paddingVertical: 12,
    margin: 12,
    borderRadius: 999,
  },
  previewText: { color: "#000", fontWeight: "700" },
  footer: { color: "rgba(255,255,255,0.3)", fontSize: 11, textAlign: "center", marginTop: 28, lineHeight: 16 },
});
