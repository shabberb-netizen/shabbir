import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { RubyAPI, setOnlineMode as persistOnline } from "@/src/api/client";
import LivingRubyAvatar from "@/src/components/LivingRubyAvatar";
import PinPad from "@/src/components/PinPad";
import { useUser } from "@/src/contexts/UserContext";

type Step = "name" | "persona" | "internet" | "pin";

const PERSONAS: { key: string; label: string; desc: string; icon: keyof typeof MaterialCommunityIcons.glyphMap }[] = [
  { key: "romantic", label: "Romantic", desc: "Warm, affectionate, tender", icon: "heart" },
  { key: "friendly", label: "Friendly", desc: "Cheerful best-friend energy", icon: "emoticon-happy-outline" },
  { key: "tutor", label: "Tutor", desc: "Patient, clear, helpful", icon: "school-outline" },
  { key: "motivator", label: "Motivator", desc: "Energetic and inspiring", icon: "lightning-bolt" },
];

export default function Onboarding() {
  const [step, setStep] = useState<Step>("name");
  const [name, setName] = useState("");
  const [persona, setPersona] = useState("romantic");
  const [internetGranted, setInternetGranted] = useState<boolean | null>(null);
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const router = useRouter();
  const { setUser, setPinLocal, setOnlineMode } = useUser();

  const next = () => {
    setError(null);
    if (step === "name") {
      if (name.trim().length < 1) {
        setError("Please tell Ruby your name.");
        return;
      }
      setStep("persona");
    } else if (step === "persona") {
      setStep("internet");
    } else if (step === "internet") {
      if (internetGranted === null) {
        setError("Please choose Allow or Stay offline.");
        return;
      }
      setStep("pin");
    }
  };

  const chooseInternet = async (granted: boolean) => {
    setInternetGranted(granted);
    await persistOnline(granted);
  };

  const submit = async () => {
    if (!confirming) {
      if (pin.length < 4) {
        setError("PIN must be at least 4 digits");
        return;
      }
      setConfirming(true);
      setError(null);
      return;
    }
    if (confirmPin !== pin) {
      setError("PINs don't match. Try again.");
      setConfirmPin("");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      // Save PIN locally first — lock screen verifies offline.
      await setPinLocal(pin);

      if (internetGranted) {
        // Online flow: create cloud account.
        const user = await RubyAPI.createUser(name.trim(), persona, pin);
        await setUser(user);
        await setOnlineMode(true);
      } else {
        // Offline-only flow: store a fully local user; cloud sync skipped.
        const localUser = {
          id: `local-${Date.now()}`,
          name: name.trim() || "Friend",
          persona,
          online_mode: false,
          created_at: new Date().toISOString(),
        };
        await setUser(localUser);
        await setOnlineMode(false);
      }
      router.replace("/(tabs)");
    } catch (e: any) {
      setError(e?.message ?? "Couldn't set up Ruby.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <LivingRubyAvatar state={internetGranted === false ? "offline" : "online"} size={150} />
          </View>

          {step === "name" && (
            <View style={styles.card} testID="onboarding-step-name">
              <Text style={styles.eyebrow}>Step 1 of 4</Text>
              <Text style={styles.title}>What should Ruby call you?</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Your name"
                placeholderTextColor="rgba(255,255,255,0.35)"
                style={styles.input}
                autoFocus
                maxLength={40}
                returnKeyType="next"
                onSubmitEditing={next}
                testID="onboarding-name-input"
              />
            </View>
          )}

          {step === "persona" && (
            <View style={styles.card} testID="onboarding-step-persona">
              <Text style={styles.eyebrow}>Step 2 of 4</Text>
              <Text style={styles.title}>Choose Ruby&apos;s personality</Text>
              <View style={{ gap: 12, marginTop: 16 }}>
                {PERSONAS.map((p) => {
                  const selected = persona === p.key;
                  return (
                    <Pressable
                      key={p.key}
                      onPress={() => setPersona(p.key)}
                      style={[styles.personaRow, selected && styles.personaRowSelected]}
                      testID={`persona-${p.key}`}
                    >
                      <MaterialCommunityIcons
                        name={p.icon}
                        size={24}
                        color={selected ? "#00E676" : "rgba(255,255,255,0.6)"}
                      />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.personaLabel, selected && { color: "#00E676" }]}>{p.label}</Text>
                        <Text style={styles.personaDesc}>{p.desc}</Text>
                      </View>
                      {selected && <Ionicons name="checkmark-circle" size={22} color="#00E676" />}
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}

          {step === "internet" && (
            <View style={styles.card} testID="onboarding-step-internet">
              <Text style={styles.eyebrow}>Step 3 of 4</Text>
              <Text style={styles.title}>Internet permission</Text>
              <Text style={styles.helper}>
                Ruby never touches the internet without your permission. Allow her to go online for chat
                and image creation, or stay fully offline — you can flip this anytime in Settings.
              </Text>

              <View style={{ gap: 12, marginTop: 18 }}>
                <Pressable
                  onPress={() => chooseInternet(true)}
                  style={[styles.choice, internetGranted === true && styles.choiceSelectedOn]}
                  testID="onboarding-internet-allow"
                >
                  <Ionicons name="wifi" size={22} color={internetGranted === true ? "#00E676" : "rgba(255,255,255,0.7)"} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.choiceLabel, internetGranted === true && { color: "#00E676" }]}>
                      Allow internet
                    </Text>
                    <Text style={styles.choiceDesc}>Ruby can chat, create images, and sync.</Text>
                  </View>
                  {internetGranted === true && <Ionicons name="checkmark-circle" size={22} color="#00E676" />}
                </Pressable>

                <Pressable
                  onPress={() => chooseInternet(false)}
                  style={[styles.choice, internetGranted === false && styles.choiceSelectedOff]}
                  testID="onboarding-internet-deny"
                >
                  <Ionicons name="wifi-outline" size={22} color={internetGranted === false ? "#42A5F5" : "rgba(255,255,255,0.7)"} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.choiceLabel, internetGranted === false && { color: "#42A5F5" }]}>
                      Stay offline
                    </Text>
                    <Text style={styles.choiceDesc}>Local only — chat & image creation paused.</Text>
                  </View>
                  {internetGranted === false && <Ionicons name="checkmark-circle" size={22} color="#42A5F5" />}
                </Pressable>
              </View>
            </View>
          )}

          {step === "pin" && (
            <View style={styles.card} testID="onboarding-step-pin">
              <Text style={styles.eyebrow}>Step 4 of 4</Text>
              <Text style={styles.title}>{confirming ? "Confirm your PIN" : "Set an app lock PIN"}</Text>
              <Text style={styles.helper}>4–6 digits keeps Ruby private.</Text>
              <View style={{ marginTop: 24 }}>
                <PinPad
                  value={confirming ? confirmPin : pin}
                  onChange={confirming ? setConfirmPin : setPin}
                  maxLength={6}
                  testIdPrefix={confirming ? "confirm-pin" : "set-pin"}
                />
              </View>
            </View>
          )}

          {error && <Text style={styles.error} testID="onboarding-error">{error}</Text>}

          <Pressable
            onPress={step === "pin" ? submit : next}
            disabled={busy}
            style={({ pressed }) => [styles.cta, pressed && { opacity: 0.85 }, busy && { opacity: 0.5 }]}
            testID="onboarding-cta"
          >
            {busy ? (
              <ActivityIndicator color="#000" />
            ) : (
              <Text style={styles.ctaText}>
                {step === "pin" ? (confirming ? "Finish" : "Continue") : "Continue"}
              </Text>
            )}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#08080A" },
  scroll: { padding: 24, paddingBottom: 48, alignItems: "center" },
  header: { marginTop: 8, marginBottom: 24 },
  card: { width: "100%", marginBottom: 24 },
  eyebrow: {
    color: "rgba(255,255,255,0.5)",
    fontSize: 11,
    letterSpacing: 2,
    textTransform: "uppercase",
    fontWeight: "600",
    marginBottom: 12,
    textAlign: "center",
  },
  title: { color: "#fff", fontSize: 26, fontWeight: "600", textAlign: "center" },
  helper: { color: "rgba(255,255,255,0.55)", textAlign: "center", marginTop: 10, lineHeight: 20, paddingHorizontal: 4 },
  input: {
    backgroundColor: "rgba(255,255,255,0.06)",
    borderColor: "rgba(255,255,255,0.1)",
    borderWidth: 1,
    color: "#fff",
    fontSize: 18,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 16,
    marginTop: 24,
    textAlign: "center",
  },
  personaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  personaRowSelected: { borderColor: "#00E676", backgroundColor: "rgba(0,230,118,0.08)" },
  personaLabel: { color: "#fff", fontSize: 16, fontWeight: "600" },
  personaDesc: { color: "rgba(255,255,255,0.55)", fontSize: 13, marginTop: 2 },
  choice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 18,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  choiceSelectedOn: { borderColor: "#00E676", backgroundColor: "rgba(0,230,118,0.08)" },
  choiceSelectedOff: { borderColor: "#42A5F5", backgroundColor: "rgba(66,165,245,0.08)" },
  choiceLabel: { color: "#fff", fontSize: 16, fontWeight: "600" },
  choiceDesc: { color: "rgba(255,255,255,0.55)", fontSize: 13, marginTop: 2 },
  cta: {
    backgroundColor: "#00E676",
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 999,
    marginTop: 8,
    minWidth: 220,
    alignItems: "center",
  },
  ctaText: { color: "#000", fontWeight: "700", fontSize: 16, letterSpacing: 0.5 },
  error: { color: "#FF6B6B", marginBottom: 12, textAlign: "center" },
});
