/** Browser side of web push. Call only from click handlers and effects, never during rendering. */

function firebaseConfig() {
  const env = import.meta.env;
  const appId = env["VITE_LOVABLE_CONNECTOR_FIREBASE_MESSAGING_APP_ID"] as string | undefined;
  const apiKey = env["VITE_LOVABLE_CONNECTOR_FIREBASE_MESSAGING_WEB_API_KEY"] as string | undefined;
  const projectId = env["VITE_LOVABLE_CONNECTOR_FIREBASE_MESSAGING_PROJECT_ID"] as
    string | undefined;
  const vapidKey = env["VITE_LOVABLE_CONNECTOR_FIREBASE_MESSAGING_VAPID_KEY"] as string | undefined;
  const messagingSenderId = appId?.split(":")[1];
  if (!appId || !apiKey || !projectId || !vapidKey || !messagingSenderId) return null;
  return { app: { apiKey, projectId, appId, messagingSenderId }, vapidKey };
}

export const pushConfigured = firebaseConfig() !== null;

export type PushResult =
  | { status: "registered"; token: string }
  | { status: "not-configured" | "unsupported" | "open-in-new-tab" | "denied" };

export async function enablePush(): Promise<PushResult> {
  const config = firebaseConfig();
  if (!config) return { status: "not-configured" };
  const { getMessaging, getToken, isSupported } = await import("@firebase/messaging");
  if (!("Notification" in window) || !(await isSupported())) return { status: "unsupported" };
  // Browsers never show the permission prompt inside a frame such as the editor preview.
  if (window.top !== window.self) return { status: "open-in-new-tab" };
  const permission =
    Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
  if (permission !== "granted") return { status: "denied" };
  const { initializeApp, getApps, getApp } = await import("@firebase/app");
  const app = getApps().length ? getApp() : initializeApp(config.app);
  const serviceWorkerRegistration = await navigator.serviceWorker.register(
    `/firebase-messaging-sw.js?${new URLSearchParams(config.app).toString()}`,
  );
  await navigator.serviceWorker.ready;
  const token = await getToken(getMessaging(app), {
    vapidKey: config.vapidKey,
    serviceWorkerRegistration,
  });
  return token ? { status: "registered", token } : { status: "denied" };
}

/** Stops notifications in this browser, for example on sign-out. */
export async function disablePush() {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
  try {
    const registration = await navigator.serviceWorker.getRegistration("/");
    if (!registration?.active?.scriptURL.includes("firebase-messaging-sw.js")) return;
    const subscription = await registration.pushManager.getSubscription();
    await subscription?.unsubscribe();
    await registration.unregister();
  } catch {
    // Signing out must never fail because the browser refused to drop a notification setting.
  }
}
