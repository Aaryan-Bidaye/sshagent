## Context

See `proposal.md`. The SSH pane currently renders `TerminalEmulator.viewport()` — always the live bottom `rows` lines — as per-line `<text>` with a cursor overlay and agent-command green. The agent pane already scrolls using an OpenTUI `<scrollbox>` with `stickyScroll`/`stickyStart="bottom"` and PageUp/PageDown + Shift+arrow keys. xterm retains ~1000 lines of scrollback behind `baseY` that we never render.

## Goals / Non-Goals

**Goals:**
- SSH pane scrollback with a scrollbar and follow-at-bottom, matching the agent pane's mechanism.
- Reuse the agent pane's scroll keys and sticky behavior.

**Non-Goals:**
- Mouse-wheel scrolling.
- Scrollback for full-screen (alt-screen) programs — those have no scrollback by design.
- Search/copy within the SSH history.

## Decisions

**D1 — Render the full emulator buffer into a `<scrollbox>`, like the agent pane.** Instead of the fixed `viewport()`, expose `bufferLines()` = scrollback + screen (`baseY + rows` lines) and render each as an `SshLine` inside a `<scrollbox stickyScroll stickyStart="bottom">`. This gives the scrollbar, sticky-bottom follow, and position preservation for free, identical to the agent pane. Alternative: a manual scroll offset into `viewport()` plus a standalone `<scrollbar>` — rejected, more custom code and diverges from the agent pane behavior the user asked to match.

**D2 — Address cursor and agent-green by ABSOLUTE buffer row.** With the full buffer rendered, line index == absolute buffer index. The cursor's absolute row is `baseY + cursorY`; render the cursor only on that row (so it disappears when scrolled up). Agent-command rows are already tracked as absolute indices, so they map directly.

**D3 — Reuse the agent pane's scroll keys via a scrollbox ref.** PageUp/PageDown and Shift+Up/Shift+Down scroll the SSH scrollbox when the SSH pane is focused, and are intercepted before the raw-key PTY forwarding so they don't reach the shell.

**D4 — Alt-screen programs skip scrollback.** When xterm is on the alternate buffer (vim/htop/less), `bufferLines()` returns just the screen (no scrollback); scrolling is effectively a no-op, which is correct.

## Risks / Trade-offs

- **Node count / render cost:** rendering up to ~1000+ line nodes on every output chunk is heavier than the current `rows`-only render. Mitigation: cap rendered scrollback to the retained window; revisit if it lags during heavy output.
- **Losing a PTY key:** intercepting PageUp/PageDown means the remote program can't receive them while the SSH pane is focused. This matches the agent pane trade-off; Shift+arrows are the low-collision option.
- **Follow drift:** rely on the scrollbox's sticky-bottom (as the agent pane does) rather than manual offset math, to avoid position drift as scrollback grows.
