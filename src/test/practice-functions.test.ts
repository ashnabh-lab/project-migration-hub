import { beforeEach, describe, expect, it, vi } from "vitest";
const { access } = vi.hoisted(() => ({ access: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    const chain = {
      middleware: () => chain,
      validator: () => chain,
      handler: (handler: unknown) => handler,
    };
    return chain;
  },
}));
vi.mock("@/lib/require-verified", () => ({ requireVerified: {} }));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@/lib/private-fields.server", () => ({ logAccess: access }));
import { populatePractice, clearPractice } from "@/lib/practice.functions";
import { readMarket } from "@/lib/planning.functions";
describe("practice data isolation", () => {
  beforeEach(() => access.mockReset());
  it("saves only sample settings and uses the verified owner, never supplied ownership", async () => {
    const upsert = vi.fn().mockResolvedValue({ error: null });
    const from = vi.fn(() => ({ upsert }));
    const populate = populatePractice as unknown as (args: unknown) => Promise<unknown>;
    await populate({
      context: { userId: "verified-owner", supabase: { from } },
      data: { count: 1000, user_id: "not-owner" },
    });
    expect(from).toHaveBeenCalledExactlyOnceWith("practice_workspaces");
    expect(upsert).toHaveBeenCalledWith(
      {
        user_id: "verified-owner",
        record_count: 1000,
        generator_version: 1,
        anchor_date: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
      },
      { onConflict: "user_id" },
    );
    expect(access).toHaveBeenCalledWith("verified-owner", "populate samples", "practice workspace");
  });
  it("clears only the owner's practice settings, never real financial tables", async () => {
    const eq = vi.fn().mockResolvedValue({ error: null });
    const from = vi.fn(() => ({ delete: () => ({ eq }) }));
    const clear = clearPractice as unknown as (args: unknown) => Promise<unknown>;
    await clear({ context: { userId: "verified-owner", supabase: { from } } });
    expect(from).toHaveBeenCalledExactlyOnceWith("practice_workspaces");
    expect(eq).toHaveBeenCalledExactlyOnceWith("user_id", "verified-owner");
  });
  it("does not serve unlicensed market information through the old endpoint", async () => {
    const read = readMarket as unknown as () => Promise<unknown>;
    await expect(read()).rejects.toThrow(
      "Market Insights are unavailable until a licensed data source is connected.",
    );
  });
});
