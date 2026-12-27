// Second sign-in step (authenticator app), recovery codes and the list of signed-in devices.
// Server only: uses the service-role client, because these tables are closed to app users.
import { getRequest } from "@tanstack/react-start/server";

import { lovable } from "@/integrations/lovable.server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

import { base32Encode, otpauthUri, verifyTotp } from "./totp";

export const IDLE_MINUTES = 15;
const MAX_FAILS = 5;
const LOCK_MINUTES = 5;
const ISSUER = "Personal Fin Manager";

export type SecurityStatus = "signed_out" | "revoked" | "needs_setup" | "needs_code" | "ok";

const enc = new TextEncoder();

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", enc.encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function aesKey(): Promise<CryptoKey> {
  const secret = process.env["MFA_ENCRYPTION_KEY"];
  if (!secret) throw new Error("MFA_ENCRYPTION_KEY is not set");
  const raw = await crypto.subtle.digest("SHA-256", enc.encode(secret));
  return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
}

function toB64(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes));
}
function fromB64(text: string): Uint8Array {
  return Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
}

async function encrypt(text: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    await aesKey(),
    enc.encode(text),
  );
  return `${toB64(iv)}.${toB64(new Uint8Array(data))}`;
}

async function decrypt(payload: string): Promise<string> {
  const [iv = "", data = ""] = payload.split(".");
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: fromB64(iv) as BufferSource },
    await aesKey(),
    fromB64(data) as BufferSource,
  );
  return new TextDecoder().decode(plain);
}

export async function currentSession() {
  const request = getRequest();
  if (!request) return null;
  const result = await lovable.auth.getSession({ request });
  if (!result) return null;
  // Register only identities that Lovable Auth has actually signed in. Never infer ownership
  // from financial rows: imported records can still await identity mapping.
  const registered = await supabaseAdmin
    .from("account_cleanup_registry")
    .upsert({ user_id: result.user.id }, { onConflict: "user_id", ignoreDuplicates: true });
  if (registered.error) throw new Error("Unable to register account privacy controls");
  return {
    userId: result.user.id,
    email: result.user.email ?? null,
    sessionKey: await sha256Hex(result.session.id),
    userAgent: (request.headers.get("user-agent") ?? "").slice(0, 300),
  };
}

type Current = NonNullable<Awaited<ReturnType<typeof currentSession>>>;

async function sessionRow(cur: Current) {
  const found = await supabaseAdmin
    .from("app_sessions")
    .select("*")
    .eq("session_key", cur.sessionKey)
    .maybeSingle();
  if (found.error) throw new Error(found.error.message);
  if (found.data) return found.data;
  const created = await supabaseAdmin
    .from("app_sessions")
    .upsert(
      { session_key: cur.sessionKey, user_id: cur.userId, user_agent: cur.userAgent },
      { onConflict: "session_key" },
    )
    .select("*")
    .single();
  if (created.error) throw new Error(created.error.message);
  return created.data;
}

/** The single check every private page and server function relies on. */
export async function checkSecurity(
  touch = true,
): Promise<{ status: SecurityStatus; cur: Current | null }> {
  const cur = await currentSession();
  if (!cur) return { status: "signed_out", cur: null };
  const row = await sessionRow(cur);
  if (row.user_id !== cur.userId) return { status: "signed_out", cur: null };
  if (row.revoked_at) return { status: "revoked", cur };

  const factor = await supabaseAdmin
    .from("mfa_factors")
    .select("confirmed_at")
    .eq("user_id", cur.userId)
    .maybeSingle();
  if (factor.error) throw new Error(factor.error.message);
  if (!factor.data?.confirmed_at) return { status: "needs_setup", cur };

  const now = Date.now();
  const idleFor = now - Date.parse(row.last_seen_at);
  if (!row.mfa_verified_at || idleFor > IDLE_MINUTES * 60_000) {
    if (row.mfa_verified_at) {
      await supabaseAdmin.from("app_sessions").update({ mfa_verified_at: null }).eq("id", row.id);
    }
    return { status: "needs_code", cur };
  }
  if (touch && idleFor > 30_000) {
    await supabaseAdmin
      .from("app_sessions")
      .update({ last_seen_at: new Date(now).toISOString() })
      .eq("id", row.id);
  }
  return { status: "ok", cur };
}

async function markVerified(cur: Current) {
  const now = new Date().toISOString();
  await sessionRow(cur);
  const { error } = await supabaseAdmin
    .from("app_sessions")
    .update({ mfa_verified_at: now, last_seen_at: now })
    .eq("session_key", cur.sessionKey);
  if (error) throw new Error(error.message);
}

const CODE_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

function randomCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  const chars = [...bytes].map((b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join("");
  return `${chars.slice(0, 5)}-${chars.slice(5)}`;
}

function normalize(code: string): string {
  return code.toLowerCase().replace(/[^a-z0-9]/g, "");
}

async function issueRecoveryCodes(userId: string): Promise<string[]> {
  const codes = Array.from({ length: 10 }, randomCode);
  const del = await supabaseAdmin.from("mfa_recovery_codes").delete().eq("user_id", userId);
  if (del.error) throw new Error(del.error.message);
  const rows = await Promise.all(
    codes.map(async (c) => ({
      user_id: userId,
      code_hash: await sha256Hex(`${userId}:${normalize(c)}`),
    })),
  );
  const ins = await supabaseAdmin.from("mfa_recovery_codes").insert(rows);
  if (ins.error) throw new Error(ins.error.message);
  return codes;
}

/** Starts (or resumes) authenticator setup. Refused once an authenticator is confirmed. */
export async function startSetup() {
  const cur = await currentSession();
  if (!cur) throw new Error("Not signed in");
  const existing = await supabaseAdmin
    .from("mfa_factors")
    .select("secret_enc, confirmed_at")
    .eq("user_id", cur.userId)
    .maybeSingle();
  if (existing.error) throw new Error(existing.error.message);
  if (existing.data?.confirmed_at) throw new Error("Authenticator is already set up");
  let secret: string;
  if (existing.data) {
    secret = await decrypt(existing.data.secret_enc);
  } else {
    secret = base32Encode(crypto.getRandomValues(new Uint8Array(20)));
    const ins = await supabaseAdmin
      .from("mfa_factors")
      .insert({ user_id: cur.userId, kind: "totp", secret_enc: await encrypt(secret) });
    if (ins.error) throw new Error(ins.error.message);
  }
  return { secret, uri: otpauthUri(secret, cur.email ?? "account", ISSUER) };
}

export type VerifyResult =
  { ok: true; recoveryCodes: string[] | null } | { ok: false; reason: "wrong" | "locked" };

/** Checks a 6-digit authenticator code or a recovery code. Confirms setup on the first success. */
export async function verifyCode(input: string): Promise<VerifyResult> {
  const cur = await currentSession();
  if (!cur) throw new Error("Not signed in");
  const row = await sessionRow(cur);
  if (row.revoked_at) throw new Error("This device was signed out");

  const res = await supabaseAdmin
    .from("mfa_factors")
    .select("*")
    .eq("user_id", cur.userId)
    .maybeSingle();
  if (res.error) throw new Error(res.error.message);
  const factor = res.data;
  if (!factor) return { ok: false, reason: "wrong" };
  if (factor.locked_until && Date.parse(factor.locked_until) > Date.now()) {
    return { ok: false, reason: "locked" };
  }

  const code = normalize(input);
  let ok = false;
  let step: number | null = null;
  if (/^\d{6}$/.test(code)) {
    step = await verifyTotp(await decrypt(factor.secret_enc), code);
    ok = step !== null && step > (factor.last_step ?? 0);
  } else if (factor.confirmed_at && code.length === 10) {
    const used = await supabaseAdmin
      .from("mfa_recovery_codes")
      .update({ used_at: new Date().toISOString() })
      .eq("user_id", cur.userId)
      .eq("code_hash", await sha256Hex(`${cur.userId}:${code}`))
      .is("used_at", null)
      .select("id");
    if (used.error) throw new Error(used.error.message);
    ok = used.data.length > 0;
  }

  if (!ok) {
    const fails = factor.failed_count + 1;
    const locked = fails >= MAX_FAILS;
    await supabaseAdmin
      .from("mfa_factors")
      .update({
        failed_count: locked ? 0 : fails,
        locked_until: locked ? new Date(Date.now() + LOCK_MINUTES * 60_000).toISOString() : null,
      })
      .eq("user_id", cur.userId);
    return { ok: false, reason: locked ? "locked" : "wrong" };
  }

  const firstTime = !factor.confirmed_at;
  const upd = await supabaseAdmin
    .from("mfa_factors")
    .update({
      failed_count: 0,
      locked_until: null,
      ...(step !== null ? { last_step: step } : {}),
      ...(firstTime ? { confirmed_at: new Date().toISOString() } : {}),
    })
    .eq("user_id", cur.userId);
  if (upd.error) throw new Error(upd.error.message);
  await markVerified(cur);
  return { ok: true, recoveryCodes: firstTime ? await issueRecoveryCodes(cur.userId) : null };
}

async function requireOk(): Promise<Current> {
  const { status, cur } = await checkSecurity();
  if (status !== "ok" || !cur) throw new Error("SECOND_STEP_REQUIRED");
  return cur;
}

export async function newRecoveryCodes() {
  const cur = await requireOk();
  return issueRecoveryCodes(cur.userId);
}

export async function recoveryCodesLeft() {
  const cur = await requireOk();
  const { count, error } = await supabaseAdmin
    .from("mfa_recovery_codes")
    .select("id", { count: "exact", head: true })
    .eq("user_id", cur.userId)
    .is("used_at", null);
  if (error) throw new Error(error.message);
  return count ?? 0;
}

/** Removes the authenticator so a new one can be set up. Other devices must verify again. */
export async function removeAuthenticator() {
  const cur = await requireOk();
  await supabaseAdmin.from("mfa_recovery_codes").delete().eq("user_id", cur.userId);
  await supabaseAdmin.from("mfa_factors").delete().eq("user_id", cur.userId);
  await supabaseAdmin
    .from("app_sessions")
    .update({ mfa_verified_at: null })
    .eq("user_id", cur.userId);
}

export async function sessions() {
  const cur = await requireOk();
  const since = new Date(Date.now() - 30 * 24 * 3600_000).toISOString();
  const { data, error } = await supabaseAdmin
    .from("app_sessions")
    .select("id, session_key, user_agent, created_at, last_seen_at")
    .eq("user_id", cur.userId)
    .is("revoked_at", null)
    .gte("last_seen_at", since)
    .order("last_seen_at", { ascending: false })
    .limit(30);
  if (error) throw new Error(error.message);
  return data.map((s) => ({
    id: s.id,
    userAgent: s.user_agent,
    createdAt: s.created_at,
    lastSeenAt: s.last_seen_at,
    current: s.session_key === cur.sessionKey,
  }));
}

export async function revokeSession(id: string) {
  const cur = await requireOk();
  const { error } = await supabaseAdmin
    .from("app_sessions")
    .update({ revoked_at: new Date().toISOString(), mfa_verified_at: null })
    .eq("id", id)
    .eq("user_id", cur.userId);
  if (error) throw new Error(error.message);
}
