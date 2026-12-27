import { describe, expect, it, vi } from "vitest";
import { IdentityError } from "@lovableapis/identity";

vi.mock("@/integrations/lovable.server", () => ({ lovable: {} }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: {} }));
import { accountWasDeleted } from "@/lib/account-cleanup.server";

describe("automatic removal after account deletion", () => {
  it("requires explicit confirmation that the user was deleted", async () => {
    const lookup = vi
      .fn()
      .mockRejectedValue(
        new IdentityError("NOT_FOUND", "User missing", { reason: "USER_NOT_FOUND" }),
      );
    await expect(accountWasDeleted("deleted-user", lookup)).resolves.toBe(true);
    expect(lookup).toHaveBeenCalledWith("deleted-user");
  });
  it("preserves existing and disabled accounts", async () => {
    await expect(
      accountWasDeleted("existing-user", async () => ({ state: "DISABLED" })),
    ).resolves.toBe(false);
  });
  it.each([
    new IdentityError("NOT_FOUND", "Tenant missing", { reason: "TENANT_NOT_FOUND" }),
    new IdentityError("PERMISSION_DENIED", "No permission"),
    new IdentityError("UNAVAILABLE", "Service unavailable"),
    new IdentityError("DEADLINE_EXCEEDED", "Timeout"),
    new Error("Network failure"),
  ])("keeps records for retry when the account check fails: %s", async (error) => {
    await expect(
      accountWasDeleted("unknown-user", async () => {
        throw error;
      }),
    ).rejects.toBe(error);
  });
});
