# AI Ruby — Product Requirements (MVP, Phase 1–2)

## Vision
A romantic, emotionally engaging AI companion ("Ruby") for Android / web that chats, speaks, and creates images. The Ruby logo is alive — a diamond core inside a glowing ring that breathes, pulses, and changes color based on state (online / offline / thinking / listening / speaking).

## Target users
- People who want a warm, expressive AI companion (romantic / friendly / tutor / motivator personas).
- Privacy-conscious users — local PIN app lock, panic wipe, online/offline toggle.

## In-scope (this build)
1. **Onboarding** — name → persona → 4–6 digit PIN (set + confirm).
2. **PIN App Lock** — every launch routes through `/lock`.
3. **Home** — Living Ruby Avatar centerpiece, quick actions, mic CTA.
4. **Chat** — text + TTS (expo-speech) reply playback. Persona-driven warm tone. Chat history stored in MongoDB. Emotion-aware system prompt.
5. **Image Studio** — Gemini Nano Banana text-to-image with 6 style presets (realistic / anime / neon / romantic / fashion / cinematic) AND image edit (pick photo from gallery → describe change). Clothed / tasteful prompt guardrails on backend. Gallery list + view + delete.
6. **Settings** — persona switcher, internet online/offline toggle (ring color changes), lock-now, wipe chats, panic wipe, full reset.
7. **Living Ruby Avatar** — animated breathing scale, color-tinted ring + glow, orbit ring when thinking, lip-sync placeholder pulse when speaking.

## Out-of-scope (deferred phases)
- Voice **input** (STT): needs native module; tap-to-text + TTS only for now.
- Wake word "Hey Ruby": stretch goal, native module.
- Device operation (calls/SMS/flashlight), unified messaging hub (Telegram MTProto, Notification Listener), GPS+email, Video generation, Electron desktop, biometrics, AES-256 encryption-at-rest.
- iOS, Windows EXE.

## Integrations
- **Gemini 2.5 Flash (chat)** via `emergentintegrations` LlmChat using `EMERGENT_LLM_KEY`.
- **Gemini Nano Banana (gemini-3.1-flash-image-preview)** for image gen + edit via `EMERGENT_LLM_KEY`.

## API surface
- `GET /api/personas`
- `POST /api/users` — create with name, persona, pin
- `GET /api/users/{id}`
- `PATCH /api/users/{id}` — update name/persona/online_mode/pin
- `POST /api/auth/login` — PIN verify
- `POST /api/chat/send`, `GET /api/chat/history/{user_id}`, `DELETE /api/chat/history/{user_id}`
- `POST /api/image/generate` — text-to-image with style preset
- `POST /api/image/edit` — image edit with base64 input
- `GET /api/gallery/{user_id}`, `DELETE /api/gallery/{image_id}`
- `DELETE /api/panic-wipe/{user_id}` — wipe all messages + images

## Data
MongoDB collections: `users`, `messages`, `images`. PINs stored as SHA-256 hash. Images stored as base64 (mobile-friendly).

## UX direction
Dark theme `#08080A`, emerald-green `#00E676` accent (online), soft blue `#42A5F5` (offline), gold `#FFD700` (thinking), pink `#FF8FAB` (speaking). Generous spacing, glassmorphic cards, central animated avatar on every key screen.

## Open items / next phases
- Voice input + wake word (requires native build)
- Video generation (separate API key)
- Telegram MTProto + Notification Listener (mobile native)
- GPS + Resend email
- Electron desktop EXE
- AES-256 at rest, biometric unlock
