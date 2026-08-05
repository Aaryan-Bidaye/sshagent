## 1. Bin Entrypoint

- [x] 1.1 Add a thin executable Bun wrapper for the `sshagent` package command.
- [x] 1.2 Update `package.json` bin mapping to point at the executable wrapper.
- [x] 1.3 Ensure the wrapper delegates to the existing source entrypoint without duplicating CLI routing.

## 2. Documentation

- [x] 2.1 Update README install/run examples to show `sshagent` command usage.
- [x] 2.2 Document the local development install step for making `sshagent` available on `PATH`.
- [x] 2.3 Keep `bun run src/index.tsx` documented only where useful for development.

## 3. Verification

- [x] 3.1 Run typechecking to confirm no TypeScript regressions.
- [x] 3.2 Verify the installed `sshagent login` command reaches the existing login flow.
- [x] 3.3 Verify the installed `sshagent models` command reaches the existing models flow.
- [x] 3.4 Verify representative launch arguments, including positional target, connection flags, and `--model`, are preserved through the `sshagent` command path.
