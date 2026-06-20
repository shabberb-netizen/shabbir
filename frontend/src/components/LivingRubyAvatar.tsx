import React, { useEffect, useRef } from "react";
import { Animated, Easing, Image, StyleSheet, Text, View } from "react-native";

export type RubyState = "online" | "offline" | "listening" | "thinking" | "speaking";

const COLORS = {
  online: "#00E676",
  offline: "#42A5F5",
  listening: "#FF3B30",
  thinking: "#FFD700",
  speaking: "#FF8FAB",
};

interface Props {
  state: RubyState;
  size?: number;
  label?: string;
}

export default function LivingRubyAvatar({ state, size = 220, label }: Props) {
  const scale = useRef(new Animated.Value(1)).current;
  const glow = useRef(new Animated.Value(0.6)).current;
  const orbit = useRef(new Animated.Value(0)).current;
  const speakPulse = useRef(new Animated.Value(0)).current;

  const color = COLORS[state];

  // breathing
  useEffect(() => {
    const speed = state === "listening" ? 700 : state === "speaking" ? 380 : 1700;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scale, { toValue: 1.04, duration: speed, useNativeDriver: true, easing: Easing.inOut(Easing.ease) }),
        Animated.timing(scale, { toValue: 0.97, duration: speed, useNativeDriver: true, easing: Easing.inOut(Easing.ease) }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [state, scale]);

  // glow pulse
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(glow, { toValue: 1, duration: 1400, useNativeDriver: false }),
        Animated.timing(glow, { toValue: 0.55, duration: 1400, useNativeDriver: false }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [glow]);

  // orbit dot when thinking
  useEffect(() => {
    if (state !== "thinking") {
      orbit.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(orbit, { toValue: 1, duration: 2400, useNativeDriver: true, easing: Easing.linear }),
    );
    loop.start();
    return () => loop.stop();
  }, [state, orbit]);

  // speaking lip-sync pulse (subtle scale on top of breath)
  useEffect(() => {
    if (state !== "speaking") {
      speakPulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(speakPulse, { toValue: 1, duration: 160, useNativeDriver: true }),
        Animated.timing(speakPulse, { toValue: 0.15, duration: 200, useNativeDriver: true }),
        Animated.timing(speakPulse, { toValue: 0.8, duration: 180, useNativeDriver: true }),
        Animated.timing(speakPulse, { toValue: 0.1, duration: 220, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [state, speakPulse]);

  const spin = orbit.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });
  const speakingScale = speakPulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.025] });
  const speakingHalo = speakPulse.interpolate({ inputRange: [0, 1], outputRange: [0.15, 0.42] });

  const ringSize = size * 0.96;

  return (
    <View style={[styles.container, { width: size, height: size }]} testID="living-ruby-avatar">
      {/* Outer state-tinted glow */}
      <Animated.View
        style={[
          styles.glow,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: color,
            opacity: glow.interpolate({ inputRange: [0, 1], outputRange: [0.1, 0.32] }),
          },
        ]}
      />

      {/* Speaking halo */}
      {state === "speaking" && (
        <Animated.View
          style={[
            styles.glow,
            {
              width: size * 1.05,
              height: size * 1.05,
              borderRadius: size,
              backgroundColor: "#FF8FAB",
              opacity: speakingHalo,
            },
          ]}
        />
      )}

      {/* Rotating gold orbit dot (thinking) */}
      <Animated.View
        style={[
          styles.orbit,
          {
            width: ringSize,
            height: ringSize,
            borderRadius: ringSize / 2,
            borderColor: state === "thinking" ? "rgba(255,215,0,0.35)" : "transparent",
            transform: [{ rotate: spin }],
          },
        ]}
      >
        {state === "thinking" && <View style={styles.orbitDot} />}
      </Animated.View>

      {/* State-color ring (subtle outline) */}
      <Animated.View
        style={[
          styles.stateRing,
          {
            width: ringSize,
            height: ringSize,
            borderRadius: ringSize / 2,
            borderColor: color,
            shadowColor: color,
            transform: [{ scale }],
          },
        ]}
      />

      {/* The actual Ruby image */}
      <Animated.View
        style={[
          styles.imageWrap,
          {
            width: size * 0.92,
            height: size * 0.92,
            borderRadius: (size * 0.92) / 2,
            shadowColor: color,
            transform: [{ scale: Animated.multiply(scale, speakingScale) }],
          },
        ]}
      >
        <Image
          source={require("../../assets/images/ruby-avatar.png")}
          style={styles.image}
          resizeMode="cover"
        />
      </Animated.View>

      {label ? <Text style={styles.label} testID="ruby-state-label">{label}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: "center", justifyContent: "center" },
  glow: { position: "absolute" },
  stateRing: {
    position: "absolute",
    borderWidth: 1.5,
    shadowOpacity: 0.7,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 0 },
    elevation: 14,
  },
  orbit: {
    position: "absolute",
    borderWidth: 1,
    alignItems: "center",
  },
  orbitDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: -5,
    backgroundColor: "#FFD700",
    shadowColor: "#FFD700",
    shadowOpacity: 1,
    shadowRadius: 12,
  },
  imageWrap: {
    overflow: "hidden",
    backgroundColor: "#08080A",
    shadowOpacity: 0.7,
    shadowRadius: 24,
  },
  image: { width: "100%", height: "100%" },
  label: {
    position: "absolute",
    bottom: -28,
    color: "rgba(255,255,255,0.6)",
    fontSize: 12,
    letterSpacing: 1.5,
    textTransform: "uppercase",
    fontWeight: "600",
  },
});
