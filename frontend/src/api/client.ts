// AI Ruby backend client with an offline gate.
// When the user has toggled Ruby into offline mode, every fetch is short-circuited
// before it leaves the device, except the explicit `updateUser` call used to
// flip the toggle back ON.

import { storage } from "@/src/utils/storage";

const BASE = process.env.EXPO_PUBLIC_BACKEND_URL || "";
const ONLINE_KEY = "ruby.online_mode";

const api = (path: string) => `${BASE}/api${path}`;

export class OfflineError extends Error {
  constructor() {
    super("Ruby is offline. Turn on internet mode in Settings to reach the cloud.");
    this.name = "OfflineError";
  }
}

let cachedOnline: boolean | null = null;

export async function isOnline(): Promise<boolean> {
  if (cachedOnline !== null) return cachedOnline;
  // default OFF — privacy-first: until the user grants permission, no network.
  const v = await storage.getItem<boolean>(ONLINE_KEY, false);
  cachedOnline = v ?? false;
  return cachedOnline;
}

export async function setOnlineMode(value: boolean): Promise<void> {
  cachedOnline = value;
  await storage.setItem(ONLINE_KEY, value);
}

export interface User {
  id: string;
  name: string;
  persona: string;
  online_mode: boolean;
  created_at: string;
}

export interface ChatMessage {
  id: string;
  user_id: string;
  role: "user" | "ruby";
  text: string;
  created_at: string;
}

export interface GalleryItem {
  id: string;
  user_id: string;
  prompt: string;
  image_base64: string;
  kind: "generate" | "edit";
  created_at: string;
}

interface ReqOpts {
  allowOffline?: boolean;
}

async function req<T>(method: string, path: string, body?: unknown, opts: ReqOpts = {}): Promise<T> {
  if (!opts.allowOffline) {
    const ok = await isOnline();
    if (!ok) throw new OfflineError();
  }
  const res = await fetch(api(path), {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(`${res.status} ${txt || res.statusText}`);
  }
  return res.json() as Promise<T>;
}

export const RubyAPI = {
  // Account: createUser is the only call that runs during onboarding —
  // onboarding explicitly grants internet permission before this call.
  createUser: (name: string, persona: string, pin: string) =>
    req<User>("POST", "/users", { name, persona, pin }, { allowOffline: true }),
  getUser: (id: string) => req<User>("GET", `/users/${id}`),
  updateUser: (
    id: string,
    patch: { name?: string; persona?: string; online_mode?: boolean; pin?: string },
    opts: ReqOpts = {},
  ) => req<User>("PATCH", `/users/${id}`, patch, opts),
  login: (user_id: string, pin: string) =>
    req<{ ok: boolean; user: User }>("POST", "/auth/login", { user_id, pin }),

  chatSend: (user_id: string, message: string) =>
    req<ChatMessage>("POST", "/chat/send", { user_id, message }),
  chatHistory: (user_id: string) => req<ChatMessage[]>("GET", `/chat/history/${user_id}`),
  chatWipe: (user_id: string) => req<{ deleted: number }>("DELETE", `/chat/history/${user_id}`),

  imageGenerate: (user_id: string, prompt: string, style?: string) =>
    req<GalleryItem>("POST", "/image/generate", { user_id, prompt, style }),
  imageEdit: (user_id: string, prompt: string, image_base64: string) =>
    req<GalleryItem>("POST", "/image/edit", { user_id, prompt, image_base64 }),
  gallery: (user_id: string) => req<GalleryItem[]>("GET", `/gallery/${user_id}`),
  galleryDelete: (image_id: string) => req<{ ok: boolean }>("DELETE", `/gallery/${image_id}`),

  panicWipe: (user_id: string) =>
    req<{ messages_deleted: number; images_deleted: number }>(
      "DELETE",
      `/panic-wipe/${user_id}`,
    ),

  personas: () => req<{ key: string; label: string }[]>("GET", "/personas"),
};
