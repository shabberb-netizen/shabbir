// Local settings for Phase-4 (phone) and Phase-5 (messaging hub).
// These persist on-device only. A future native module will read the same keys
// to decide what to do when an actual call / notification arrives.

import { storage } from "@/src/utils/storage";

export interface PhoneSettings {
  autoPickup: boolean;
  greeting: string; // spoken to caller when Ruby auto-answers
  transcribe: boolean;
}

export interface MessagingApp {
  enabled: boolean; // bridge connection enabled by user
  autoReply: boolean; // auto-reply when busy
  reply: string; // custom reply text Ruby will send
}

export type MessagingKey = "whatsapp" | "messenger" | "instagram" | "telegram";

export interface MessagingSettings {
  whatsapp: MessagingApp;
  messenger: MessagingApp;
  instagram: MessagingApp;
  telegram: MessagingApp;
  busyMode: boolean; // global "I'm busy" master switch
}

const DEFAULT_REPLY = "Hi! Ruby here — I'm with my human right now. They'll reply soon. 💚";

export const DEFAULT_PHONE: PhoneSettings = {
  autoPickup: false,
  greeting:
    "Hi, this is Ruby. They can't pick up right now — please leave a short message and I'll let them know.",
  transcribe: true,
};

export const DEFAULT_MESSAGING: MessagingSettings = {
  whatsapp: { enabled: false, autoReply: false, reply: DEFAULT_REPLY },
  messenger: { enabled: false, autoReply: false, reply: DEFAULT_REPLY },
  instagram: { enabled: false, autoReply: false, reply: DEFAULT_REPLY },
  telegram: { enabled: false, autoReply: false, reply: DEFAULT_REPLY },
  busyMode: false,
};

const PHONE_KEY = "ruby.phone_settings";
const MSG_KEY = "ruby.messaging_settings";

export async function loadPhoneSettings(): Promise<PhoneSettings> {
  const raw = await storage.getItem<string>(PHONE_KEY, "");
  if (!raw) return DEFAULT_PHONE;
  try {
    return { ...DEFAULT_PHONE, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PHONE;
  }
}

export async function savePhoneSettings(s: PhoneSettings): Promise<void> {
  await storage.setItem(PHONE_KEY, JSON.stringify(s));
}

export async function loadMessagingSettings(): Promise<MessagingSettings> {
  const raw = await storage.getItem<string>(MSG_KEY, "");
  if (!raw) return DEFAULT_MESSAGING;
  try {
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_MESSAGING, ...parsed };
  } catch {
    return DEFAULT_MESSAGING;
  }
}

export async function saveMessagingSettings(s: MessagingSettings): Promise<void> {
  await storage.setItem(MSG_KEY, JSON.stringify(s));
}
