import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { GalleryItem, RubyAPI } from "@/src/api/client";
import { useUser } from "@/src/contexts/UserContext";

const STYLES: { key: string; label: string }[] = [
  { key: "realistic", label: "Realistic" },
  { key: "anime", label: "Anime" },
  { key: "neon", label: "Neon" },
  { key: "romantic", label: "Romantic" },
  { key: "fashion", label: "Fashion" },
  { key: "cinematic", label: "Cinematic" },
];

type Mode = "generate" | "edit";

export default function StudioScreen() {
  const { user } = useUser();
  const [mode, setMode] = useState<Mode>("generate");
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState("romantic");
  const [refImage, setRefImage] = useState<string | null>(null); // base64, no prefix
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [viewing, setViewing] = useState<GalleryItem | null>(null);

  const reload = useCallback(async () => {
    if (!user) return;
    try {
      const g = await RubyAPI.gallery(user.id);
      setItems(g);
    } catch {
      // ignore
    }
  }, [user]);

  useEffect(() => {
    reload();
  }, [reload]);

  const pickImage = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setError("Photos permission required to edit images.");
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      base64: true,
      quality: 0.85,
      allowsEditing: false,
    });
    if (!res.canceled && res.assets[0]?.base64) {
      setRefImage(res.assets[0].base64);
      setError(null);
    }
  };

  const generate = async () => {
    if (!user || !prompt.trim() || busy) return;
    if (!onlineMode) {
      setError("Ruby is offline. Turn on internet permission in Settings to create images.");
      return;
    }
    if (mode === "edit" && !refImage) {
      setError("Pick a photo to edit first.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const item =
        mode === "edit"
          ? await RubyAPI.imageEdit(user.id, prompt.trim(), refImage!)
          : await RubyAPI.imageGenerate(user.id, prompt.trim(), style);
      setItems((p) => [item, ...p]);
      setPrompt("");
      if (mode === "edit") setRefImage(null);
    } catch (e: any) {
      setError(e?.message ?? "Couldn't create image.");
    } finally {
      setBusy(false);
    }
  };

  const deleteItem = async (id: string) => {
    try {
      if (onlineMode) await RubyAPI.galleryDelete(id);
      setItems((p) => p.filter((i) => i.id !== id));
      setViewing(null);
    } catch {
      // ignore
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]} testID="studio-screen">
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>Image Studio</Text>
          <Text style={styles.subtitle}>Powered by Nano Banana · clothed & tasteful only</Text>

          <View style={styles.modeRow}>
            {(["generate", "edit"] as Mode[]).map((m) => (
              <Pressable
                key={m}
                onPress={() => setMode(m)}
                style={[styles.modeBtn, mode === m && styles.modeBtnActive]}
                testID={`studio-mode-${m}`}
              >
                <Text style={[styles.modeText, mode === m && styles.modeTextActive]}>
                  {m === "generate" ? "Create" : "Edit Photo"}
                </Text>
              </Pressable>
            ))}
          </View>

          {mode === "edit" && (
            <Pressable
              onPress={pickImage}
              style={styles.picker}
              testID="studio-pick-image"
            >
              {refImage ? (
                <Image source={{ uri: `data:image/jpeg;base64,${refImage}` }} style={styles.refPreview} />
              ) : (
                <View style={styles.pickerEmpty}>
                  <Ionicons name="image" size={28} color="rgba(255,255,255,0.5)" />
                  <Text style={styles.pickerText}>Pick a photo to edit</Text>
                </View>
              )}
              {refImage && (
                <Pressable onPress={() => setRefImage(null)} style={styles.refClear} testID="studio-clear-image">
                  <Ionicons name="close" size={18} color="#fff" />
                </Pressable>
              )}
            </Pressable>
          )}

          <TextInput
            value={prompt}
            onChangeText={setPrompt}
            placeholder={
              mode === "edit"
                ? "Describe the change… e.g. add a red dress, romantic sunset background"
                : "Describe what you want Ruby to create…"
            }
            placeholderTextColor="rgba(255,255,255,0.35)"
            style={styles.prompt}
            multiline
            testID="studio-prompt-input"
          />

          {mode === "generate" && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsRow}
              testID="studio-style-row"
            >
              {STYLES.map((s) => {
                const active = style === s.key;
                return (
                  <Pressable
                    key={s.key}
                    onPress={() => setStyle(s.key)}
                    style={[styles.chip, active && styles.chipActive]}
                    testID={`studio-style-${s.key}`}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{s.label}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}

          {error && <Text style={styles.error} testID="studio-error">{error}</Text>}

          <Pressable
            onPress={generate}
            disabled={busy || !prompt.trim()}
            style={({ pressed }) => [
              styles.cta,
              (busy || !prompt.trim()) && { opacity: 0.4 },
              pressed && { opacity: 0.85 },
            ]}
            testID="studio-create-button"
          >
            {busy ? (
              <ActivityIndicator color="#000" />
            ) : (
              <>
                <MaterialCommunityIcons name="sparkles" size={20} color="#000" />
                <Text style={styles.ctaText}>{mode === "edit" ? "Edit with Ruby" : "Create"}</Text>
              </>
            )}
          </Pressable>

          <Text style={styles.galleryTitle}>Your Gallery</Text>
          {items.length === 0 ? (
            <Text style={styles.galleryEmpty}>Nothing yet. Create your first image above.</Text>
          ) : (
            <FlatList
              data={items}
              keyExtractor={(i) => i.id}
              numColumns={2}
              scrollEnabled={false}
              columnWrapperStyle={{ gap: 10 }}
              contentContainerStyle={{ gap: 10 }}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => setViewing(item)}
                  style={styles.galleryCell}
                  testID={`gallery-item-${item.id}`}
                >
                  <Image
                    source={{ uri: `data:image/png;base64,${item.image_base64}` }}
                    style={styles.galleryImg}
                  />
                </Pressable>
              )}
            />
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal visible={!!viewing} transparent animationType="fade" onRequestClose={() => setViewing(null)}>
        <View style={styles.modalBg}>
          {viewing && (
            <View style={styles.modalCard}>
              <Image
                source={{ uri: `data:image/png;base64,${viewing.image_base64}` }}
                style={styles.modalImg}
                resizeMode="contain"
              />
              <Text style={styles.modalPrompt}>{viewing.prompt}</Text>
              <View style={{ flexDirection: "row", gap: 12 }}>
                <Pressable
                  onPress={() => setViewing(null)}
                  style={styles.modalBtn}
                  testID="gallery-close"
                >
                  <Text style={styles.modalBtnText}>Close</Text>
                </Pressable>
                <Pressable
                  onPress={() => deleteItem(viewing.id)}
                  style={[styles.modalBtn, styles.modalBtnDanger]}
                  testID="gallery-delete"
                >
                  <Text style={[styles.modalBtnText, { color: "#fff" }]}>Delete</Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#08080A" },
  scroll: { padding: 20, paddingBottom: 60 },
  title: { color: "#fff", fontSize: 26, fontWeight: "600" },
  subtitle: { color: "rgba(255,255,255,0.5)", marginTop: 4, fontSize: 12, letterSpacing: 1 },
  modeRow: {
    flexDirection: "row",
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 999,
    padding: 4,
    marginTop: 24,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  modeBtn: { flex: 1, paddingVertical: 10, borderRadius: 999, alignItems: "center" },
  modeBtnActive: { backgroundColor: "#00E676" },
  modeText: { color: "rgba(255,255,255,0.6)", fontWeight: "600", fontSize: 13, letterSpacing: 0.5 },
  modeTextActive: { color: "#000" },
  picker: {
    marginTop: 16,
    height: 200,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  pickerEmpty: { alignItems: "center", gap: 8 },
  pickerText: { color: "rgba(255,255,255,0.5)", fontSize: 13 },
  refPreview: { width: "100%", height: "100%" },
  refClear: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(0,0,0,0.6)",
    alignItems: "center",
    justifyContent: "center",
  },
  prompt: {
    marginTop: 16,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderColor: "rgba(255,255,255,0.1)",
    borderWidth: 1,
    color: "#fff",
    fontSize: 15,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 16,
    minHeight: 90,
    textAlignVertical: "top",
  },
  chipsRow: { gap: 8, paddingVertical: 14, paddingHorizontal: 2 },
  chip: {
    paddingHorizontal: 14,
    height: 36,
    justifyContent: "center",
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    flexShrink: 0,
  },
  chipActive: { backgroundColor: "rgba(0,230,118,0.18)", borderColor: "#00E676" },
  chipText: { color: "rgba(255,255,255,0.7)", fontSize: 13, fontWeight: "600" },
  chipTextActive: { color: "#00E676" },
  error: { color: "#FF6B6B", marginTop: 12 },
  cta: {
    flexDirection: "row",
    backgroundColor: "#00E676",
    paddingVertical: 16,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 18,
  },
  ctaText: { color: "#000", fontWeight: "700", fontSize: 15 },
  galleryTitle: { color: "#fff", fontSize: 18, fontWeight: "600", marginTop: 32, marginBottom: 12 },
  galleryEmpty: { color: "rgba(255,255,255,0.5)", fontSize: 13 },
  galleryCell: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 14,
    overflow: "hidden",
    backgroundColor: "rgba(255,255,255,0.05)",
  },
  galleryImg: { width: "100%", height: "100%" },
  modalBg: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.92)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  modalCard: { width: "100%", alignItems: "center", gap: 16 },
  modalImg: { width: "100%", height: 380, borderRadius: 18 },
  modalPrompt: { color: "rgba(255,255,255,0.7)", textAlign: "center", paddingHorizontal: 16 },
  modalBtn: {
    paddingVertical: 12,
    paddingHorizontal: 22,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  modalBtnDanger: { backgroundColor: "#7A1F1F" },
  modalBtnText: { color: "#fff", fontWeight: "600" },
});
ntWeight: "600" },
});
