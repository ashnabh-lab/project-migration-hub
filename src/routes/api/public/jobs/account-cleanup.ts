import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

export const Route = createFileRoute("/api/public/jobs/account-cleanup")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;
        const parsed = z
          .object({ kind: z.literal("account-cleanup") })
          .safeParse(await request.json().catch(() => null));
        if (!parsed.success) return Response.json({ error: "Invalid request" }, { status: 400 });
        try {
          const { runAccountCleanup } = await import("@/lib/account-cleanup.server");
          await runAccountCleanup();
          return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
        } catch {
          console.error("Account clean-up did not finish; records are kept for retry.");
          return Response.json({ error: "Clean-up unavailable" }, { status: 503 });
        }
      },
    },
  },
});
