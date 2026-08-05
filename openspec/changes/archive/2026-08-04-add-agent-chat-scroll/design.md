## Context

See `proposal.md`. The agent pane in `src/tui/App.tsx` currently renders `chat().slice(-N)` inside a plain `<box>`, so history is hard-truncated. OpenTUI provides a `<scrollbox>` component with sticky-scroll support. Keyboard input in the agent pane is currently consumed by the message `<input>`, so scroll keys must not collide with typing.

## Goals / Non-Goals

**Goals:**
- Full conversation scrollable when the agent pane is focused.
- Sticky auto-follow at the bottom; preserve position when scrolled up.
- Scroll keys that don't interfere with typing a message.

**Non-Goals:**
- Scrollback for the SSH pane (already handled by VT emulation).
- Search or copy within the conversation.
- Persisting conversation to disk.

## Decisions

**D1 — Use OpenTUI `<scrollbox>` for the message list.** Replace the fixed `slice(-N)` box with a `<scrollbox>` containing the full `chat()` list. Alternative: manual offset math on a plain box — rejected, `<scrollbox>` already handles clipping, sticky scroll, and a scrollbar.

**D2 — Sticky auto-follow via the scrollbox's stick-to-bottom behavior,** tracking whether the view is at the bottom. New messages call the scrollbox scroll-to-bottom only while "following"; scrolling up disables follow until the user returns to the bottom.

**D3 — Scroll keys: `PageUp`/`PageDown` and `Shift+Up`/`Shift+Down` when the agent pane is focused,** so plain `Up`/`Down` and text keys still edit the prompt. These are handled in the global `useKeyboard` before the prompt input sees them.

## Risks / Trade-offs

- **Scroll keys colliding with the focused `<input>`** → use modifier/paging keys (not plain arrows) and intercept them in `useKeyboard`.
- **`<scrollbox>` API differences** → verify the exact props (sticky, programmatic scroll) against the installed OpenTUI version during implementation; fall back to tracking a scroll offset if needed.
