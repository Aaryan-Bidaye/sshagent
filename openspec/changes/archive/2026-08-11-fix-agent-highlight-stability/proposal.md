## Why

The agent-command green highlight in the SSH pane drifted: agent commands sometimes rendered white, and after resizing (or once scrollback filled), the human's own text got highlighted green. The highlight tracked lines by static absolute row index, which shifts when scrollback is trimmed and when a resize reflows wrapped lines.

## What Changes

- Track agent-command lines with stable terminal markers (that follow their content across scroll, scrollback trimming, and resize/reflow) instead of static row indices.
- Result: the correct agent command lines stay highlighted, and human text is never mis-highlighted, even after scrolling and resizing.

## Capabilities

### Modified Capabilities
- `tui-shell`: strengthen "Agent command highlighting" to require the highlight remain on the correct line across scrolling and resizing.

## Impact

- Code (already implemented): `src/ssh/terminal.ts` — replace the row-index set with xterm markers; guard alt-screen; dispose markers on teardown. No other layers affected.
