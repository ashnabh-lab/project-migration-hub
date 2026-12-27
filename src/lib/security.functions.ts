import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import {
  checkSecurity,
  newRecoveryCodes,
  recoveryCodesLeft,
  removeAuthenticator,
  revokeSession,
  sessions,
  startSetup,
  verifyCode,
} from "./security.server";

export const getSecurityState = createServerFn({ method: "GET" }).handler(async () => {
  const { status } = await checkSecurity();
  return { status };
});

export const startTotpSetup = createServerFn({ method: "POST" }).handler(async () => startSetup());

export const submitSecondStep = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ code: z.string().min(6).max(20) }).parse(d))
  .handler(async ({ data }) => verifyCode(data.code));

export const regenerateRecoveryCodes = createServerFn({ method: "POST" }).handler(async () => ({
  codes: await newRecoveryCodes(),
}));

export const getSecurityOverview = createServerFn({ method: "GET" }).handler(async () => ({
  sessions: await sessions(),
  recoveryCodesLeft: await recoveryCodesLeft(),
}));

export const signOutDevice = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    await revokeSession(data.id);
    return { ok: true };
  });

export const resetAuthenticator = createServerFn({ method: "POST" }).handler(async () => {
  await removeAuthenticator();
  return { ok: true };
});
