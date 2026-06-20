import React, { useEffect, useMemo, useRef } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";

interface Props {
  count?: number;
  /** absolute-fills its parent by default */
  style?: object;
  tone?: "emerald" | "blue" | "gold";
}

const PALETTE = {
  emerald: ["#00E676", "#FFD700", "#FFFFFF"],
  blue: ["#42A5F5", "#9FC9FF", "#FFFFFF"],
  gold: ["#FFD700", "#FFE082", "#FFFFFF"],
};

interface Particle {
  left: number;
  top: number;
  size: number;
  color: string;
  duration: number;
  delay: number;
  drift: number;
  opacity: Animated.Value;
  ty: Animated.Value;
}

function rand(min: number, max: number) {
  return Math.random() * (max - min) + min;
}

export default function RubyParticles({ count = 22, style, tone = "emerald" }: Props) {
  const colors = PALETTE[tone];

  const particles = useMemo<Particle[]>(() => {
    return Array.from({ length: count }).map(() => ({
      left: rand(0, 100),
      top: rand(0, 100),
      size: rand(1.4, 3.6),
      color: colors[Math.floor(Math.random() * colors.length)],
      duration: rand(3400, 6800),
      delay: rand(0, 3000),
      drift: rand(-26, 26),
      opacity: new Animated.Value(0),
      ty: new Animated.Value(0),
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, tone]);

  const loopsRef = useRef<Animated.CompositeAnimation[]>([]);

  useEffect(() => {
    loopsRef.current.forEach((l) => l.stop());
    loopsRef.current = particles.map((p) => {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.delay(p.delay),
          Animated.parallel([
            Animated.sequence([
              Animated.timing(p.opacity, {
                toValue: rand(0.5, 0.95),
                duration: p.duration / 2,
                useNativeDriver: true,
                easing: Easing.inOut(Easing.ease),
              }),
              Animated.timing(p.opacity, {
                toValue: 0,
                duration: p.duration / 2,
                useNativeDriver: true,
                easing: Easing.inOut(Easing.ease),
              }),
            ]),
            Animated.timing(p.ty, {
              toValue: p.drift,
              duration: p.duration,
              useNativeDriver: true,
              easing: Easing.inOut(Easing.ease),
            }),
          ]),
          Animated.timing(p.ty, { toValue: 0, duration: 0, useNativeDriver: true }),
        ]),
      );
      loop.start();
      return loop;
    });
    return () => {
      loopsRef.current.forEach((l) => l.stop());
    };
  }, [particles]);

  return (
    <View pointerEvents="none" style={[styles.layer, style]}>
      {particles.map((p, i) => (
        <Animated.View
          key={i}
          style={{
            position: "absolute",
            left: `${p.left}%`,
            top: `${p.top}%`,
            width: p.size,
            height: p.size,
            borderRadius: p.size / 2,
            backgroundColor: p.color,
            opacity: p.opacity,
            transform: [{ translateY: p.ty }],
            shadowColor: p.color,
            shadowOpacity: 0.8,
            shadowRadius: p.size * 2,
          }}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
});
