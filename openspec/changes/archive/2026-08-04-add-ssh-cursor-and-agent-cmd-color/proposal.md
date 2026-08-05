## Why

Two usability gaps in the SSH pane: (1) there is no visible cursor, so the user cannot tell where input will land in the shared terminal, and (2) commands the agent runs are indistinguishable from human commands — the user cannot see at a glance what the agent did. Showing the agent's commands in the same green the agent uses for its responses makes agent activity obvious.

## What Changes

- Render the terminal cursor in the SSH pane at the emulated cursor position, so the user can see where typing goes.
- When the agent runs a command (via the run tool), display that command in the agent pane using the same green used for the agent's assistant responses, visually distinct from other tool activity.

## Capabilities

### Modified Capabilities
- `tui-shell`: The SSH pane renders a visible cursor at the terminal's cursor position, and agent-issued commands are shown in the assistant-response color.

## Impact

- Code: `src/tui/App.tsx` (SSH pane cursor overlay, command entry color), `src/tui/store.ts` (expose cursor position; tag agent command entries). `src/ssh/terminal.ts` already exposes the cursor. No SSH/agent/config protocol changes.
