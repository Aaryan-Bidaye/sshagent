## Context

See `proposal.md`. The agent's prompt is a single `SYSTEM_PROMPT` const in `src/agent/loop.ts`, passed as `system:` to `streamText`. Config resolves `flags → AppConfig → Agent` in `src/tui/store.ts`. `ssh_run`/`ssh_type` already expose a `quietMs` settle parameter, so the model can lengthen waits per command on its own. There is no per-turn reload of the prompt today.

## Goals / Non-Goals

**Goals:**
- Load an optional markdown file and inject it into the system prompt.
- Clear resolution precedence with a sensible default file.
- The agent honors operational guidance (incl. timing) expressed as prose, using existing tool params.

**Non-Goals:**
- Structured/mechanical timing config (chosen: timing stays prose the agent applies via `quietMs`).
- Per-host context files (possible follow-up).
- Hot-reloading the context file mid-session.

## Decisions

**D1 — Compose the system prompt: base + injected context.** `Agent` gains an optional `context` string; the effective `system` becomes the base prompt plus a delimited `## Operator context` section when present. Keeps the base behavior intact and makes the operator content unmistakable to the model.

**D2 — Resolution precedence: `--context` flag > config `contextFile` > `./SSHAGENT.md` > `~/.config/sshagent/SSHAGENT.md`.** Mirrors the connection-config pattern. An explicitly specified-but-missing file is an error; a missing default is silently fine (no context).

**D3 — Timing guidance stays prose.** Add one line to the base prompt telling the agent to honor operational guidance from the operator context, including using a larger `ssh_run` settle window on slow hosts. No new mechanical config — the model applies `quietMs` on the fly.

**D4 — Surface the loaded path.** Emit a one-line notice (e.g. an assistant/info chat entry) at startup indicating whether context was loaded and from where, so the operator has feedback.

## Risks / Trade-offs

- **Prose timing is best-effort** — the model may not always lengthen waits; acceptable per the chosen scope, and the operator can be explicit in the file.
- **Large context files inflate every request** (cost/latency) — acceptable; the operator controls file size.
- **Load once at startup** — editing the file mid-session has no effect until reconnect/restart; note in docs.
