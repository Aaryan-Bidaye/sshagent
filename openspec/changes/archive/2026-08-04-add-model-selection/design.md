## Context

See `proposal.md` for motivation. Current state: `CopilotProvider.getModel(modelId?)` already accepts a model id and defaults to `gpt-4o`; `AppConfig` already has `provider`/`model`; `Agent` reads `config.model` once at construction. The Copilot `/models` endpoint returns the available models with a `capabilities.supports.tool_calls` flag. OpenTUI provides a `<select>` component suitable for a picker.

## Goals / Non-Goals

**Goals:**
- Select the model via flag, config, or live picker with a single resolution path.
- Switch models mid-session without tearing down the SSH session.
- Keep the provider interface unchanged in shape (still `getModel(modelId?)`).

**Non-Goals:**
- Per-provider auth changes or adding non-Copilot providers.
- Persisting a mid-session model switch back to the config file.
- Model-specific prompt tuning.

## Decisions

**D1 — Make the active model mutable on the Agent.** Add `Agent.setModel(id)` and resolve the model at the start of each `send()` (via `provider.getModel(activeModel)`), instead of capturing it once in the constructor. This is what lets the picker take effect on the next turn without reconnecting. Alternative: recreate the Agent on switch — rejected, it would drop conversation history.

**D2 — Model list lives on the provider.** Add `ModelProvider.listModels(): Promise<ModelInfo[]>` (`{ id, name, toolCalls }`). `CopilotProvider` implements it by calling `/models`. The `models` subcommand and the TUI picker both consume this one method. Alternative: fetch in the TUI directly — rejected, it would bypass the provider abstraction.

**D3 — Resolution precedence flag > config > provider default,** computed once at startup in the entry point and passed to the Agent; the picker overrides it live afterward. Validation against `listModels()` gives the "unknown model" error.

**D4 — Picker via OpenTUI `<select>` in an overlay,** opened with a keybinding (`Ctrl+P`), filtered to tool-call-capable models by default. Selecting calls `store.setModel(id)`; cancel closes with no change. The active model is added to the status line.

## Risks / Trade-offs

- **`/models` network call latency on picker open** → fetch once and cache the list in the store after first load; refresh only on demand.
- **Selecting a non-tool-call model breaks tool use** → default the picker to tool-call-capable models and mark others.
- **Keybinding collision** (`Ctrl+P` vs terminal usage) → `Ctrl+P` only opens the picker when the agent pane is focused; when the SSH pane is focused it forwards to the shell as normal.
