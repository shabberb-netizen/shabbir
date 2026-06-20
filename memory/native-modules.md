# AI Ruby — Native Modules Implementation Spec

When the user clicks **Publish → Generate Android Build**, Emergent's pipeline will pick up these plans
and wire native code into the APK. Until the APK exists, the JS app shows the matching screens with
"Requires APK build" badges; the toggles persist on-device so the native code can read them immediately
once it ships.

All modules below live under `android/app/src/main/java/com/airuby/native/` (created during build).

---

## 1. CallControlModule  (Phase 4 — Phone)

**Java/Kotlin class:** `CallControlModule`
**JS bridge name:** `RubyCallControl`
**Local-storage keys read:** `ruby.phone_settings` (JSON)

### Required AndroidManifest permissions
```xml
<uses-permission android:name="android.permission.READ_PHONE_STATE" />
<uses-permission android:name="android.permission.ANSWER_PHONE_CALLS" />
<uses-permission android:name="android.permission.MANAGE_OWN_CALLS" />
<uses-permission android:name="android.permission.READ_CALL_LOG" />
<uses-permission android:name="android.permission.RECORD_AUDIO" />
<uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />
```

### Bridge methods (exposed to JS)
- `requestPhonePermissions(): Promise<{granted: boolean}>` — request runtime permissions
- `answerCurrentCall(): Promise<void>` — TelecomManager.acceptRingingCall() (API 26+)
- `endCurrentCall(): Promise<void>` — TelecomManager.endCall()
- `setAutoPickup(enabled: boolean, greeting: string): void` — stores in encrypted prefs; the background
  CallReceiver reads this on RING.
- `playGreetingThroughMic(text: string): Promise<void>` — uses AudioTrack to route TTS into the call audio
  channel (`STREAM_VOICE_CALL`). Note: on most stock Android the OS blocks injection into the call mic;
  greeting is played to the speaker for the user, not the caller, unless the app holds the Default-Dialer role.

### Event emitter (JS subscribers via `DeviceEventEmitter`)
- `RubyCall.incoming` → `{number, contact_name|null}`
- `RubyCall.picked_up` → `{number, picked_by: "user"|"ruby"}`
- `RubyCall.ended` → `{duration_sec}`

### Voice-trigger sub-module
A foreground `MediaSession` with a long-press intercept on Bluetooth `ACTION_VOICE_COMMAND`. Phrase
matching is local (no network) for `"hey ruby pickup"`, `"hey ruby hangup"`. Phrases come from
`assets/voice_triggers_en.txt` (extensible per locale).

### Constraints / honesty
- Without the Default-Dialer role Google blocks programmatic answer on Android 14+.
- Caller-side audio playback is blocked on most non-rooted phones; greeting plays to the user, not the caller.
- Play Store policy: requesting `ANSWER_PHONE_CALLS` triggers extra review — be ready with a privacy policy.

---

## 2. NotificationListenerBridge  (Phase 5 — Messaging Hub)

**Java/Kotlin class:** `RubyNotificationListenerService extends NotificationListenerService`
**JS bridge name:** `RubyMessagingBridge`
**Local-storage keys read:** `ruby.messaging_settings` (JSON — see `src/lib/deviceSettings.ts`)

### Required AndroidManifest permissions / declarations
```xml
<service
  android:name=".native.RubyNotificationListenerService"
  android:label="AI Ruby Messaging Bridge"
  android:permission="android.permission.BIND_NOTIFICATION_LISTENER_SERVICE"
  android:exported="false">
  <intent-filter>
    <action android:name="android.service.notification.NotificationListenerService" />
  </intent-filter>
</service>
```

User grants in: **Settings → Notifications → Special access → Notification access → AI Ruby**.

### Bridge methods
- `openNotificationAccessSettings(): void` — deep-link to grant the permission
- `isNotificationAccessGranted(): Promise<boolean>`
- `sendReply(packageName: string, conversationId: string, text: string): Promise<void>` — uses the
  notification's `RemoteInput` action which WhatsApp / Messenger / Instagram / Telegram all attach to
  their notifications. No screen-scraping needed.

### Event emitter
- `RubyMsg.incoming` → `{app: "whatsapp"|"messenger"|"instagram"|"telegram", sender, text, conversationId, packageName, timestamp}`

### Auto-reply policy (runs in JS layer)
1. Read `ruby.messaging_settings`
2. If `busyMode === false` → do nothing
3. If `apps[<key>].enabled === false || .autoReply === false` → do nothing
4. Else call `sendReply(packageName, conversationId, apps[<key>].reply)`
5. Optionally log the exchange in Mongo when `online_mode` is true

### Constraints / honesty
- Instagram delivers messages via FCM push; if the user disables Instagram notifications, Ruby cannot see them.
- Some users' phones (Xiaomi MIUI, OnePlus OxygenOS) require manual "Autostart" / "Battery — No restrictions"
  permission for the listener to keep running.

---

## 3. TelegramMTProtoModule  (Phase 5 — Telegram only)

**Library:** `tdlib` (Telegram official) or `org.drinkless.td.libcore` (kotlin) — included via Gradle.
**JS bridge name:** `RubyTelegram`
**Secrets:** `EXPO_PUBLIC_TELEGRAM_API_ID`, `EXPO_PUBLIC_TELEGRAM_API_HASH` (must be added to `.env`
when the user provides them via the "Telegram credentials" form in Settings).

### Bridge methods
- `login(phone: string): Promise<void>` (sends OTP)
- `confirmCode(code: string): Promise<{ok: boolean}>`
- `fetchRecent(limit?: number): Promise<TgMessage[]>`
- `sendReply(chatId: number, text: string): Promise<void>`
- `logout(): Promise<void>`

### Event emitter
- `RubyTg.message` → `{chatId, senderName, text, timestamp}`

### Storage
- Telegram session file in app's internal storage, AES-encrypted with a key derived from the user's PIN.

### Constraints / honesty
- Telegram tdlib pulls in ~25 MB native libraries — APK size will grow accordingly.
- API ID + Hash must be created at https://my.telegram.org by the user.

---

## 4. Build pipeline notes

- These modules require the project to switch from Expo Go to a custom development client / EAS-style build,
  which Emergent's **Publish → Android Build** flow already handles.
- `app.json` already lists Android permissions placeholders below; the build pipeline adds runtime requests.
- After install, the first launch of the messaging hub MUST deep-link the user to
  `Settings → Notification access` once — they cannot grant this from inside the app.
