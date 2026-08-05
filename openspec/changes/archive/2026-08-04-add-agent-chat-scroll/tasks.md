# Implementation Tasks

## 1. Scrollable agent pane

- [x] 1.1 Replace the fixed `slice(-N)` message box with an OpenTUI `<scrollbox>` rendering the full conversation
- [x] 1.2 Verify the installed `<scrollbox>` API (sticky-scroll / programmatic scroll props) and wire it up

## 2. Auto-follow behavior

- [x] 2.1 Track whether the view is pinned to the bottom (auto-follow)
- [x] 2.2 On new message, scroll to bottom only while following; otherwise preserve position

## 3. Scroll keybindings

- [x] 3.1 Add PageUp/PageDown (and Shift+Up/Shift+Down) scrolling when the agent pane is focused, without disturbing prompt typing
- [x] 3.2 Re-enable auto-follow when the user scrolls back to the bottom
- [x] 3.3 Document the scroll keys in the README

## 4. Verify

- [x] 4.1 `typecheck` passes and the app boots
- [x] 4.2 A conversation longer than the pane scrolls; new messages follow at bottom but not when scrolled up
