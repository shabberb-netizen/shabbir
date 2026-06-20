import { Ionicons } from "@expo/vector-icons";
import * as Speech from "expo-speech";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ChatMessage, RubyAPI } from "@/src/api/client";
import LivingRubyAvatar, { RubyState } from "@/src/components/LivingRubyAvatar";
import { useUser } from "@/src/contexts/UserContext";
import { createVoiceInput, isVoiceInputSupported, VoiceInputHandle } from "@/src/lib/voiceInput";

export default function ChatScreen() {
  const { user, onlineMode } = useUser();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [state, setState] = useState<RubyState>("online");
  const [error, setError] = useState<string | null>(null);
  const [ttsOn, setTtsOn] = useState(true);
  const [listening, setListening] = useState(false);
  const voiceRef = useRef<VoiceInputHandle | null>(null);
  const listRef = useRef<FlatList<ChatMessage>>(null);
  const voiceSupported = isVoiceInputSupported();

  useEffect(() => {
    if (!user) return;
    setState(onlineMode ? "online" : "offline");
    if (onlineMode) {
      RubyAPI.chatHistory(user.id).then(setMessages).catch(() => {});
    }
  }, [user, onlineMode]);

  useEffect(() => {
    return () => {
      Speech.stop();
    };
  }, []);

  const speak = (text: string) => {
    if (!ttsOn) return;
    setState("speaking");
    Speech.stop();
    Speech.speak(text, {
      pitch: 1.15,
      rate: 0.96,
      onDone: () => setState(onlineMode ? "online" : "offline"),
      onStopped: () => setState(onlineMode ? "online" : "offline"),
      onError: () => setState(onlineMode ? "online" : "offline"),
    });
  };

  const send = useCallback(async () => {
    if (!user || !input.trim() || busy) return;
    if (!onlineMode) {
      setError("Ruby is offline. Turn on internet permission in Settings to chat.");
      return;
    }
    const text = input.trim();
    setInput("");
    setError(null);
    const userMsg: ChatMessage = {
      id: `local-${Date.now()}`,
      user_id: user.id,
      role: "user",
      text,
      created_at: new Date().toISOString(),
    };
    setMessages((m) => [...m, userMsg]);
    setBusy(true);
    setState("thinking");
    try {
      const reply = await RubyAPI.chatSend(user.id, text);
      setMessages((m) => [...m, reply]);
      speak(reply.text);
    } catch (e: any) {
      setError(e?.message ?? "Ruby couldn't reply.");
      setState(onlineMode ? "online" : "offline");
    } finally {
      setBusy(false);
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
    }
  }, [user, input, busy, ttsOn, onlineMode]); // eslint-disable-line react-hooks/exhaustive-deps

  const sendText = async (text: string) => {
    if (!user || !text.trim() || busy) return;
    if (!onlineMode) {
      setError("Ruby is offline. Turn on internet permission in Settings to chat.");
      return;
    }
    setInput("");
    setError(null);
    const userMsg: ChatMessage = {
      id: `local-${Date.now()}`,
      user_id: user.id,
      role: "user",
      text,
      created_at: new Date().toISOString(),
    };
    setMessages((m) => [...m, userMsg]);
    setBusy(true);
    setState("thinking");
    try {
      const reply = await RubyAPI.chatSend(user.id, text);
      setMessages((m) => [...m, reply]);
      speak(reply.text);
    } catch (e: any) {
      setError(e?.message ?? "Ruby couldn't reply.");
      setState(onlineMode ? "online" : "offline");
    } finally {
      setBusy(false);
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
    }
  };

  const toggleVoice = () => {
    if (!voiceSupported) {
      setError("Voice input needs the Android APK build. You can type to Ruby right now.");
      return;
    }
    if (voiceRef.current?.isListening()) {
      voiceRef.current.stop();
      return;
    }
    Speech.stop();
    const handle = createVoiceInput({
      lang: "en-US",
      onStart: () => {
        setListening(true);
        setState("listening");
        setError(null);
      },
      onEnd: () => {
        setListening(false);
        setState(onlineMode ? "online" : "offline");
      },
      onError: (msg) => {
        setListening(false);
        setError(msg === "not-allowed"
          ? "Microphone permission denied. Allow it in your browser/device."
          : `Voice: ${msg}`);
        setState(onlineMode ? "online" : "offline");
      },
      onResult: (text, final) => {
        setInput(text);
        if (final && text.trim()) {
          setTimeout(() => sendText(text.trim()), 50);
        }
      },
    });
    voiceRef.current = handle;
    handle.start();
  };

  const renderItem = ({ item }: { item: ChatMessage }) => {
    const isUser = item.role === "user";
    return (
      <View style={[styles.row, isUser ? styles.rowRight : styles.rowLeft]} testID={`chat-bubble-${item.role}`}>
        <View style={[styles.bubble, isUser ? styles.bubbleUser : styles.bubbleRuby]}>
          <Text style={isUser ? styles.bubbleTextUser : styles.bubbleTextRuby}>{item.text}</Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]} testID="chat-screen">
      <View style={styles.header}>
        <LivingRubyAvatar state={state} size={86} />
        <View style={{ flex: 1, marginLeft: 16 }}>
          <Text style={styles.title}>Ruby</Text>
          <Text style={styles.subtitle}>
            {state === "thinking" ? "Thinking…" : state === "speaking" ? "Speaking…" : state === "offline" ? "Offline" : "Online"}
          </Text>
        </View>
        <Pressable
          onPress={() => {
            if (ttsOn) Speech.stop();
            setTtsOn((v) => !v);
          }}
          style={styles.iconBtn}
          testID="chat-tts-toggle"
        >
          <Ionicons name={ttsOn ? "volume-high" : "volume-mute"} size={22} color={ttsOn ? "#00E676" : "rgba(255,255,255,0.5)"} />
        </Pressable>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
      >
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => m.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyText}>
                Say hi to Ruby — try &quot;How are you feeling tonight?&quot;
              </Text>
            </View>
          }
        />

        {error && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText} testID="chat-error">{error}</Text>
          </View>
        )}

        <View style={styles.inputRow}>
          <Pressable
            onPress={toggleVoice}
            style={({ pressed }) => [
              styles.micBtn,
              listening && styles.micBtnActive,
              pressed && { opacity: 0.85 },
            ]}
            testID="chat-mic-button"
          >
            <Ionicons
              name={listening ? "mic" : voiceSupported ? "mic-outline" : "mic-off-outline"}
              size={20}
              color={listening ? "#000" : voiceSupported ? "#00E676" : "rgba(255,255,255,0.4)"}
            />
          </Pressable>
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder={listening ? "Listening…" : "Tell Ruby anything…"}
            placeholderTextColor="rgba(255,255,255,0.35)"
            style={styles.input}
            multiline
            maxLength={2000}
            editable={!busy}
            onSubmitEditing={send}
            testID="chat-input"
          />
          <Pressable
            onPress={send}
            disabled={busy || !input.trim()}
            style={({ pressed }) => [
              styles.sendBtn,
              (busy || !input.trim()) && { opacity: 0.4 },
              pressed && { opacity: 0.8 },
            ]}
            testID="chat-send-button"
          >
            {busy ? <ActivityIndicator color="#000" /> : <Ionicons name="send" size={20} color="#000" />}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#08080A" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.06)",
  },
  title: { color: "#fff", fontSize: 20, fontWeight: "600" },
  subtitle: { color: "rgba(255,255,255,0.5)", fontSize: 12, marginTop: 2, letterSpacing: 1 },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.06)",
    alignItems: "center",
    justifyContent: "center",
  },
  list: { padding: 16, paddingBottom: 12, gap: 10 },
  row: { width: "100%", flexDirection: "row" },
  rowLeft: { justifyContent: "flex-start" },
  rowRight: { justifyContent: "flex-end" },
  bubble: { maxWidth: "82%", paddingVertical: 10, paddingHorizontal: 14, borderRadius: 18 },
  bubbleUser: { backgroundColor: "#00E676", borderBottomRightRadius: 4 },
  bubbleRuby: {
    backgroundColor: "rgba(255,255,255,0.07)",
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: "rgba(0,230,118,0.18)",
  },
  bubbleTextUser: { color: "#000", fontSize: 15, lineHeight: 21 },
  bubbleTextRuby: { color: "#fff", fontSize: 15, lineHeight: 21 },
  empty: { paddingVertical: 48, alignItems: "center" },
  emptyText: { color: "rgba(255,255,255,0.45)", textAlign: "center", paddingHorizontal: 32 },
  errorBox: { paddingHorizontal: 16, paddingBottom: 6 },
  errorText: { color: "#FF6B6B", fontSize: 13 },
  inputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    padding: 12,
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.06)",
    backgroundColor: "#0d0d10",
  },
  input: {
    flex: 1,
    color: "#fff",
    fontSize: 15,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === "ios" ? 12 : 8,
    maxHeight: 120,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#00E676",
    alignItems: "center",
    justifyContent: "center",
  },
  micBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(0,230,118,0.12)",
    borderWidth: 1,
    borderColor: "rgba(0,230,118,0.35)",
    alignItems: "center",
    justifyContent: "center",
  },
  micBtnActive: {
    backgroundColor: "#FF3B30",
    borderColor: "#FF3B30",
  },
});
