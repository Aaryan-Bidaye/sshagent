# Implementation Tasks

## 1. Split-ratio state

- [x] 1.1 Add a `splitRatio` signal (default 0.4) with a clamp helper ([0.2, 0.75])
- [x] 1.2 Derive the agent pane width and `sshCols()` from the ratio (SSH width follows)
- [x] 1.3 Confirm the existing resize effect reflows the emulator when the ratio changes

## 2. Keyboard resize

- [x] 2.1 `Shift+Left`/`Shift+Right` nudge the ratio by 0.05, clamped
- [x] 2.2 Intercept those keys before PTY forwarding when the SSH pane is focused
- [x] 2.3 Add a reset key that restores the default ratio
- [x] 2.4 Document the resize/reset keys in the README

## 3. Draggable divider

- [x] 3.1 Enable mouse events on the renderer
- [x] 3.2 Render a thin divider element between the panes
- [x] 3.3 `onMouseDrag` sets the ratio from the pointer column (clamped)
- [x] 3.4 Double-click the divider resets to the default ratio

## 4. Verify

- [x] 4.1 `typecheck` passes and the app boots
- [x] 4.2 Dragging and Shift+Left/Right resize the panes; reset restores default; SSH reflows; panes never collapse
