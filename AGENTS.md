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

## Project rules
- Set document direction and shared typography in the root layout; keep semantic styling in global tokens. Why: consistent layout across all pages.
- Products/orders/repairs live in Lovable Cloud tables; public repair create/track goes through security-definer RPCs `create_repair` / `track_repair` (code + phone). Why: anon must never read repairs table.
- Admin access = `admin` row in user_roles; only a verified owner account is explicitly granted admin. Why: public signup must never grant elevated access.
- The admin screen calls an authenticated server function that revalidates the user, email confirmation and database role; table RLS remains the final read/write boundary. Keep roles separate for future staff permissions. Why: client UI checks alone cannot authorize private data.
- Cart lives in localStorage (`mu-cart`); orders are pay-after-confirmation (no online payment yet).

- Orders use create_order RPC to recalculate catalog prices and reserve stock atomically. Why: client totals and quantities cannot be trusted.
- Local asset pointers supply initial catalog imagery when a product has no owner-uploaded photo. Why: no external hotlinks.
- Signup email redirects use the shared canonical published return address in auth-redirect.ts, not window.location.origin. Why: temporary editor hosts cannot reliably receive email verification redirects.
