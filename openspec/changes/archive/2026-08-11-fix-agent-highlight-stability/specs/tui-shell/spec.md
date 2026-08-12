## MODIFIED Requirements

### Requirement: Agent command highlighting

When the agent runs a command through the run tool, the interface SHALL highlight that command using the same color used for the agent's assistant responses. The highlight SHALL appear in the SSH pane on the exact terminal line where the agent typed the command, SHALL be distinct from other tool activity, and SHALL remain on that line as the terminal scrolls, trims scrollback, and is resized.

#### Scenario: Agent command colored

- **WHEN** the agent invokes the run-command tool
- **THEN** the terminal line where the agent typed that command is shown in the assistant-response color in the SSH pane

#### Scenario: Human duplicate not highlighted

- **WHEN** the human types a command whose text is identical to one the agent previously ran
- **THEN** the human's command line is NOT shown in the assistant-response color

#### Scenario: Other tool activity unchanged

- **WHEN** the agent invokes a non-run tool (e.g. read)
- **THEN** that activity is not highlighted as an agent command

#### Scenario: Highlight stable across scroll and resize

- **WHEN** output scrolls past, scrollback is trimmed, or the panes are resized after an agent command
- **THEN** the highlight stays on the agent's actual command line and no other (e.g. human-typed) line becomes highlighted
