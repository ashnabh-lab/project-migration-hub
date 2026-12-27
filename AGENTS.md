<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Application architecture
- Keep TanStack Start and the target's pinned router versions; imported source uses the same stack.
- Store migrated financial data in Lovable Cloud and use the generated Lovable Auth clients; original user identities require verified server-side mapping before records are released.
- Financial modules use server-authenticated, device-bound Cloud clients with consent-controlled RLS; secrets and field encryption stay server-only.
- Shared market content requires a protected admin role and separate approval; synthetic market observations remain labelled as samples.

- Automatic deletion checks only registered, authenticated app identities and erases records only on explicit Identity API USER_NOT_FOUND; legacy unverified ownership and provider failures never imply deletion.
- Web push goes through the Firebase Messaging connector from a cron-authenticated job; messages carry only bill type and timing, because they leave the app and can show on locked screens.

- Practice data is generated deterministically from owner-only Cloud settings in a separate module, never inserted into financial tables or read by reminder jobs; export and erasure include those settings.
