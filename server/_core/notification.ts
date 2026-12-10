import { ENV } from "./env";

export type NotificationPayload = { title: string; content: string };

/**
 * Sends an alert to an ntfy-compatible endpoint (https://ntfy.sh/<topic> or your own server).
 * Never throws: a failed alert must not fail the action that triggered it.
 */
export async function notifyOwner({ title, content }: NotificationPayload): Promise<boolean> {
  const raw = ENV.notifyWebhookUrl;
  if (!raw) return false;
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" && url.protocol !== "http:") return false;
    const res = await fetch(url, {
      method: "POST",
      // RFC 2047 so accented titles survive HTTP headers.
      headers: { Title: `=?UTF-8?B?${Buffer.from(title.slice(0, 200)).toString("base64")}?=` },
      body: content.slice(0, 4000),
      signal: AbortSignal.timeout(5000),
    });
    return res.ok;
  } catch (error) {
    console.warn("[Notification] failed:", error instanceof Error ? error.message : "unknown error");
    return false;
  }
}
