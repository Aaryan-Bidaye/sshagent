## Context

See `proposal.md`. Both refinements are already implemented; this change records the tightened behavior. The SSH pane renders the emulator viewport line-by-line; `TerminalEmulator` (xterm/headless) exposes the cursor and now tracks agent-typed rows.

## Goals / Non-Goals

**Goals:**
- Visibly styled SSH cursor cell.
- Highlight the exact agent-typed command line in the SSH pane; never human duplicates.

**Non-Goals:**
- Byte-level provenance of arbitrary terminal output.
- Highlighting agent `type` (raw keystroke) input beyond whole-command runs.

## Decisions

**D1 — Style the cursor cell via the `style` prop, not spread props.** OpenTUI `<span>` ignores `fg`/`bg` passed as spread attributes at runtime; they must go through `style`. The cursor cell uses reversed colors (dark fg on accent bg).

**D2 — Track agent-typed lines by absolute buffer row, not command text.** On each `ssh_run`, flush the emulator and record `baseY + cursorY` (the prompt line) before writing. `agentRowFlags()` maps visible rows to a boolean; the SSH pane colors flagged rows green. Absolute indices remain stable as output scrolls, and text-identical human commands land on different rows, so they are not highlighted. Alternative (suffix-match on command text) was rejected — it highlights human duplicates.

## Risks / Trade-offs

- **Command wraps onto multiple rows** → only the prompt row is flagged; acceptable for typical single-line commands.
- **Scrollback eviction of tracked rows** → the tracked set is pruned below retained scrollback; evicted rows simply stop being flagged.
