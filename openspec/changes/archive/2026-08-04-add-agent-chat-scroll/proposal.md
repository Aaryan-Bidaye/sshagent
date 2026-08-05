## Why

The agent/chat pane currently renders only the last N messages that fit on screen; older conversation and tool output scroll off and cannot be reviewed. Users need to scroll back through the agent conversation to read earlier reasoning, tool results, and errors.

## What Changes

- Make the agent/chat pane scrollable: the user can scroll up/down through the full conversation history when the agent pane is focused.
- Auto-follow the newest message when scrolled to the bottom; stop auto-following when the user scrolls up, so incoming messages don't yank the view.
- Add keybindings for scrolling (and document them).

## Capabilities

### Modified Capabilities
- `tui-shell`: The agent pane gains scrollback — the conversation is scrollable rather than truncated to the visible window.

## Impact

- Code: `src/tui/App.tsx` (agent pane rendering + scroll keybindings). Likely swap the fixed slice for an OpenTUI `<scrollbox>` and track auto-follow state. No changes to SSH, agent, or config layers.
