import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

interface Props {
  value: string;
  onChange: (next: string) => void;
  maxLength?: number;
  testIdPrefix?: string;
}

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "back"] as const;

export default function PinPad({ value, onChange, maxLength = 6, testIdPrefix = "pin" }: Props) {
  const press = (k: string) => {
    if (k === "back") {
      onChange(value.slice(0, -1));
      return;
    }
    if (value.length >= maxLength) return;
    onChange(value + k);
  };

  return (
    <View style={styles.wrap} testID={`${testIdPrefix}-pad`}>
      <View style={styles.dots}>
        {Array.from({ length: maxLength }).map((_, i) => {
          const filled = i < value.length;
          return (
            <View
              key={i}
              style={[styles.dot, filled && styles.dotFilled]}
              testID={`${testIdPrefix}-dot-${i}`}
            />
          );
        })}
      </View>
      <View style={styles.grid}>
        {KEYS.map((k, idx) => {
          if (k === "") return <View key={idx} style={styles.key} />;
          return (
            <Pressable
              key={idx}
              onPress={() => press(k)}
              style={({ pressed }) => [styles.key, pressed && styles.keyPressed]}
              testID={`${testIdPrefix}-key-${k}`}
            >
              {k === "back" ? (
                <Ionicons name="backspace-outline" size={26} color="#fff" />
              ) : (
                <Text style={styles.keyText}>{k}</Text>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", width: "100%" },
  dots: { flexDirection: "row", gap: 16, marginBottom: 36 },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.4)",
  },
  dotFilled: { backgroundColor: "#00E676", borderColor: "#00E676" },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    width: 280,
    justifyContent: "space-between",
    rowGap: 16,
  },
  key: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  keyPressed: { backgroundColor: "rgba(0,230,118,0.18)" },
  keyText: { color: "#fff", fontSize: 28, fontWeight: "300" },
});
