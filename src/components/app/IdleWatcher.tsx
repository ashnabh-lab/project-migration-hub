import { useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef } from "react";

import { lovable } from "@/integrations/lovable-client";
import { getSecurityState } from "@/lib/security.functions";

const IDLE_MS = 15 * 60_000;
const BEAT_MS = 4 * 60_000;

/** Signs the user out after 15 minutes without activity; keeps an active session alive. */
export function IdleWatcher() {
  const router = useRouter();
  const beat = useServerFn(getSecurityState);
  const last = useRef(Date.now());
  const lastBeat = useRef(Date.now());
  const leaving = useRef(false);

  useEffect(() => {
    const mark = () => {
      last.current = Date.now();
    };
    const events = ["pointerdown", "keydown", "scroll", "touchstart"] as const;
    events.forEach((e) => window.addEventListener(e, mark, { passive: true }));

    const check = async () => {
      if (leaving.current) return;
      const now = Date.now();
      if (now - last.current >= IDLE_MS) {
        leaving.current = true;
        const result = await lovable.auth
          .signOut({ callbackURL: "/" })
          .catch(() => ({ error: true }));
        // If the browser blocks the sign-out window, the code screen still locks the app.
        if (result && "error" in result && result.error) void router.navigate({ to: "/verify" });
        else void router.invalidate();
        return;
      }
      if (now - lastBeat.current >= BEAT_MS && last.current > lastBeat.current) {
        lastBeat.current = now;
        void beat().catch(() => undefined);
      }
    };
    const timer = window.setInterval(() => void check(), 20_000);
    const onVisible = () => {
      if (document.visibilityState === "visible") void check();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      events.forEach((e) => window.removeEventListener(e, mark));
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [beat, router]);

  return null;
}
