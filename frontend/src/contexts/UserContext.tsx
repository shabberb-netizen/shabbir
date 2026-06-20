import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { RubyAPI, User } from "@/src/api/client";
import { storage } from "@/src/utils/storage";

interface UserCtx {
  user: User | null;
  loading: boolean;
  refresh: () => Promise<void>;
  setUser: (u: User | null) => Promise<void>;
  signOut: () => Promise<void>;
}

const Ctx = createContext<UserCtx | null>(null);
const USER_ID_KEY = "ruby.user_id";

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const id = await storage.getItem<string>(USER_ID_KEY, "");
    if (!id) {
      setUserState(null);
      setLoading(false);
      return;
    }
    try {
      const u = await RubyAPI.getUser(id);
      setUserState(u);
    } catch {
      setUserState(null);
      await storage.removeItem(USER_ID_KEY);
    } finally {
      setLoading(false);
    }
  }, []);

  const setUser = useCallback(async (u: User | null) => {
    setUserState(u);
    if (u) await storage.setItem(USER_ID_KEY, u.id);
    else await storage.removeItem(USER_ID_KEY);
  }, []);

  const signOut = useCallback(async () => {
    await storage.removeItem(USER_ID_KEY);
    setUserState(null);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const value = useMemo(() => ({ user, loading, refresh, setUser, signOut }), [
    user, loading, refresh, setUser, signOut,
  ]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useUser() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useUser must be used within UserProvider");
  return v;
}
