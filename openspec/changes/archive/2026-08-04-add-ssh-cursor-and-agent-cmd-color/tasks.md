# Implementation Tasks

## 1. Expose cursor position

- [x] 1.1 Add a `setSshCursor({x,y})` sink and push the emulator cursor from the update callback in `store.ts`
- [x] 1.2 Add a reactive cursor signal in `App.tsx`

## 2. Render the cursor in the SSH pane

- [x] 2.1 Render the SSH viewport line-by-line instead of a single text block
- [x] 2.2 On the cursor's row, render the cursor cell with reversed colors (visible block), clamped to viewport bounds

## 3. Agent command color

- [x] 3.1 Add a `command` chat role colored with the assistant green in `roleColor`
- [x] 3.2 In the store's `onToolCall`, emit the `command` role showing the command for the run tool; keep other tools as `tool`

## 4. Verify

- [x] 4.1 `typecheck` passes and the app boots
- [x] 4.2 Cursor is visible in the SSH pane and tracks output; agent-run commands appear green
