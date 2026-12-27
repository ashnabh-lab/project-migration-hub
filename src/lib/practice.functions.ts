import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireVerified } from "./require-verified";
import { practiceSchema } from "./practice";

export const readPractice = createServerFn({ method: "GET" })
  .middleware([requireVerified])
  .handler(async ({ context }) => {
    const { logAccess } = await import("./private-fields.server");
    await logAccess(context.userId, "read", "practice workspace");
    const result = await context.supabase
      .from("practice_workspaces")
      .select("record_count,anchor_date,generator_version")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (result.error) throw new Error("Could not load your practice workspace.");
    return result.data;
  });
export const populatePractice = createServerFn({ method: "POST" })
  .middleware([requireVerified])
  .validator((d) => practiceSchema.parse(d))
  .handler(async ({ context, data }) => {
    const { logAccess } = await import("./private-fields.server");
    await logAccess(context.userId, "populate samples", "practice workspace");
    const result = await context.supabase.from("practice_workspaces").upsert(
      {
        user_id: context.userId,
        record_count: data.count,
        generator_version: 1,
        anchor_date: new Date().toISOString().slice(0, 10),
      },
      { onConflict: "user_id" },
    );
    if (result.error) throw new Error("Could not create sample data. Please try again.");
    return { ok: true };
  });
export const clearPractice = createServerFn({ method: "POST" })
  .middleware([requireVerified])
  .validator((d) => z.object({ confirmation: z.literal("CLEAR SAMPLE DATA") }).parse(d))
  .handler(async ({ context }) => {
    const { logAccess } = await import("./private-fields.server");
    await logAccess(context.userId, "clear samples", "practice workspace");
    const result = await context.supabase
      .from("practice_workspaces")
      .delete()
      .eq("user_id", context.userId);
    if (result.error) throw new Error("Could not clear sample data. Please try again.");
    return { ok: true };
  });
