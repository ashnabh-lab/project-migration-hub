import { IdentityError, IdentityServiceClient } from "@lovableapis/identity";
import { lovable } from "@/integrations/lovable.server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

/** Only an explicit missing USER is proof of deletion. Timeouts, disabled users, tenant errors
 * and permission failures are never a reason to delete financial records. */
export async function accountWasDeleted(
  userId: string,
  getUser: (userId: string) => Promise<unknown>,
): Promise<boolean> {
  try {
    await getUser(userId);
    return false;
  } catch (error) {
    if (
      error instanceof IdentityError &&
      error.code === "NOT_FOUND" &&
      error.reason === "USER_NOT_FOUND"
    )
      return true;
    throw error;
  }
}

export async function runAccountCleanup() {
  const identity = new IdentityServiceClient({
    accessTokenProvider: lovable.auth.service.accessTokenProvider({
      resource: "https://identity.lovableapis.com",
      scope: "https://www.lovableapis.com/scope/identity.users.readonly",
    }),
  });
  const claimed = await supabaseAdmin.rpc("claim_account_cleanup");
  if (claimed.error) throw new Error("Unable to start account clean-up");
  // At most five independent account checks, below the server's six-request limit.
  const results = await Promise.all(
    (claimed.data ?? []).map(async (candidate) => {
      const deleted = await accountWasDeleted(candidate.user_id, (id) =>
        identity.getUser(id, { timeoutMs: 3000 }),
      );
      if (deleted) {
        const result = await supabaseAdmin.rpc("erase_deleted_account", {
          _user_id: candidate.user_id,
        });
        if (result.error) throw new Error("Unable to erase deleted-account records");
        return 1;
      }
      const result = await supabaseAdmin
        .from("account_cleanup_registry")
        .update({ checked_at: new Date().toISOString(), leased_until: new Date().toISOString() })
        .eq("user_id", candidate.user_id);
      if (result.error) throw new Error("Unable to complete account check");
      return 0;
    }),
  );
  const erased = results.reduce<number>((total, count) => total + count, 0);
  return { checked: claimed.data?.length ?? 0, erased };
}
