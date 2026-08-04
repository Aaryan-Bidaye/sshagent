# Implementation Tasks

## 1. Project scaffold

- [x] 1.1 Install Bun locally and verify `bun --version` runs
- [x] 1.2 Scaffold the OpenTUI Solid project (`bun create tui`) into the repo, keeping `openspec/` and `.opencode/` intact
- [x] 1.3 Add dependencies: `@opentui/core`, `@opentui/solid`, `ssh2`, `@xterm/headless`, `ai`, `@ai-sdk/anthropic`
- [x] 1.4 Install the OpenTUI agent skill (`npx skills add anomalyco/opentui --skill opentui`)
- [x] 1.5 Establish `src/` layout (session, config, tui, agent) and a runnable entrypoint that renders an empty split-pane shell

## 2. Connection config (capability: connection-config)

- [x] 2.1 Define a resolved connection config type (host, user, port, auth method)
- [x] 2.2 Parse CLI flags (`--host`, `--user`, `--port`, `--key`) with highest precedence
- [x] 2.3 Load the application config file if present
- [x] 2.4 Parse `~/.ssh/config` and derive parameters for a matching host
- [x] 2.5 Implement the precedence merge (flags > config > ssh_config > prompt) and report missing required params
- [x] 2.6 Add an interactive TUI prompt for any unresolved required parameters
- [x] 2.7 Read private keys only from resolved paths at connect time; never persist secrets

## 3. SSH session (capability: ssh-session)

- [x] 3.1 Implement `SshSession.connect()` via `ssh2` opening one PTY-backed `shell()` channel
- [x] 3.2 Surface descriptive errors and guarantee no partially-open session on failure
- [x] 3.3 Expose a single guarded `write()` funnel (mutex/queue) so concurrent writers never interleave mid-write
- [x] 3.4 Stream stdout/stderr incrementally to registered consumers via `onData()`
- [x] 3.5 Implement `resize(rows, cols)` propagating dimensions to the remote PTY
- [x] 3.6 Implement `close()` releasing channel and connection; wire to app exit

## 4. TUI shell (capability: tui-shell)

- [x] 4.1 Build the split-pane layout: agent/chat pane + SSH terminal pane
- [x] 4.2 Implement focus management with a visible focus indicator and a focus-switch action
- [x] 4.3 Implement the input router: SSH-pane focus → session `write()`, agent-pane focus → prompt editing
- [x] 4.4 Render remote output line-oriented (Stage 1) in the SSH pane, preserving order
- [x] 4.5 Wire pane resize events to `SshSession.resize()`

## 5. Agent loop (capability: agent-loop)

- [x] 5.1 Define a provider interface and set up a provider-agnostic model client via the AI SDK
- [x] 5.1a Implement GitHub Copilot auth: OAuth device-flow login, token cache, and refresh
- [x] 5.1b Implement the Copilot OpenAI-compatible model client as the default provider
- [x] 5.2 Implement the `ssh_run` tool (command + newline, capture output)
- [x] 5.3 Implement the `ssh_type` tool (raw keystrokes, no newline)
- [x] 5.4 Implement the `ssh_read` tool (current output / screen buffer)
- [x] 5.5 Implement the iterative tool-calling loop (request → tool exec → feed back → repeat to final)
- [x] 5.6 Render conversation messages and tool activity in the agent pane
- [x] 5.7 Implement turn coordination: prevent destructive interleave and allow the human to interrupt/halt an in-progress agent action

## 6. Full VT emulation (capability: tui-shell — Stage 2)

- [x] 6.1 Pipe session output through `@xterm/headless` to maintain an off-screen screen buffer
- [x] 6.2 Paint the xterm cell buffer into the OpenTUI SSH pane each frame (in-place updates)
- [x] 6.3 Keep xterm buffer dimensions synced with pane resize
- [x] 6.4 Verify full-screen programs (vim, htop, less) render correctly; retain line-oriented mode as fallback

## 7. Polish

- [x] 7.1 Finalize keybindings (focus switch, interrupt agent, quit)
- [x] 7.2 Handle disconnect/reconnect and clear error surfacing
- [x] 7.3 Write README with setup (Bun, provider API key), config format, and usage
- [x] 7.4 Manual end-to-end test: human + agent sharing one live session against a real host
