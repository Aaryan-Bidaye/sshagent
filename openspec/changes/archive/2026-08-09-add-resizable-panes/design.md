## Context

See `proposal.md`. The layout is a flex row: agent pane `width: 40%, flexShrink: 0`, SSH pane `flexGrow: 1, minWidth: 0`. `sshCols()`/`sshRows()` derive the emulator size (currently `floor(width*0.6)-4`). A `createEffect` already calls `store.resize(sshRows(), sshCols())`. OpenTUI exposes `onMouseDown/onMouseDrag/...` on renderables with absolute `x`/`y`, and mouse must be enabled on the renderer.

## Goals / Non-Goals

**Goals:**
- One source of truth for the split (a ratio signal) driving both pane widths and the emulator column count.
- Mouse drag on a divider, plus keyboard nudge and reset.
- Clamp so neither pane collapses.

**Non-Goals:**
- Vertical splitting or more than two panes.
- Persisting the ratio across runs (could be a follow-up).

## Decisions

**D1 — A single `splitRatio` signal (agent fraction), default 0.4, clamped [0.2, 0.75].** Agent pane width = `${ratio*100}%`; `sshCols()` derives from `(1 - ratio) * width`. Reset sets it back to 0.4. Everything else (resize effect, cursor, scroll) already keys off these.

**D2 — Divider element between the panes with mouse handlers.** A thin (1-col) box rendered between the two panes; `onMouseDrag` sets `ratio = clamp(event.x / terminalWidth)`. Because `MouseEvent.x` is an absolute terminal column, the pointer column maps directly to a ratio. `onMouseDown` timing detects a double-click → reset. Requires `useMouse: true` (or equivalent) on the renderer.

**D3 — Keyboard: `Shift+Left`/`Shift+Right` nudge by 0.05; reset key restores default.** These pair with the existing `Shift+Up/Down` scroll. They are intercepted before the SSH pane forwards raw keys to the PTY (same pattern as scroll), so they never reach the shell. Reset key: a control combo not used by the shell forward path or the agent input (finalize during implementation, e.g. `Ctrl+G`), or double-click the divider.

**D4 — Emulator reflow via the existing resize effect.** Since `sshCols()` now depends on `ratio`, the existing `createEffect(() => store.resize(sshRows(), sshCols()))` re-runs on ratio change and reflows the remote PTY + xterm automatically.

## Risks / Trade-offs

- **Keyboard resize steals `Shift+Left/Right` from the shell when SSH focused.** Shell rarely uses shift+arrows; acceptable, matching the scroll trade-off. Mouse drag is the conflict-free path.
- **Mouse must be enabled**; if the terminal doesn't report mouse events, keyboard remains the fallback.
- **Drag math depends on absolute x** — verify the divider's `event.x` is terminal-absolute (not relative) in OpenTUI; adjust with the divider's own offset if needed.
- **Reflow churn** during a drag (many resize events) → the emulator resize is cheap, but debounce if it stutters.
