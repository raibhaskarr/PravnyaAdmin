import webpush from "web-push";
import { prisma } from "../../config/prisma";
import { env } from "../../config/env";
import { pushwooshService } from "./pushwoosh.service";

// Web Push to the parent app (a browser, or the iPhone/iPad web app added to the Home Screen).
// A parent gets notifications through Pushwoosh when they have at least one PushDevice registered
// (the Pushwoosh Web SDK's hwid, collected on the client). Legacy VAPID subscriptions stay live
// too so the move is a drift, not a hard cut: a parent re-registering through Pushwoosh gets a
// PushDevice row; nothing deletes the old PushSubscription until it 410s on its own.

export type PushMessage = { title: string; body: string; url: string; tag: string };

/** Test-only: what would have been sent (either path). */
export const testPushOutbox: { parentId: string; message: PushMessage }[] = [];

let configured = false;
function ready() {
  if (configured) return true;
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) return false;
  webpush.setVapidDetails(`mailto:${env.EMAIL_FROM_ADDRESS}`, env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY);
  configured = true;
  return true;
}

export const pushService = {
  publicKey() {
    return env.VAPID_PUBLIC_KEY ?? null;
  },

  async subscribe(parentId: string, sub: { endpoint: string; keys: { p256dh: string; auth: string } }) {
    // An endpoint belongs to one browser; if another parent signed in there before, it moves to this one.
    await prisma.pushSubscription.upsert({
      where: { endpoint: sub.endpoint },
      create: { parentId, endpoint: sub.endpoint, p256dh: sub.keys.p256dh, auth: sub.keys.auth },
      update: { parentId, p256dh: sub.keys.p256dh, auth: sub.keys.auth }
    });
  },

  async unsubscribe(parentId: string, endpoint: string) {
    await prisma.pushSubscription.deleteMany({ where: { parentId, endpoint } });
  },

  /** Sends to every device of the parent. Pushwoosh first; VAPID fallback for grandfathered subs. */
  async sendToParent(parentId: string, message: PushMessage) {
    const [devices, subs] = await Promise.all([
      prisma.pushDevice.findMany({ where: { parentId } }),
      prisma.pushSubscription.findMany({ where: { parentId } })
    ]);
    if (!devices.length && !subs.length) return 0;
    if (env.NODE_ENV === "test") {
      testPushOutbox.push({ parentId, message });
      return devices.length + subs.length;
    }

    let sent = 0;
    if (devices.length) {
      const hwids = devices.map((d) => d.pushwooshHwid);
      sent += await pushwooshService.send(hwids, message);
      // Mark them seen; a hard failure on a specific hwid comes back from Pushwoosh async (webhook
      // path), not in the REST response. Good enough for the retry policy here.
      await prisma.pushDevice.updateMany({ where: { parentId }, data: { lastSeenAt: new Date() } });
    }

    if (subs.length && ready()) {
      for (const s of subs) {
        try {
          await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(message), { TTL: 30 * 60 });
          sent++;
          await prisma.pushSubscription.update({ where: { id: s.id }, data: { lastUsedAt: new Date() } });
        } catch (e) {
          const status = (e as { statusCode?: number }).statusCode;
          if (status === 404 || status === 410) await prisma.pushSubscription.delete({ where: { id: s.id } }).catch(() => {});
          else console.error(`[push] send failed (${status ?? "?"}):`, e instanceof Error ? e.message : e);
        }
      }
    }
    return sent;
  },

  /** Register a Pushwoosh device for this parent. */
  async registerDevice(parentId: string, hwid: string, platform: "web" | "android" | "ios") {
    await prisma.pushDevice.upsert({
      where: { pushwooshHwid: hwid },
      create: { parentId, pushwooshHwid: hwid, platform },
      update: { parentId, platform, lastSeenAt: new Date() }
    });
  },

  async unregisterDevice(parentId: string, hwid: string) {
    await prisma.pushDevice.deleteMany({ where: { parentId, pushwooshHwid: hwid } });
  }
};
