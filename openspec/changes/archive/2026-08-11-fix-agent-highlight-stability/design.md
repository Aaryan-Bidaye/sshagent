## Context

See `proposal.md`. `TerminalEmulator` tracked agent-command lines as absolute row indices (`baseY + cursorY`) in a `Set<number>`. Absolute indices are not stable: scrollback trimming shifts them and `term.resize()` reflows wrapped lines, so stored indices point at the wrong content. xterm exposes a marker API (`registerMarker`) whose `.line` auto-tracks its content and disposes when the line is evicted.

## Goals / Non-Goals

**Goals:**
- Highlight stays on the agent's actual command line across scroll, trim, and resize.
- No spec-behavior change beyond making the existing requirement reliable.

**Non-Goals:**
- Highlighting on the alternate screen (full-screen apps) — markers apply to the normal buffer only.

## Decisions

**D1 — Track agent lines with xterm markers, not row indices.** `markAgentLine()` registers a marker at the cursor's current line; `agentRowFlags*()` compute highlighted rows from live markers' `.line` each frame. Markers follow their content through scroll/trim/reflow and self-dispose when evicted, which is exactly the stable identity the previous index set lacked.

**D2 — Alt-screen returns no highlights**, since markers belong to the normal buffer.

## Risks / Trade-offs

- **Marker disposal on eviction** means a command that scrolls out of the retained scrollback loses its highlight — correct, as the line no longer exists in the buffer.
- **Marker registers at the cursor line at mark time** (before the agent writes), which is the prompt line the command echoes onto — same timing as before.
