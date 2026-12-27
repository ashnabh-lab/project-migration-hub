import { supabaseAdmin } from "@/integrations/supabase/client.server";

async function key() {
  const secret = process.env["MFA_ENCRYPTION_KEY"];
  if (!secret) throw new Error("Encryption unavailable");
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`${secret}:private-fields-v1`),
  );
  return crypto.subtle.importKey("raw", bytes, "AES-GCM", false, ["encrypt", "decrypt"]);
}
function base64(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes));
}
function decode(text: string) {
  return Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
}
export async function encryptField(text: string, owner: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: new TextEncoder().encode(owner) },
    await key(),
    new TextEncoder().encode(text),
  );
  return `enc:v1:${base64(iv)}:${base64(new Uint8Array(cipher))}`;
}
export async function decryptField(text: string | null, owner: string): Promise<string | null> {
  if (text === null || !text.startsWith("enc:v1:")) return text;
  const parts = text.split(":");
  const raw = await crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: decode(parts[2] ?? "") as BufferSource,
      additionalData: new TextEncoder().encode(owner),
    },
    await key(),
    decode(parts[3] ?? "") as BufferSource,
  );
  return new TextDecoder().decode(raw);
}
export async function logAccess(userId: string, action: string, dataType: string) {
  const { error } = await supabaseAdmin
    .from("data_access_events")
    .insert({ user_id: userId, action, data_type: dataType });
  if (error) throw new Error("Unable to record secure access");
}
