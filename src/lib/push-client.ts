/** A chave VAPID pública vem em base64url; o navegador quer os bytes (applicationServerKey). */
export function base64UrlToBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const base64 = (base64url + "=".repeat((4 - (base64url.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
}

export type ReminderState = "loading" | "on" | "off" | "denied" | "ios-install" | "unsupported";

/** O que este navegador permite fazer com lembretes agora. */
export async function readReminderState(): Promise<ReminderState> {
  const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  if (!supported) {
    // iPhone/iPad no Safari só oferece push com o app instalado na tela de início
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent);
    return ios ? "ios-install" : "unsupported";
  }
  if (Notification.permission === "denied") return "denied";
  const registration = await navigator.serviceWorker.getRegistration();
  const subscription = await registration?.pushManager.getSubscription();
  return subscription ? "on" : "off";
}
