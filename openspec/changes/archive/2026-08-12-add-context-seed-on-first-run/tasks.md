# Implementation Tasks

## 1. Embedded template

- [x] 1.1 Add `src/agent/contextTemplate.ts` exporting the starter template string
- [x] 1.2 Remove `examples/SSHAGENT.example.md` (superseded by the embedded template)

## 2. Seeding

- [x] 2.1 Add `ensureSeedContext()` to `src/agent/context.ts`: write the machine-wide default if missing (mkdir -p), never overwrite; return the path if seeded
- [x] 2.2 Call `ensureSeedContext()` at startup before context resolution

## 3. Docs

- [x] 3.1 Update the README provisioning section: first run auto-creates `~/.config/sshagent/SSHAGENT.md`; edit it in place (no manual copy)

## 4. Verify

- [x] 4.1 `typecheck` passes and the app boots
- [x] 4.2 With an empty HOME, first run creates `~/.config/sshagent/SSHAGENT.md`; an existing file is left unchanged
