import { env } from "../../config/env";

// Pushwoosh REST API wrapper. The push service above decides whether to use this or the legacy
// VAPID path -- Pushwoosh wins when the parent has at least one PushDevice registered. Without
// PUSHWOOSH_APP_CODE / PUSHWOOSH_REST_API_TOKEN the send is a no-op (same fallback-to-log
// convention as SMTP).
//
// Why REST, not the Node SDK: Pushwoosh's Node SDK is a thin HTTP wrapper too, and avoiding a
// vendor dep makes it easier to swap providers later. The /json/1.3/createMessage shape is stable.

export type PushwooshMessage = { title: string; body: string; url: string; tag: string };

/** Test-only: what would have been sent. */
export const testPushwooshOutbox: { hwids: string[]; message: PushwooshMessage }[] = [];

const ENDPOINT = "https://api.pushwoosh.com/json/1.3/createMessage";
// Pushwoosh "platforms": 11 = Web (service-worker push via FCM/VAPID). Android (3) and iOS (1) are
// added later when the native builds ship. Sending with a filter would reach every device; we
// explicitly list hwids per call so a parent's "notify me about X" preference is honoured
// server-side without a tag/segment round-trip.

export const pushwooshService = {
  configured() {
    return Boolean(env.PUSHWOOSH_APP_CODE && env.PUSHWOOSH_REST_API_TOKEN);
  },

  /** Returns how many devices accepted the message. In test mode: all of them (recorded in outbox). */
  async send(hwids: string[], message: PushwooshMessage): Promise<number> {
    if (!hwids.length) return 0;
    if (env.NODE_ENV === "test") {
      testPushwooshOutbox.push({ hwids: [...hwids], message });
      return hwids.length;
    }
    if (!this.configured()) {
      console.info(`[pushwoosh] would send to ${hwids.length} device(s): ${message.title} -- not configured, no-op`);
      return 0;
    }
    try {
      const res = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          request: {
            application: env.PUSHWOOSH_APP_CODE,
            auth: env.PUSHWOOSH_REST_API_TOKEN,
            notifications: [
              {
                send_date: "now",
                content: { en: message.body },
                chrome_title: message.title,
                firefox_title: message.title,
                data: { url: message.url, tag: message.tag },
                devices: hwids
              }
            ]
          }
        })
      });
      if (!res.ok) {
        console.error(`[pushwoosh] ${res.status}: ${await res.text().catch(() => "")}`);
        return 0;
      }
      return hwids.length;
    } catch (e) {
      console.error("[pushwoosh] send failed:", e instanceof Error ? e.message : e);
      return 0;
    }
  }
};
