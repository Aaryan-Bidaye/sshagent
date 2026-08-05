## Context

The package already declares a `bin` mapping for `sshagent`, but the mapped source entrypoint is not yet established as a reliable executable package command. The runtime remains Bun, and the current command parser depends on `Bun.argv` to distinguish subcommands from normal TUI launches.

## Goals / Non-Goals

**Goals:**

- Provide a package bin path that can be installed or linked and run as `sshagent`.
- Keep all existing command forms working through the direct command.
- Make the implementation minimal and avoid changing the SSH session, agent loop, provider, or TUI behavior.
- Document local developer setup with the direct command.

**Non-Goals:**

- Producing a standalone native executable.
- Removing support for `bun run src/index.tsx` during development.
- Changing option names, command names, configuration precedence, authentication storage, or model selection behavior.

## Decisions

- Use a small Bun executable wrapper as the package bin target.
  - Rationale: A wrapper with a `#!/usr/bin/env bun` shebang gives package managers a concrete executable command while keeping the existing TypeScript source entrypoint intact.
  - Alternative considered: Put a shebang directly on `src/index.tsx`. This is smaller, but it couples the source entrypoint to executable packaging details and may be less clear if build output is introduced later.

- Keep argument parsing in `src/index.tsx` and route the wrapper into that file.
  - Rationale: The existing subcommands and TUI launch decision already live there, so forwarding execution avoids duplicating command routing.
  - Alternative considered: Move command routing into the wrapper. That risks drift between development and installed invocation paths.

- Verify command behavior by globally installing or otherwise invoking the package bin during implementation.
  - Rationale: The main risk is argv/shebang/bin-resolution behavior, which is best validated through the actual command path rather than only typechecking. `bun link` registers the package but may not expose the bin directly on `PATH`, so local verification should prefer `bun install -g .`.

## Risks / Trade-offs

- Bun must be on the user's `PATH` → Document Bun as a runtime requirement for the direct command.
- Package-bin argv shape may differ from `bun run src/index.tsx` → Verify `login`, `models`, positional target parsing, and representative flags through the direct `sshagent` command path.
- A wrapper adds one more entrypoint file → Keep it thin and delegate immediately to the existing source entrypoint.
