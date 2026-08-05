## Why

Users currently need to run sshagent through the source entrypoint with `bun run src/index.tsx`, which is noisy and makes examples, flags, and day-to-day usage feel like development commands rather than a real CLI. The project should expose its package binary so installed or linked users can run `sshagent` directly from the terminal.

## What Changes

- Add a runnable `sshagent` command path for local/dev installation.
- Preserve the existing CLI surface when invoked through the command, including `login`, `models`, SSH targets, and connection/model flags.
- Document the direct-command workflow so users know how to install/link and run it.
- Keep Bun as the runtime for the command unless a later distribution change introduces a compiled executable.

## Capabilities

### New Capabilities
- `cli-invocation`: Defines how users launch sshagent as a terminal command and how existing arguments are preserved.

### Modified Capabilities

## Impact

- Affected files likely include `package.json`, a bin entrypoint or runtime shebang/wrapper, README usage examples, and any build/link configuration needed for executable package bins.
- No SSH protocol behavior, agent tool behavior, provider behavior, or TUI layout behavior should change.
