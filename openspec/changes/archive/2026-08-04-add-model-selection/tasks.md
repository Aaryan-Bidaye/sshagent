# Implementation Tasks

## 1. Provider: model discovery

- [x] 1.1 Add `ModelInfo` type and `listModels(): Promise<ModelInfo[]>` to the `ModelProvider` interface
- [x] 1.2 Implement `listModels()` in `CopilotProvider` by calling the Copilot `/models` endpoint (id, name, tool-call support)
- [x] 1.3 Add an `isKnownModel(id)` helper / validation using `listModels()`

## 2. Model resolution

- [x] 2.1 Parse `--model` and `--provider` flags (separate from connection flags)
- [x] 2.2 Resolve active model: flag > config file > provider default, once at startup
- [x] 2.3 Validate the resolved model against `listModels()`; report an "unknown model" error instead of connecting

## 3. Agent: live model switching

- [x] 3.1 Make the active model mutable: add `Agent.setModel(id)` and resolve `getModel(activeModel)` at the start of each `send()`
- [x] 3.2 Expose `store.setModel(id)` and a reactive "active model" signal

## 4. `models` subcommand

- [x] 4.1 Add a `models` command to the entry point that lists available models (marking tool-call support), or reports auth required
- [x] 4.2 Document the command in the README

## 5. In-TUI model picker

- [x] 5.1 Add a picker overlay using OpenTUI `<select>`, populated from cached `listModels()` (tool-call-capable first)
- [x] 5.2 Open the picker with `Ctrl+P` when the agent pane is focused; forward `Ctrl+P` to the shell when the SSH pane is focused
- [x] 5.3 On select, call `store.setModel(id)`; on cancel, leave the active model unchanged
- [x] 5.4 Show the active model in the status line

## 6. Verify

- [x] 6.1 `typecheck` passes
- [x] 6.2 `models` lists Copilot models including `claude-opus-4.8`
- [x] 6.3 Launching with `--model claude-opus-4.8` uses that model; picker switches it live without dropping the SSH session
