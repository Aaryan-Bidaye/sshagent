## ADDED Requirements

### Requirement: SSH pane scrollback

The SSH pane SHALL let the user scroll back through the terminal's retained scrollback history, with a scrollbar indicating position, when the SSH pane is focused.

#### Scenario: Scroll up through SSH history

- **WHEN** the SSH pane is focused and output has scrolled past the top and the user issues a scroll-up action
- **THEN** the pane reveals earlier terminal output from scrollback and shows a scrollbar

#### Scenario: Scroll keys not sent to shell

- **WHEN** the SSH pane is focused and the user presses a scroll key (PageUp/PageDown or Shift+Up/Shift+Down)
- **THEN** the pane scrolls and that key is NOT forwarded to the remote shell

#### Scenario: Auto-follow live output at bottom

- **WHEN** the SSH pane is scrolled to the bottom and new output arrives
- **THEN** the pane stays pinned to the newest output

#### Scenario: Preserve position when scrolled up

- **WHEN** the user has scrolled up and new output arrives
- **THEN** the pane keeps the user's scroll position rather than jumping to the bottom

#### Scenario: Cursor only at live bottom

- **WHEN** the SSH pane is scrolled up into history
- **THEN** the terminal cursor is not shown on the historical rows
