"use client";

import { Capacitor, registerPlugin, SystemBars, SystemBarsStyle, type PluginListenerHandle } from "@capacitor/core";
import { App } from "@capacitor/app";
import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";
import { LocalNotifications } from "@capacitor/local-notifications";
import { SplashScreen } from "@capacitor/splash-screen";

export interface KuchNativePlugin {
  setKeepAwake(options: { enabled: boolean }): Promise<void>;
  duckAudio(options: { durationMs: number }): Promise<void>;
  startRestTimer(options: { endAtMs: number; title: string; nextLabel: string }): Promise<void>;
  stopRestTimer(): Promise<void>;
  addListener(
    eventName: "restAction",
    listenerFunc: (event: { action: "skip" | "plus15" }) => void,
  ): Promise<PluginListenerHandle>;
}

const KuchNative = registerPlugin<KuchNativePlugin>("KuchNative");

export function isNativeApp(): boolean {
  return Capacitor.isNativePlatform();
}

export function isNativeAndroid(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android";
}

function hasKuchNative(): boolean {
  return isNativeAndroid() && Capacitor.isPluginAvailable("KuchNative");
}

/** Ilova ochilganda Android/iOS tizim panellarini dark rejimga moslash va SplashScreen'ni yopish. */
export async function initNativeShell(): Promise<void> {
  if (!isNativeApp()) return;
  try {
    await SystemBars.setStyle({ style: SystemBarsStyle.Dark });
  } catch {
    /* web yoki eski qurilma */
  }
  try {
    if (Capacitor.isPluginAvailable("SplashScreen")) {
      await SplashScreen.hide({ fadeOutDuration: 220 });
    }
  } catch {
    /* jim */
  }
}

/** Android native FLAG_KEEP_SCREEN_ON — mashg'ulot davomida ekran o'chmasin. */
export function nativeKeepAwake(enabled: boolean): void {
  if (!hasKuchNative()) return;
  void KuchNative.setKeepAwake({ enabled }).catch(() => {});
}

/** Android AudioFocus (AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK): Spotify/musiqani to'xtatmasdan qisqa pasaytirish. */
export function nativeDuckAudio(durationMs: number): void {
  if (!hasKuchNative()) return;
  void KuchNative.duckAudio({ durationMs }).catch(() => {});
}

export type NativeHapticKind = "light" | "medium" | "heavy" | "success" | "warning";

/** Native Haptics (@capacitor/haptics). Agar native ishlasa true qaytaradi. */
export function nativeHaptic(kind: NativeHapticKind): boolean {
  if (!isNativeApp() || !Capacitor.isPluginAvailable("Haptics")) return false;
  try {
    if (kind === "success") {
      void Haptics.notification({ type: NotificationType.Success }).catch(() => {});
    } else if (kind === "warning") {
      void Haptics.notification({ type: NotificationType.Warning }).catch(() => {});
    } else {
      const style =
        kind === "heavy" ? ImpactStyle.Heavy : kind === "medium" ? ImpactStyle.Medium : ImpactStyle.Light;
      void Haptics.impact({ style }).catch(() => {});
    }
    return true;
  } catch {
    return false;
  }
}

/** Android 13+: fon dam taymeri ishlashi uchun bir marta bildirishnoma ruxsatini so'raydi. */
let notifPrompted = false;
export function requestNotificationPermissionOnce(): void {
  if (notifPrompted || !isNativeAndroid() || !Capacitor.isPluginAvailable("LocalNotifications")) return;
  notifPrompted = true;
  void LocalNotifications.checkPermissions()
    .then((perm) => {
      if (perm.display === "prompt" || perm.display === "prompt-with-rationale") {
        return LocalNotifications.requestPermissions();
      }
    })
    .catch(() => {});
}

/** Android Foreground Service orqali ekran yopiqda ham jonli dam olish taymerini ishga tushirish. */
export function nativeStartRestTimer(endAtMs: number, title: string, nextLabel: string): void {
  if (!hasKuchNative()) return;
  void KuchNative.startRestTimer({ endAtMs, title, nextLabel }).catch(() => {});
}

/** Android fon taymerini to'xtatish. */
export function nativeStopRestTimer(): void {
  if (!hasKuchNative()) return;
  void KuchNative.stopRestTimer().catch(() => {});
}

/** Bildirishnoma tugmalarini (+15s / O'tkazish) tinglash. */
export function subscribeRestActions(cb: (action: "skip" | "plus15") => void): () => void {
  if (!hasKuchNative()) return () => {};
  let handle: PluginListenerHandle | null = null;
  let cancelled = false;
  void KuchNative.addListener("restAction", (ev) => {
    if (!cancelled && (ev.action === "skip" || ev.action === "plus15")) cb(ev.action);
  })
    .then((h) => {
      if (cancelled) void h.remove();
      else handle = h;
    })
    .catch(() => {});
  return () => {
    cancelled = true;
    void handle?.remove();
  };
}

/** Android apparat "Orqaga" tugmasini tinglash. */
export function subscribeBackButton(cb: (canGoBack: boolean) => void): () => void {
  if (!isNativeAndroid() || !Capacitor.isPluginAvailable("App")) return () => {};
  let handle: PluginListenerHandle | null = null;
  let cancelled = false;
  void App.addListener("backButton", ({ canGoBack }) => {
    if (!cancelled) cb(canGoBack);
  })
    .then((h) => {
      if (cancelled) void h.remove();
      else handle = h;
    })
    .catch(() => {});
  return () => {
    cancelled = true;
    void handle?.remove();
  };
}

/**
 * Haftalik mashg'ulot kunlari (Du/Ch/Pa/Sh) uchun offline mahalliy bildirishnomalarni sozlash.
 * Capacitor weekday: 1=Yakshanba, 2=Dushanba, 4=Chorshanba, 5=Payshanba, 7=Shanba.
 */
const REMINDER_DAYS: { id: number; capWeekday: number; dayName: string }[] = [
  { id: 4101, capWeekday: 2, dayName: "Dushanba" },
  { id: 4103, capWeekday: 4, dayName: "Chorshanba" },
  { id: 4104, capWeekday: 5, dayName: "Payshanba" },
  { id: 4106, capWeekday: 7, dayName: "Shanba" },
];

export type ReminderSyncResult = "scheduled" | "disabled" | "denied" | "unsupported";

export async function syncWorkoutReminders(
  enabled: boolean,
  hour: number,
  minute: number,
): Promise<ReminderSyncResult> {
  if (!isNativeApp() || !Capacitor.isPluginAvailable("LocalNotifications")) return "unsupported";
  try {
    await LocalNotifications.cancel({ notifications: REMINDER_DAYS.map((d) => ({ id: d.id })) });
    if (!enabled) return "disabled";

    const current = await LocalNotifications.checkPermissions();
    if (current.display !== "granted") {
      const req = await LocalNotifications.requestPermissions();
      if (req.display !== "granted") return "denied";
    }

    if (isNativeAndroid()) {
      await LocalNotifications.createChannel({
        id: "kuch-reminders",
        name: "Mashg'ulot eslatmalari",
        description: "Rejadagi mashg'ulot kunlari (Du/Ch/Pa/Sh) eslatmalari",
        importance: 4,
        visibility: 1,
        vibration: true,
      });
    }

    await LocalNotifications.schedule({
      notifications: REMINDER_DAYS.map((d) => ({
        id: d.id,
        title: "Kuch — mashg'ulot vaqti!",
        body: `Bugun ${d.dayName} mashg'uloti. Gantel va rezinani tayyorlang!`,
        channelId: "kuch-reminders",
        schedule: {
          on: { weekday: d.capWeekday, hour, minute },
          repeats: true,
          allowWhileIdle: true,
        },
      })),
    });
    return "scheduled";
  } catch {
    return "unsupported";
  }
}
