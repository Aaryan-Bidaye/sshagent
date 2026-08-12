# Implementation Tasks

## 1. Config plumbing

- [x] 1.1 Parse a `--context <path>` flag in `src/config/cli.ts`
- [x] 1.2 Add `contextFile?: string` to `AppConfig` in `src/config/file.ts`

## 2. Context resolver

- [x] 2.1 Add `src/agent/context.ts` resolving the context path (flag > config > `./SSHAGENT.md` > `~/.config/sshagent/SSHAGENT.md`)
- [x] 2.2 Read the markdown; return `{ path, content }` or undefined; error only when an explicitly specified file is missing

## 3. Prompt composition

- [x] 3.1 Add optional `context` to `AgentConfig`; compose `system` = base prompt + `## Operator context` section when present
- [x] 3.2 Add a base-prompt line instructing the agent to honor operational guidance from the context (incl. larger `ssh_run` settle on slow hosts)

## 4. Wire-through + feedback

- [x] 4.1 Resolve the context in `store.ts` at startup and pass it to `Agent`
- [x] 4.2 Surface which context file was loaded (chat/info line)
- [x] 4.3 Document the context file in the README

## 5. Verify

- [x] 5.1 `typecheck` passes and the app boots
- [x] 5.2 A context file's contents reach the composed system prompt; missing explicit file errors; no file is a no-op
