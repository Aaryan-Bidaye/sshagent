# Implementation Tasks

## 1. Emulator: expose full buffer

- [x] 1.1 Add `bufferLines()` returning scrollback + screen lines (`baseY + rows`)
- [x] 1.2 Add `cursorAbsolute()` returning `{ x, y: baseY + cursorY }`
- [x] 1.3 Add `agentRowFlagsAbsolute()` (or map existing agent rows to buffer-line indices)
- [x] 1.4 Detect alt-screen so scrollback is skipped for full-screen programs

## 2. Store: push buffer state

- [x] 2.1 Push `bufferLines()` (as the SSH content), absolute cursor, and absolute agent flags on each emulator update

## 3. App: scrollable SSH pane

- [x] 3.1 Render the SSH pane in a `<scrollbox stickyScroll stickyStart="bottom">` over the buffer lines
- [x] 3.2 Keep the cursor overlay on the absolute cursor row only; keep agent-green per absolute row
- [x] 3.3 Confirm the scrollbar shows on the side like the agent pane

## 4. Scroll keybindings

- [x] 4.1 Hold a scrollbox ref; on SSH-pane focus, PageUp/PageDown and Shift+Up/Shift+Down scroll it
- [x] 4.2 Intercept those keys before PTY forwarding so they are not sent to the shell
- [x] 4.3 Document the SSH scroll keys in the README

## 5. Verify

- [x] 5.1 `typecheck` passes and the app boots
- [x] 5.2 SSH output beyond the pane height scrolls back with a scrollbar; follows at bottom; preserves position when scrolled up; cursor hidden while scrolled up
