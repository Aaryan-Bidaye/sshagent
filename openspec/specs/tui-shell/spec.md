# tui-shell Specification

## Purpose
Provides the split-pane terminal user interface where the human sees the agent conversation and the live remote shell side by side, and routes keyboard input to the correct destination.
## Requirements
### Requirement: Split-pane layout

The interface SHALL present at least two panes: an agent/chat pane showing the conversation and tool activity, and an SSH terminal pane showing live remote terminal output.

#### Scenario: Both panes visible

- **WHEN** the application is running with an active session
- **THEN** the agent pane and the SSH terminal pane are both displayed simultaneously

### Requirement: Focus management

The interface SHALL let the user move keyboard focus between panes, and SHALL clearly indicate which pane currently has focus.

#### Scenario: Switch focus

- **WHEN** the user issues the focus-switch action
- **THEN** focus moves to the other pane and the focused pane is visually distinguished

### Requirement: Input routing

When the SSH terminal pane has focus, the interface SHALL route the user's keystrokes to the shared SSH session; when the agent pane has focus, keystrokes SHALL edit the agent prompt instead.

#### Scenario: Keystrokes to shell

- **WHEN** the SSH pane has focus and the user types
- **THEN** the keystrokes are sent to the SSH session's PTY stdin

#### Scenario: Keystrokes to agent prompt

- **WHEN** the agent pane has focus and the user types
- **THEN** the keystrokes edit the agent input prompt and are not sent to the shell

### Requirement: Remote output rendering

The SSH terminal pane SHALL render remote terminal output. It SHALL support line-oriented output initially and SHALL support full-screen (VT) programs once VT emulation is enabled.

#### Scenario: Line output rendered

- **WHEN** the remote shell emits line-oriented output
- **THEN** the SSH pane displays that output in order

#### Scenario: Full-screen program rendered

- **WHEN** VT emulation is enabled and a full-screen program (e.g. an editor) runs remotely
- **THEN** the SSH pane renders the program's screen buffer, updating in place rather than scrolling

### Requirement: Agent conversation scrollback

The agent/chat pane SHALL retain the full conversation and let the user scroll through it when the agent pane is focused, rather than truncating to only the visible messages.

#### Scenario: Scroll up through history

- **WHEN** the agent pane is focused and the conversation is longer than the pane height and the user issues a scroll-up action
- **THEN** the pane reveals earlier messages that had scrolled out of view

#### Scenario: Auto-follow newest at bottom

- **WHEN** the pane is scrolled to the bottom and a new message arrives
- **THEN** the pane stays pinned to the newest message

#### Scenario: Preserve position when scrolled up

- **WHEN** the user has scrolled up from the bottom and a new message arrives
- **THEN** the pane keeps the user's current scroll position rather than jumping to the newest message

### Requirement: SSH cursor display

The SSH pane SHALL display a visible cursor at the terminal's current cursor position while a session is active. The cursor cell SHALL be rendered with a distinct visible style (e.g. reversed colors) so it is discernible from surrounding text.

#### Scenario: Cursor shown at position

- **WHEN** a session is active and the remote terminal reports a cursor position within the visible viewport
- **THEN** the SSH pane visually marks the cell at that row and column as the cursor, using a distinct style

#### Scenario: Cursor tracks output

- **WHEN** remote output moves the cursor
- **THEN** the displayed cursor position updates to match

### Requirement: Agent command highlighting

When the agent runs a command through the run tool, the interface SHALL highlight that command using the same color used for the agent's assistant responses. The highlight SHALL appear in the SSH pane on the exact terminal line where the agent typed the command, and SHALL be distinct from other tool activity.

#### Scenario: Agent command colored

- **WHEN** the agent invokes the run-command tool
- **THEN** the terminal line where the agent typed that command is shown in the assistant-response color in the SSH pane

#### Scenario: Human duplicate not highlighted

- **WHEN** the human types a command whose text is identical to one the agent previously ran
- **THEN** the human's command line is NOT shown in the assistant-response color

#### Scenario: Other tool activity unchanged

- **WHEN** the agent invokes a non-run tool (e.g. read)
- **THEN** that activity is not highlighted as an agent command

