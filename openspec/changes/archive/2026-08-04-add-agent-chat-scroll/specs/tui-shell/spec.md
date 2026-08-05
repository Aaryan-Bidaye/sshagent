## ADDED Requirements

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
