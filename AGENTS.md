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

## Working on this project

- Plan and order of work: `roadmap.md`. Update it in the same change that finishes or adds a task. Why: Lovable and other assistants share it.
- Before pushing, `bun run lint`, `bun run test` and `bun run build` must pass. Why: the connected branch must stay in a working state.
- Stack: TanStack Start (React 19, file routes in `src/routes`, Tailwind v4 tokens in `src/styles.css`). Never add another router or edit `src/routeTree.gen.ts`.
- Server logic lives in `src/lib/<name>.functions.ts` as `createServerFn` with `requireSupabaseAuth` where a signed-in user is needed; server-only helpers in `*.server.ts`. Why: an unguarded server function is public.
- Screens call the existing server functions; they never query the database from the browser. Why: access rules are enforced in the functions.
- `src/integrations/supabase/*` is generated and excluded from lint; type database writes with `TablesUpdate` / `TablesInsert` from `types.ts`, not loose records.
- Database changes (tables, policies, seed data) go through Lovable, never hand-written migrations.
