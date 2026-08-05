# Implementation Tasks

## 1. Visible cursor

- [x] 1.1 Render the SSH cursor cell via the `style` prop (reversed colors) so it is visible

## 2. Strict agent command highlighting

- [x] 2.1 Track agent-typed lines by absolute buffer row in `TerminalEmulator` (`markAgentLine`, `agentRowFlags`)
- [x] 2.2 Mark the current prompt line in `ssh_run` before writing the command
- [x] 2.3 Push per-row flags to the SSH pane and color flagged rows in the assistant green
- [x] 2.4 Remove the command-text matching so human duplicates are not highlighted

## 3. Verify

- [x] 3.1 `typecheck` passes and the app boots
- [x] 3.2 Agent-run command line is green; a human-typed identical command is not
