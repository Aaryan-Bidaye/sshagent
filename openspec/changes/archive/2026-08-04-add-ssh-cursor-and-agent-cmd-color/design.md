## Context

See `proposal.md`. The SSH pane currently renders `sshText()` (the emulator viewport joined) as a single `<text>`; there is no per-cell styling and no cursor. `TerminalEmulator` already exposes `cursor(): {x,y}` and `viewport()`. The agent pane renders chat entries by `role`, with `assistant` = green (`#00d787`) and `tool` = blue (`#8888ff`); tool calls are appended as `role: "tool"`.

## Goals / Non-Goals

**Goals:**
- Visible cursor in the SSH pane at the emulator cursor cell.
- Agent-run commands shown in the assistant green.

**Non-Goals:**
- Blinking cursor animation.
- Distinguishing human vs agent keystrokes inside the terminal buffer itself.
- Full per-cell color fidelity of remote ANSI (still line-oriented text).

## Decisions

**D1 — Render the SSH viewport line-by-line and overlay the cursor on its row.** Split the cursor's line into before / cursor-cell / after and render the cursor cell with reversed colors (background set, dark foreground). Requires the store to expose the cursor position alongside the text. Alternative: an absolutely-positioned cursor box — rejected, harder to align with variable-width content and padding.

**D2 — Push cursor position from the emulator update callback.** The store already updates `sshText` on each emulator update; add a parallel `setSshCursor({x,y})` sink so the cursor stays in sync with the rendered frame.

**D3 — Tag agent commands with a dedicated chat role.** Add a `command` chat role (colored with the assistant green) and, in the store's `onToolCall` handler, emit the `command` role for the run tool while keeping other tools as `tool`. This keeps color logic in one place (`roleColor`).

## Risks / Trade-offs

- **Cursor position out of viewport bounds** (e.g. during resize) → clamp to the rendered lines; if out of range, skip the overlay for that frame.
- **Reversed-cell rendering support in OpenTUI `<span>`** → use a `<span>` with `bg`/`fg`; if a space is at the cursor, render a visible block glyph so the cursor is not invisible.
