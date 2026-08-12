## Context

See `proposal.md`. The context resolver (`src/agent/context.ts`) already reads
`~/.config/sshagent/SSHAGENT.md` as the lowest-precedence default. Compiled
binaries (via `scripts/build.ts` + `Bun.build --compile`) bundle imported source,
so a template kept as a TypeScript constant is guaranteed to be embedded; an
external `.md` file is not.

## Goals / Non-Goals

**Goals:**
- Zero-touch: a fresh install writes a usable starter context on first run.
- Never clobber an existing context file.
- Single source of truth for the template.

**Non-Goals:**
- Seeding project-local (`./SSHAGENT.md`) files.
- Auto-updating/migrating an existing seeded file when the template changes.

## Decisions

**D1 — Template lives as a bundled TS constant** (`src/agent/contextTemplate.ts`),
not an external markdown file, so it is embedded in the compiled binary. The
prior `examples/SSHAGENT.example.md` is removed to avoid two drifting sources.

**D2 — Seed the machine-wide default only, if missing.** `ensureSeedContext()`
checks `~/.config/sshagent/SSHAGENT.md`; if absent, `mkdir -p` its directory and
write the template. Idempotent and safe to call every startup. It does not touch
higher-precedence locations.

**D3 — Call it once at startup before context resolution** so the seeded file is
available to the normal precedence chain in the same run.

## Risks / Trade-offs

- **Generic template as agent context**: a freshly seeded (unfilled) template is
  loaded as context until the operator edits it. It contains placeholders and
  instructions to fill it in — mildly noisy but harmless, and it signals the user
  to customize. Acceptable.
- **Template drift vs. a filled-in file**: we deliberately never overwrite, so an
  old seeded file won't pick up template improvements. Documented as a non-goal.
