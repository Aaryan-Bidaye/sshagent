## Why

The agent runs with a fixed, generic system prompt. Operators want to give it task-specific context up front — what we're doing, domain knowledge, conventions, and operational learnings (e.g. "the Juniper RD shell is slow; wait for the prompt before the next command"). A markdown context file lets the operator define the agent's mission and pass along accumulated knowledge without editing code.

## What Changes

- Load an optional markdown context file and inject its contents into the agent's system prompt.
- Resolve the file from: a `--context <path>` flag, then a config `contextFile` field, then default files (`./SSHAGENT.md`, then `~/.config/sshagent/SSHAGENT.md`).
- Reinforce in the base prompt that the agent should honor operational guidance from the context — including timing (e.g. passing a larger `quietMs` to `ssh_run` on slow hosts), which the agent applies on the fly via existing tool parameters.
- Surface which context file was loaded so the operator has feedback.

## Capabilities

### New Capabilities
- `agent-context`: Resolve and load an optional markdown context file and inject it into the agent's system prompt, so the operator can define the agent's task and supply learned knowledge.

## Impact

- Code: `src/config/cli.ts` (`--context`), `src/config/file.ts` (`contextFile` in AppConfig), new `src/agent/context.ts` (resolve + read), `src/agent/loop.ts` (compose system prompt), `src/tui/store.ts` (resolve at startup, surface loaded path). No SSH protocol changes.
- Docs: README section on the context file.
