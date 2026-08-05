## MODIFIED Requirements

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
