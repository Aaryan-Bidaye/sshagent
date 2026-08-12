## Why

The SSH pane only shows the live viewport; output that scrolls off the top is lost from view even though the terminal emulator retains scrollback. Users need to scroll back through earlier SSH output — the same way the agent pane already scrolls — to review command results that moved past the top of the pane.

## What Changes

- Make the SSH pane scrollable through the terminal's scrollback, with a scrollbar on the side, mirroring the agent pane.
- Scroll with the same keys as the agent pane (PageUp/PageDown and Shift+Up/Shift+Down) when the SSH pane is focused; those keys scroll instead of being forwarded to the remote shell.
- Auto-follow the live bottom when not scrolled up; preserve position when scrolled up.
- Hide the cursor while scrolled into history (it is only meaningful at the live bottom); agent-command green continues to mark the correct lines.

## Capabilities

### Modified Capabilities
- `tui-shell`: the SSH pane gains scrollback with a scrollbar and scroll keybindings, matching the agent pane.

## Impact

- Code: `src/ssh/terminal.ts` (expose full buffer lines, absolute cursor row, absolute agent-row flags, alt-screen detection), `src/tui/store.ts` (push buffer lines/cursor/flags), `src/tui/App.tsx` (render SSH pane in a scrollbox with a scrollbar; scroll keybindings). No SSH/agent/config protocol changes.
