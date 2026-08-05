## ADDED Requirements

### Requirement: SSH cursor display

The SSH pane SHALL display a visible cursor at the terminal's current cursor position while a session is active.

#### Scenario: Cursor shown at position

- **WHEN** a session is active and the remote terminal reports a cursor position within the visible viewport
- **THEN** the SSH pane visually marks the cell at that row and column as the cursor

#### Scenario: Cursor tracks output

- **WHEN** remote output moves the cursor
- **THEN** the displayed cursor position updates to match

### Requirement: Agent command highlighting

When the agent runs a command through the run tool, the agent pane SHALL display that command using the same color used for the agent's assistant responses, distinct from other tool activity.

#### Scenario: Agent command colored

- **WHEN** the agent invokes the run-command tool
- **THEN** the command it ran is shown in the agent pane in the assistant-response color

#### Scenario: Other tool activity unchanged

- **WHEN** the agent invokes a non-run tool (e.g. read)
- **THEN** that activity is not shown in the assistant-response color
