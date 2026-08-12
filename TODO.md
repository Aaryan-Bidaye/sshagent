# sshagent — Ideas / To-Do

Backlog of ideas to explore and turn into OpenSpec changes when ready.

## Session logging

Record the shared SSH session so it can be reviewed later.

- Capture terminal output (and optionally the agent conversation) to a file per session.
- Decide format: raw bytes (replayable with a player) vs. plain-text transcript vs. asciinema-style timing.
- Distinguish human vs. agent input in the log (we already tag writers `human`/`agent`).
- Where to store: `~/.local/share/sshagent/logs/<host>-<timestamp>.log` (or config-driven).
- Opt-in via config/flag; consider redaction of secrets (passwords typed inline).
- Open question: log the emulated screen, the raw stream, or both?

## Multiple hosts

Support more than one SSH session at once.

- Connect to several hosts and switch between them (tabs? a host picker like the model picker?).
- One agent driving many sessions vs. one agent per session — big design decision.
- Config: define named hosts (already have `hosts` map in AppConfig) and open several.
- Agent tools would need a "which host" target (e.g. `ssh_run(host, command)`), or an "active host" the agent operates on.
- Layout question: N SSH panes vs. one visible + background sessions.
- Open question: does the agent see all hosts' state, or only the focused one?
