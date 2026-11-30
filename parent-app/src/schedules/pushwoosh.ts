import { api } from "../api/client";

// Pushwoosh web push: a thin promise wrapper around the Pushwoosh JS SDK's "push array" API.
//   https://docs.pushwoosh.com/platform-docs/pushwoosh-sdk/web-push-sdk/getting-started/
//
// The SDK itself is loaded lazily -- the script tag only injects when the user actually taps
// "Enable notifications", so an onboarding parent who never turns them on doesn't pay the
// bundle cost. The app code is read from Vite's build-time env (`VITE_PUSHWOOSH_APP_CODE`);
// without it, the caller falls back to the legacy VAPID path.

type PushwooshApi = {
  getHWID(): Promise<string> | string;
  subscribe?: () => Promise<void>;
};

type PushwooshPush = ((args: ["init", Record<string, unknown>]) => void) & ((cb: (api: PushwooshApi) => void) => void);
type PushwooshGlobal = { push: PushwooshPush };

declare global {
  interface Window {
    Pushwoosh?: PushwooshGlobal | unknown[];
  }
}

const SDK_URL = "https://cdn.pushwoosh.com/webpush/v3/pushwoosh-web-notifications.js";

export function pushwooshAppCode(): string | null {
  const code = import.meta.env.VITE_PUSHWOOSH_APP_CODE;
  return typeof code === "string" && code.length > 0 ? code : null;
}

let loaded: Promise<PushwooshApi> | null = null;

function loadSdk(appCode: string): Promise<PushwooshApi> {
  if (loaded) return loaded;
  loaded = new Promise((resolve, reject) => {
    // Pushwoosh's init shim: a bare array until the script loads.
    window.Pushwoosh = window.Pushwoosh ?? [];
    (window.Pushwoosh as unknown[]).push(["init", {
      logLevel: "error",
      applicationCode: appCode,
      defaultNotificationTitle: "Pravnya",
      defaultNotificationImage: "/icon-192.png",
      autoSubscribe: false,
      // Use our own service worker; the SDK registers its handlers inside it.
      serviceWorkerUrl: "/sw.js"
    }]);

    const script = document.createElement("script");
    script.src = SDK_URL;
    script.async = true;
    script.onload = () => {
      (window.Pushwoosh as unknown[]).push((api: PushwooshApi) => resolve(api));
    };
    script.onerror = () => reject(new Error("Pushwoosh SDK failed to load"));
    document.head.appendChild(script);
  });
  return loaded;
}

export type PushwooshEnableState = "unsupported" | "on" | "off" | "blocked";

export async function enablePushwoosh(token: string): Promise<PushwooshEnableState> {
  const appCode = pushwooshAppCode();
  if (!appCode) return "unsupported";
  if (!("serviceWorker" in navigator) || !("Notification" in window)) return "unsupported";
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return permission === "denied" ? "blocked" : "off";
  const sdk = await loadSdk(appCode);
  if (typeof sdk.subscribe === "function") await sdk.subscribe();
  const hwid = await sdk.getHWID();
  await api.registerPushDevice(token, { hwid, platform: "web" });
  return "on";
}
