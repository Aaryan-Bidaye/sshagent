## Why

Operators increasingly pair with AI agents to run and debug remote systems, but today the agent and the human work in separate contexts: the agent runs one-shot commands while the human has a different shell, so they never share live terminal state (working directory, environment, running interactive programs). `sshagent` is a terminal UI where a plugged-in AI agent and the human share a single live SSH session, both able to type into the same interactive shell, so the agent can act while the human watches, interjects, or takes over at any moment.

## What Changes

- New standalone TUI application `sshagent` built in TypeScript on Bun using OpenTUI (Solid reconciler), the same UI stack that powers OpenCode.
- A split-pane terminal interface: an agent/chat pane and a live interactive SSH terminal pane.
- A single shared SSH session (one PTY-backed shell channel) that both the human's keystrokes and the agent's injected input write to.
- An OpenCode-style, provider-agnostic AI agent loop (Vercel AI SDK) defaulting to GitHub Copilot via its OpenAI-compatible endpoint, with SSH-oriented tools (`ssh_run`, `ssh_type`, `ssh_read`) plus local tools.
- Connection targeting resolved from CLI flags, then a config file, then `~/.ssh/config`, then an interactive in-TUI prompt.
- Rendering starts line-oriented, then upgrades to full VT emulation (`@xterm/headless`) so full-screen remote programs (vim, htop, less) work inside the pane.

## Capabilities

### New Capabilities
- `ssh-session`: Establish and manage a single interactive SSH shell channel (PTY) that supports concurrent input from both the human and the agent, output streaming, and resize.
- `connection-config`: Resolve SSH connection targets from CLI flags, a config file, `~/.ssh/config`, and an interactive prompt, with a defined precedence order.
- `tui-shell`: OpenTUI split-pane terminal interface with focus management, an input router that directs keystrokes to the SSH session, and rendering of remote terminal output.
- `agent-loop`: A provider-agnostic AI agent loop (defaulting to GitHub Copilot) with tool-calling that exposes SSH tools and coordinates turn-taking so the agent and human do not clobber the shared TTY.

### Modified Capabilities
<!-- None: this is a greenfield project with no existing specs. -->

## Impact

- New codebase: `src/` TypeScript modules for SSH session, config resolution, TUI, and agent loop; `package.json`, Bun runtime.
- New dependencies: `@opentui/core`, `@opentui/solid`, `ssh2`, `@xterm/headless`, `ai`, `@ai-sdk/openai-compatible`.
- Requires Bun installed locally; requires GitHub Copilot credentials (via OAuth device-flow login) at runtime.
- Handles SSH credentials (private keys, known hosts) and remote command execution — security-sensitive surface.
