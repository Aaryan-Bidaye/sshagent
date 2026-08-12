## Why

The split between the agent and SSH panes is fixed at 40/60. Depending on the task (reading long agent reasoning vs. watching a busy terminal) the user wants to give one pane more room. The panes should be resizable, by mouse and by keyboard, with a way to snap back to the default.

## What Changes

- Introduce an adjustable split ratio between the agent and SSH panes (replacing the hard-coded 40/60).
- Mouse: a draggable divider between the panes; dragging moves the split. Double-click the divider resets to the default split.
- Keyboard: `Shift+Left`/`Shift+Right` nudge the split; a reset key restores the default split.
- The split is clamped to sensible bounds so neither pane collapses.
- The SSH terminal's column count follows the SSH pane's new width (so remote output reflows correctly).

## Capabilities

### Modified Capabilities
- `tui-shell`: the split-pane layout becomes resizable via mouse drag and keyboard, with a reset, replacing the fixed ratio.

## Impact

- Code: `src/tui/App.tsx` (split-ratio state, pane widths derived from it, a divider element with mouse handlers, resize/reset keybindings, emulator cols derived from the ratio). No SSH/agent/config protocol changes.
- Requires enabling mouse events in the renderer if not already on.
