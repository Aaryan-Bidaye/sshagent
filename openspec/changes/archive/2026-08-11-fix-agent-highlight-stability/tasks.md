# Implementation Tasks

## 1. Marker-based tracking

- [x] 1.1 Replace the agent-row index `Set` with a list of xterm markers in `TerminalEmulator`
- [x] 1.2 `markAgentLine()` registers a marker at the cursor line; prune disposed markers
- [x] 1.3 Compute `agentRowFlags()`/`agentRowFlagsAbsolute()` from live markers' `.line`
- [x] 1.4 Return no highlights on the alternate screen; dispose markers on teardown

## 2. Verify

- [x] 2.1 `typecheck` passes and the app boots
- [x] 2.2 Agent command stays green (human duplicate not) across heavy scrollback and a resize
