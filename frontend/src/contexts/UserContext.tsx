import * as Crypto from "expo-crypto";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { isOnline as readOnline, RubyAPI, setOnlineMode as persistOnline, User } from "@/src/api/client";
import { storage } from "@/src/utils/storage";

interface UserCtx {
  user: User | null;
  onlineMode: boolean;
  loading: boolean;
  refresh: () => Promise<void>;
  setUser: (u: User | null) => Promise<void>;
  setOnlineMode: (v: boolean) => Promise<void>;
  verifyPin: (pin: string) => Promise<boolean>;
  setPinLocal: (pin: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const Ctx = createContext<UserCtx | null>(null);
const USER_ID_KEY = "ruby.user_id";
const USER_CACHE_KEY = "ruby.user_cache";
const PIN_KEY = "ruby.pin_hash"; // SecureStore

async function sha256(text: string): Promise<string> {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, text);
}

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [onlineMode, setOnlineModeState] = useState<boolean>(false);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const id = await storage.getItem<string>(USER_ID_KEY, "");
    const cached = await storage.getItem<string>(USER_CACHE_KEY, "");
    const online = await readOnline();
    setOnlineModeState(online);

    if (cached) {
      try {
        setUserState(JSON.parse(cached));
      } catch {
        // ignore
      }
    }

    if (!id) {
      setUserState(null);
      setLoading(false);
      return;
    }

    if (online) {
      try {
        const u = await RubyAPI.getUser(id);
        setUserState(u);
        await storage.setItem(USER_CACHE_KEY, JSON.stringify(u));
      } catch {
        // fall back to cache; do not wipe user just because network failed
      }
    }
    setLoading(false);
  }, []);

  const setUser = useCallback(async (u: User | null) => {
    setUserState(u);
    if (u) {
      await storage.setItem(USER_ID_KEY, u.id);
      await storage.setItem(USER_CACHE_KEY, JSON.stringify(u));
    } else {
      await storage.removeItem(USER_ID_KEY);
      await storage.removeItem(USER_CACHE_KEY);
    }
  }, []);

  const setOnlineMode = useCallback(
    async (v: boolean) => {
      await persistOnline(v);
      setOnlineModeState(v);
      // Mirror to backend only if we just switched ON (so the call is legal).
      if (v && user) {
        try {
          const u = await RubyAPI.updateUser(user.id, { online_mode: true });
          setUserState(u);
          await storage.setItem(USER_CACHE_KEY, JSON.stringify(u));
        } catch {
          // best-effort, next online action will sync
        }
      } else if (!v && user) {
        // update local cache representation
        const next = { ...user, online_mode: false };
        setUserState(next);
        await storage.setItem(USER_CACHE_KEY, JSON.stringify(next));
      }
    },
    [user],
  );

  const verifyPin = useCallback(async (pin: string) => {
    const stored = await storage.secureGet<string>(PIN_KEY, "");
    if (!stored) return false;
    const hash = await sha256(pin);
    return hash === stored;
  }, []);

  const setPinLocal = useCallback(async (pin: string) => {
    const hash = await sha256(pin);
    await storage.secureSet(PIN_KEY, hash);
  }, []);

  const signOut = useCallback(async () => {
    await storage.removeItem(USER_ID_KEY);
    await storage.removeItem(USER_CACHE_KEY);
    await storage.secureRemove(PIN_KEY);
    await persistOnline(false);
    setUserState(null);
    setOnlineModeState(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const value = useMemo<UserCtx>(
    () => ({
      user: user ? { ...user, online_mode: onlineMode } : null,
      onlineMode,
      loading,
      refresh,
      setUser,
      setOnlineMode,
      verifyPin,
      setPinLocal,
      signOut,
    }),
    [user, onlineMode, loading, refresh, setUser, setOnlineMode, verifyPin, setPinLocal, signOut],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useUser() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useUser must be used within UserProvider");
  return v;
}
