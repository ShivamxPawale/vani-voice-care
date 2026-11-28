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
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Vani
- Danger-sign rules live only in src/config/dangerRules.json and are evaluated by src/lib/vani/rules.ts; never LLM-driven (safety: deterministic, auditable).
- The visit flow is one state machine in src/hooks/useVani.ts; all voice, demo and button input goes through handleUtterance (single path for guards and rules).
- App must run with no API key: OpenAI extraction is optional and always falls back to the local parser in src/lib/vani/parser.ts.
- Saved visits are kept in browser localStorage only (user requirement: data stays on device).
- Docker serves the Vite dev server on port 3000 because the build target is Cloudflare Workers, not Node.
- On mobile, skip getUserMedia for the volume meter: Android Chrome can't share the mic with SpeechRecognition.
