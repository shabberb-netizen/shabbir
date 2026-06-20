import React, { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, View, Text } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";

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
  const lip = useRef(new Animated.Value(0)).current;

  const color = COLORS[state];

  // breathing
  useEffect(() => {
    const speed = state === "listening" ? 700 : state === "speaking" ? 350 : 1600;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scale, { toValue: 1.05, duration: speed, useNativeDriver: true, easing: Easing.inOut(Easing.ease) }),
        Animated.timing(scale, { toValue: 0.96, duration: speed, useNativeDriver: true, easing: Easing.inOut(Easing.ease) }),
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

  // orbit when thinking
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

  // lip-sync when speaking
  useEffect(() => {
    if (state !== "speaking") {
      lip.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(lip, { toValue: 1, duration: 180, useNativeDriver: true }),
        Animated.timing(lip, { toValue: 0.2, duration: 180, useNativeDriver: true }),
        Animated.timing(lip, { toValue: 0.8, duration: 220, useNativeDriver: true }),
        Animated.timing(lip, { toValue: 0.1, duration: 200, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [state, lip]);

  const spin = orbit.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });
  const lipScaleY = lip.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1.4] });

  const innerSize = size * 0.6;
  const ringSize = size * 0.92;

  return (
    <View style={[styles.container, { width: size, height: size }]} testID="living-ruby-avatar">
      {/* Outer glow */}
      <Animated.View
        style={[
          styles.glow,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: color,
            opacity: glow.interpolate({ inputRange: [0, 1], outputRange: [0.08, 0.28] }),
          },
        ]}
      />
      {/* Orbit ring (thinking) */}
      <Animated.View
        style={[
          styles.orbit,
          {
            width: ringSize,
            height: ringSize,
            borderRadius: ringSize / 2,
            borderColor: state === "thinking" ? COLORS.thinking : "transparent",
            transform: [{ rotate: spin }],
          },
        ]}
      >
        {state === "thinking" && <View style={[styles.orbitDot, { backgroundColor: COLORS.thinking }]} />}
      </Animated.View>

      {/* Ring */}
      <Animated.View
        style={[
          styles.ring,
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

      {/* Inner avatar core */}
      <Animated.View
        style={[
          styles.core,
          {
            width: innerSize,
            height: innerSize,
            borderRadius: innerSize / 2,
            transform: [{ scale }],
            shadowColor: color,
          },
        ]}
      >
        <MaterialCommunityIcons name="diamond-stone" size={innerSize * 0.42} color={color} />
        {/* Lips */}
        <Animated.View
          style={[
            styles.lips,
            {
              backgroundColor: state === "speaking" ? "#FF8FAB" : "rgba(255,143,171,0.5)",
              transform: [{ scaleY: lipScaleY }],
              width: innerSize * 0.34,
            },
          ]}
        />
      </Animated.View>

      {label ? <Text style={styles.label} testID="ruby-state-label">{label}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: "center", justifyContent: "center" },
  glow: { position: "absolute" },
  ring: {
    position: "absolute",
    borderWidth: 2,
    shadowOpacity: 0.8,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 0 },
    elevation: 12,
  },
  orbit: {
    position: "absolute",
    borderWidth: 1.5,
    alignItems: "center",
  },
  orbitDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: -5,
    shadowColor: "#FFD700",
    shadowOpacity: 1,
    shadowRadius: 10,
  },
  core: {
    backgroundColor: "#121216",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    shadowOpacity: 0.6,
    shadowRadius: 18,
  },
  lips: {
    height: 5,
    borderRadius: 4,
    marginTop: 10,
  },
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
