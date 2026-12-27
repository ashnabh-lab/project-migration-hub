import { beforeEach, describe, expect, it, vi } from "vitest";

const { checkSecurity, capture } = vi.hoisted(() => ({
  checkSecurity: vi.fn(),
  capture: {
    handler: null as
      null | ((args: { context: { userId: string }; next: () => unknown }) => Promise<unknown>),
  },
}));
vi.mock("@tanstack/react-start", () => ({
  createMiddleware: () => ({
    middleware: () => ({
      server: (handler: NonNullable<typeof capture.handler>) => {
        capture.handler = handler;
        return handler;
      },
    }),
  }),
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@/lib/security.server", () => ({ checkSecurity }));
vi.mock("@/lib/device-client.server", () => ({ deviceClient: vi.fn().mockResolvedValue({}) }));
vi.mock("@/lib/private-fields.server", () => ({ logAccess: vi.fn().mockResolvedValue(undefined) }));
import "@/lib/require-verified";

describe("verified financial request identity", () => {
  beforeEach(() => checkSecurity.mockReset());
  it("refuses a financial token belonging to a different person than the verified session", async () => {
    checkSecurity.mockResolvedValue({ status: "ok", cur: { userId: "owner-a" } });
    const next = vi.fn();
    if (!capture.handler) throw new Error("Middleware was not registered");
    await expect(capture.handler({ context: { userId: "owner-b" }, next })).rejects.toThrow(
      "SECOND_STEP_REQUIRED",
    );
    expect(next).not.toHaveBeenCalled();
  });
  it("allows the same person after completed verification", async () => {
    checkSecurity.mockResolvedValue({ status: "ok", cur: { userId: "owner-a" } });
    const next = vi.fn(() => "allowed");
    if (!capture.handler) throw new Error("Middleware was not registered");
    await expect(capture.handler({ context: { userId: "owner-a" }, next })).resolves.toBe(
      "allowed",
    );
  });
  it("refuses an unverified session", async () => {
    checkSecurity.mockResolvedValue({ status: "needs_code", cur: { userId: "owner-a" } });
    const next = vi.fn();
    if (!capture.handler) throw new Error("Middleware was not registered");
    await expect(capture.handler({ context: { userId: "owner-a" }, next })).rejects.toThrow(
      "SECOND_STEP_REQUIRED",
    );
    expect(next).not.toHaveBeenCalled();
  });
});
