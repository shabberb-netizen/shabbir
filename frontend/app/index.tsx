import { useRouter } from "expo-router";
import { useEffect } from "react";
import { ActivityIndicator, Image, StyleSheet, View } from "react-native";

import RubyParticles from "@/src/components/RubyParticles";
import { useUser } from "@/src/contexts/UserContext";

export default function Splash() {
  const { user, loading } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    const t = setTimeout(() => {
      if (!user) router.replace("/onboarding");
      else router.replace("/lock");
    }, 1100);
    return () => clearTimeout(t);
  }, [user, loading, router]);

  return (
    <View style={styles.container} testID="splash-screen">
      <RubyParticles count={34} tone="emerald" />
      <Image
        source={require("../assets/images/ruby-logo.png")}
        style={styles.logo}
        resizeMode="contain"
      />
      <ActivityIndicator color="#00E676" style={styles.loader} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#08080A",
    alignItems: "center",
    justifyContent: "center",
  },
  logo: { width: "100%", height: "100%" },
  loader: { position: "absolute", bottom: 80 },
});
