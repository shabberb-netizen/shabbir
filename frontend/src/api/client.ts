// AI Ruby backend client
const BASE = process.env.EXPO_PUBLIC_BACKEND_URL || "";

const api = (path: string) => `${BASE}/api${path}`;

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

async function req<T>(method: string, path: string, body?: unknown): Promise<T> {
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
  createUser: (name: string, persona: string, pin: string) =>
    req<User>("POST", "/users", { name, persona, pin }),
  getUser: (id: string) => req<User>("GET", `/users/${id}`),
  updateUser: (
    id: string,
    patch: { name?: string; persona?: string; online_mode?: boolean; pin?: string },
  ) => req<User>("PATCH", `/users/${id}`, patch),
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
