## Context

Greenfield project. See `proposal.md` (Why / What Changes) for motivation. Runtime constraints that shape this design: OpenTUI requires Bun and ships a native Zig core via prebuilt npm binaries; OpenTUI is the UI stack OpenCode itself uses in production. The novel constraint is a single SSH PTY that two independent writers (human keyboard, AI agent) share, rendered inside a split TUI rather than owning the whole terminal.

## Goals / Non-Goals

**Goals:**
- One shared PTY-backed SSH shell channel as the single source of terminal truth.
- Clean separation: `SshSession` (transport) ⟂ TUI (view/input) ⟂ agent loop (control), so any one can be tested in isolation.
- Provider-agnostic agent loop via the Vercel AI SDK.
- Ship value incrementally: line-oriented rendering first, full VT emulation second.

**Non-Goals:**
- Multiple simultaneous SSH sessions / session multiplexing (single session for v1).
- Serving TUIs over SSH (that is `@opentui/ssh`; out of scope).
- Full terminal-emulator fidelity parity with xterm on day one.
- Windows-specific PTY handling.

## Decisions

**D1 — TypeScript + Bun + OpenTUI (Solid).** Matches the OpenCode stack, keeps the entire app (view + agent + transport) in one language, and Solid is the reconciler with the most OpenTUI examples. Alternative considered: Go/Bubble Tea (OpenCode's older TUI) — rejected because it would split the agent (TS) and view (Go) across two languages and processes.

**D2 — `ssh2` with a single `shell()` channel.** A PTY-backed interactive shell (not `exec` per command) is what makes state shared: cwd, env, and running programs persist across both writers. Alternative: one `exec` per command — rejected, it loses interactivity and shared state, which is the whole point.

**D3 — Single writer funnel with turn coordination.** Both human and agent input pass through one `SshSession.write()` guarded by a mutex/queue so bytes are never interleaved mid-write. A lightweight "who holds the pane" turn model lets the human interrupt the agent. Alternative: let both write freely — rejected, races corrupt escape sequences.

**D4 — Rendering in two stages.** Stage 1 renders the raw output stream line-oriented (simple, ships fast). Stage 2 pipes output through `@xterm/headless` to maintain an off-screen screen buffer, then paints its cells into an OpenTUI box each frame, enabling vim/htop/less. Keeping stage 1 as a fallback de-risks the hardest piece.

**D5 — Agent tools mirror the session API.** `ssh_run` (command + newline, capture output), `ssh_type` (raw keystrokes, no newline), `ssh_read` (current buffer). Thin wrappers over `SshSession` keep the tool layer trivial and testable.

**D7 — GitHub Copilot as the default provider, via OpenAI-compatible API.** Auth uses the GitHub OAuth device flow (mirroring OpenCode): obtain a GitHub token, exchange it at `api.github.com/copilot_internal/v2/token` for a short-lived Copilot API token, then call `api.githubcopilot.com` (OpenAI-compatible) through `@ai-sdk/openai-compatible` with Copilot headers (`Copilot-Integration-Id`, `Editor-Version`). Tokens are cached and refreshed before expiry. Alternative: direct Anthropic API key — deferred to a later change (the provider interface keeps it a drop-in). Caveat: the Copilot token endpoint and device-flow client ID are undocumented/reverse-engineered, so treat them as unstable and out of official support.

**D6 — Config precedence: flags → app config → `~/.ssh/config` → prompt.** Predictable and matches user expectation that explicit flags win; the interactive prompt guarantees the app is always usable even with zero configuration.

## Risks / Trade-offs

- **Embedding a live full-screen shell in a split pane is the core unknown** → Stage the work (D4); keep line-oriented mode as a working fallback so the product is usable even if VT integration slips.
- **Concurrent writers corrupting escape sequences** → Single write funnel with atomic writes and a turn model (D3).
- **Bun/native-core install friction on the target machine** → Document setup; verify `bun create tui` runs before building features; prebuilt binaries avoid needing Zig.
- **Credential/security surface (keys, remote exec)** → Read keys only from user-configured paths, never persist secrets, require explicit connection targets; agent runs remote commands, so treat as privileged.
- **PTY resize / reflow correctness** → Propagate resize events to the remote PTY (`ssh-session` spec) and to the xterm buffer together.

## Open Questions

- Exact keybinding for focus switch and for "interrupt agent" — cosmetic, decidable during TUI implementation without affecting specs or task breakdown.
- Whether to add an on-disk scrollback/log of the session — deferrable enhancement, not required for v1.
