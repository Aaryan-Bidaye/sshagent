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

