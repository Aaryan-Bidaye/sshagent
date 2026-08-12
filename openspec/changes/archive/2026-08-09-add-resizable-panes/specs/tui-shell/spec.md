## ADDED Requirements

### Requirement: Resizable split

The interface SHALL let the user adjust the width split between the agent pane and the SSH pane, by mouse and by keyboard, and SHALL provide a way to reset the split to its default. The split SHALL be clamped so neither pane collapses below a usable minimum.

#### Scenario: Drag the divider

- **WHEN** the user drags the divider between the two panes
- **THEN** the split moves to follow the pointer and both panes re-lay out to the new widths

#### Scenario: Keyboard resize

- **WHEN** the user presses the resize-left or resize-right action
- **THEN** the split moves by a step in that direction, within the clamped bounds

#### Scenario: Reset the split

- **WHEN** the user invokes the reset action (keyboard reset key or double-clicking the divider)
- **THEN** the split returns to the default ratio

#### Scenario: SSH terminal reflows to new width

- **WHEN** the SSH pane's width changes due to a resize
- **THEN** the remote terminal's column count is updated to match the new pane width

#### Scenario: Panes stay usable

- **WHEN** the user resizes toward an extreme
- **THEN** the split stops at a minimum width for each pane rather than collapsing either one
