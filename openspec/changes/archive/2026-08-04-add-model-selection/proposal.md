## Why

The agent currently uses a single hard-coded model (`gpt-4o`). Users want to choose which model drives the session — e.g. `claude-opus-4.8` for stronger reasoning or a cheaper model for routine work — without editing code, and to switch mid-session as tasks change.

## What Changes

- Add a `--model` (and `--provider`) CLI flag to select the model at launch.
- Add a `models` subcommand that lists the models available from the current provider (Copilot), highlighting which support tool calls.
- Read the model from the config file (`model` / `provider` fields already exist) as a default when no flag is given, with clear precedence.
- Add an in-TUI **live model picker**: a keybinding opens a searchable list of available models and switches the active model for subsequent agent turns, mid-session, without reconnecting SSH.
- Surface the currently active model in the TUI status line.

## Capabilities

### New Capabilities
- `model-selection`: Discover available models from the provider, choose the active model via CLI flag, config file, or an in-TUI picker, switch it live during a session, and show the active model.

### Modified Capabilities
- `agent-loop`: The provider/model is no longer implicitly fixed; the agent loop SHALL use the model chosen through the model-selection capability, defaulting to a provider default only when none is selected.

## Impact

- Code: `src/agent/providers/copilot/*` (list models, accept model id), `src/agent/loop.ts` (swap active model between turns), `src/config/cli.ts` (parse `--model`/`--provider`), `src/index.tsx` (`models` subcommand), `src/tui/*` (picker component, status line, keybinding).
- No new dependencies. No SSH or auth changes.
