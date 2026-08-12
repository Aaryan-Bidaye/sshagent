# sshagent

A terminal UI where **you and an AI agent share a single live SSH session**.
Both of you type into the same interactive shell — the agent can run commands
and drive interactive programs while you watch, interject, or take over at any
moment.

Built in TypeScript on [Bun](https://bun.sh) with [OpenTUI](https://opentui.com)
(the terminal UI stack that powers OpenCode). The agent loop uses the Vercel AI
SDK, defaulting to **GitHub Copilot** as the model provider.

## How it works

```
┌──────────────────────┬───────────────────────────┐
│  agent / chat pane   │   live SSH terminal pane  │
│  - conversation      │   - full VT emulation     │
│  - tool activity     │   - human + agent input   │
└──────────────────────┴───────────────────────────┘
```

- A single PTY-backed SSH shell channel is the shared source of truth.
- Human keystrokes and agent-issued input flow through one serialized write
  funnel, so they never interleave mid-write.
- The remote screen is rendered via `@xterm/headless`, so full-screen programs
  (vim, htop, less) work inside the pane.
- The agent calls `ssh_run`, `ssh_type`, and `ssh_read` tools; a turn model lets
  you interrupt it at any time.

## Requirements

- [Bun](https://bun.sh) (`brew install oven-sh/bun/bun`)
- A GitHub Copilot subscription (for the default provider)

## Install

```bash
bun install
bun link
```

`bun link` registers the local package bin so the `sshagent` command is
available from Bun's global bin directory during development.

If your shell cannot find `sshagent`, make sure Bun's global bin directory is on
your `PATH`:

```bash
export PATH="$(bun pm bin -g):$PATH"
```

## Authenticate

Log in to GitHub Copilot once (OAuth device flow):

```bash
sshagent login
```

Open the printed URL, enter the code, and approve. Your GitHub token is stored
at `~/.config/sshagent/auth.json`; the short-lived Copilot API token is fetched
and refreshed automatically.

## Run

```bash
# Connect using a positional target or flags
sshagent user@example.com
sshagent --host example.com --user root --key ~/.ssh/id_ed25519
```

If connection details are missing, sshagent resolves them in this order:

1. **CLI flags** — `--host`, `--user`, `--port`, `--key`, `--password`
2. **App config file** — `./sshagent.config.json` or
   `~/.config/sshagent/config.json`
3. **`~/.ssh/config`** — matched by host alias
4. **Interactive prompt** — asks for anything still missing

### Config file example

`~/.config/sshagent/config.json`:

```json
{
  "connection": { "host": "example.com", "user": "root", "identityFile": "~/.ssh/id_ed25519" },
  "hosts": {
    "prod": { "host": "10.0.0.5", "user": "deploy", "identityFile": "~/.ssh/prod" }
  },
  "provider": "copilot",
  "model": "claude-opus-4.8"
}
```

## Agent context file

Give the agent task-specific instructions and knowledge with a markdown file.
Put persona, the mission, conventions, and operational learnings in it — for
example: "This is a Juniper Routing Director cluster; the RD shell is slow, so
wait for the prompt before the next command." The agent reads it and applies
timing guidance on the fly (e.g. using a longer settle window for `ssh_run`).

Resolution precedence (highest first):

1. `--context <path>` flag
2. config file `contextFile` field
3. `./SSHAGENT.md`
4. `~/.config/sshagent/SSHAGENT.md`

```bash
sshagent --context ./ops/juniper.md root@10.48.7.34
```

The context is loaded once at startup; the interface notes which file was
loaded. Editing the file takes effect on reconnect/restart.

### Provisioning on a new machine

On first run, sshagent **auto-creates** a starter context file at
`~/.config/sshagent/SSHAGENT.md` from an embedded template (it never overwrites an
existing one). Just edit that file for the environment:

```bash
sshagent root@host        # first run seeds ~/.config/sshagent/SSHAGENT.md
$EDITOR ~/.config/sshagent/SSHAGENT.md
```

You must also run `sshagent login` once per machine (the Copilot token is
per-device).

## Choosing a model

By default the agent uses the provider's default model. To pick a different one
(e.g. Claude Opus):

```bash
# List available models (marks tool-call support)
sshagent models

# Launch with a specific model
sshagent --model claude-opus-4.8 user@example.com
```

Model precedence: `--model` flag → config file `model` field → provider default.

You can also switch the model **live** while connected: focus the agent pane and
press `Ctrl+P` to open the model picker (Enter to choose, Esc to cancel). The
active model is shown in the status line.

## Keybindings

| Key      | Action                                        |
|----------|-----------------------------------------------|
| `Ctrl+O` | Switch focus between the agent and SSH panes  |
| `Ctrl+P` | Open the model picker (agent pane)            |
| `PageUp`/`PageDown` | Scroll the focused pane (agent or SSH) |
| `Shift+Up`/`Shift+Down` | Scroll the focused pane line by line |
| `Shift+Left`/`Shift+Right` | Resize the split between panes |
| `Ctrl+G` | Reset the pane split to default |
| `Ctrl+X` | Interrupt the agent's current action          |
| `Ctrl+R` | Reconnect the SSH session                     |
| `Ctrl+Q` | Quit                                          |
| `Tab`    | (in the connect form) move between fields     |

You can also **drag the divider** between the panes with the mouse, and **double-click** it to reset the split.

When the SSH pane is focused, your keystrokes go straight to the remote shell.
When the agent pane is focused, type a message and press Enter to send it.

## Development

```bash
bun run typecheck
bun run src/index.tsx user@example.com # optional: run without linking
```

## Notes

- GitHub Copilot access uses the same undocumented device-flow + token endpoints
  that editor integrations use. These are not an official public API and may
  change. Additional providers (e.g. Anthropic) can be added behind the same
  `ModelProvider` interface.
- Project planning and specifications live under `openspec/`.
