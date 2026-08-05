## Why

Two refinements surfaced after the cursor/command-highlighting change shipped: (1) the SSH cursor was rendered but not visibly styled (color was passed in a way the renderer ignored), so it was invisible; and (2) agent command highlighting only appeared in the agent pane and, when extended to the SSH pane, matched by command text — so a human typing the same command was wrongly highlighted. Highlighting must identify the exact line the agent typed and appear in the SSH pane.

## What Changes

- The SSH cursor SHALL be rendered with a visible style (a distinct cell), fixing the previously invisible cursor.
- Agent command highlighting SHALL also apply in the SSH pane, on the exact terminal line the agent typed the command, and SHALL NOT highlight visually identical commands typed by the human.

## Capabilities

### Modified Capabilities
- `tui-shell`: tighten the SSH cursor display (must be visibly styled) and the agent command highlighting (highlight the exact agent-typed line in the SSH pane, not human duplicates).

## Impact

- Code (already implemented): `src/ssh/terminal.ts` (track agent-typed absolute rows), `src/agent/tools.ts` (mark the line at run time), `src/tui/store.ts` and `src/tui/App.tsx` (per-row flags, styled cursor cell). No protocol/config changes.
