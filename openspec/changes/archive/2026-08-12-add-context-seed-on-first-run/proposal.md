## Why

The operator context file is not bundled into the compiled binary, so a fresh install has no `~/.config/sshagent/SSHAGENT.md` and requires a manual copy step. Seeding a starter template on first run makes a new machine usable immediately and gives the operator a structured file to fill in.

## What Changes

- Embed a generic starter context template in the binary (a bundled source constant).
- On startup, if the machine-wide default context file (`~/.config/sshagent/SSHAGENT.md`) does not exist, create the directory and write the template there. Never overwrite an existing file.
- Update docs: provisioning no longer requires a manual copy; the file is auto-created and then edited in place.

## Capabilities

### Modified Capabilities
- `agent-context`: add first-run seeding of the machine-wide default context file from an embedded template.

## Impact

- Code: new `src/agent/contextTemplate.ts` (embedded template), `src/agent/context.ts` (`ensureSeedContext`), startup wiring in `src/tui/store.ts` (or entrypoint). README provisioning section updated; the standalone `examples/SSHAGENT.example.md` is superseded by the embedded template.
