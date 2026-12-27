const SEND_URL =
  "https://connector-gateway.lovable.dev/firebase_messaging/v1/projects/_/messages:send";

/** False until the Firebase Cloud Messaging connection is linked to the project. */
export function pushSendingConfigured() {
  return !!process.env["LOVABLE_API_KEY"] && !!process.env["FIREBASE_MESSAGING_API_KEY"];
}

/** "gone" means the browser dropped its registration and it should be forgotten. */
export async function sendPush(
  token: string,
  notification: { title: string; body: string },
  origin: string,
): Promise<"sent" | "gone" | "failed"> {
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const connectionKey = process.env["FIREBASE_MESSAGING_API_KEY"];
  if (!lovableKey || !connectionKey) return "failed";
  const response = await fetch(SEND_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${lovableKey}`,
      "X-Connection-Api-Key": connectionKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message: {
        token,
        notification,
        // Opening the notification goes to the bill calendar. Google accepts https links only.
        ...(origin.startsWith("https://")
          ? { webpush: { fcm_options: { link: `${origin}/bills` } } }
          : {}),
      },
    }),
  });
  if (response.ok) return "sent";
  const body = await response.text();
  console.error(`Push send failed [${response.status}]: ${body.replaceAll(token, "[device]")}`);
  if (response.status === 404 && body.includes("UNREGISTERED")) return "gone";
  if (response.status === 400 && /registration token/i.test(body)) return "gone";
  return "failed";
}
