import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { RubyAPI } from "@/src/api/client";
import LivingRubyAvatar from "@/src/components/LivingRubyAvatar";
import PinPad from "@/src/components/PinPad";
import { useUser } from "@/src/contexts/UserContext";

export default function Lock() {
  const { user, signOut } = useUser();
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  const tryUnlock = async (value: string) => {
    if (!user) {
      router.replace("/onboarding");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await RubyAPI.login(user.id, value);
      router.replace("/(tabs)");
    } catch (e: any) {
      setError("Wrong PIN, try again.");
      setPin("");
    } finally {
      setBusy(false);
    }
  };

  const onChange = (v: string) => {
    setPin(v);
    if (v.length >= 4 && v.length <= 6 && !busy) {
      // auto-attempt at 4 digits, but allow longer
      // we'll only auto-submit when user types a full 4
      if (v.length === 4) tryUnlock(v);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]} testID="lock-screen">
      <View style={styles.top}>
        <LivingRubyAvatar state={user?.online_mode ? "online" : "offline"} size={140} />
        <Text style={styles.hello}>Hi {user?.name ?? "Friend"}</Text>
        <Text style={styles.sub}>Enter PIN to wake Ruby</Text>
      </View>
      <View style={styles.middle}>
        <PinPad value={pin} onChange={onChange} maxLength={6} testIdPrefix="lock-pin" />
        {error && <Text style={styles.error}>{error}</Text>}
        <Pressable
          onPress={() => tryUnlock(pin)}
          disabled={pin.length < 4 || busy}
          style={({ pressed }) => [
            styles.cta,
            (pin.length < 4 || busy) && { opacity: 0.4 },
            pressed && { opacity: 0.8 },
          ]}
          testID="lock-unlock-button"
        >
          <Text style={styles.ctaText}>Unlock</Text>
        </Pressable>
        <Pressable onPress={signOut} testID="lock-switch-user">
          <Text style={styles.switchText}>Reset & start over</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#08080A", paddingHorizontal: 24 },
  top: { alignItems: "center", marginTop: 24 },
  hello: { color: "#fff", fontSize: 24, fontWeight: "500", marginTop: 28 },
  sub: { color: "rgba(255,255,255,0.5)", marginTop: 6, letterSpacing: 2, fontSize: 12, textTransform: "uppercase" },
  middle: { flex: 1, alignItems: "center", justifyContent: "center", gap: 16 },
  error: { color: "#FF6B6B", marginTop: 4 },
  cta: {
    backgroundColor: "#00E676",
    paddingVertical: 14,
    paddingHorizontal: 48,
    borderRadius: 999,
    marginTop: 8,
  },
  ctaText: { color: "#000", fontWeight: "700", fontSize: 15, letterSpacing: 0.5 },
  switchText: { color: "rgba(255,255,255,0.4)", fontSize: 13, marginTop: 16 },
});
