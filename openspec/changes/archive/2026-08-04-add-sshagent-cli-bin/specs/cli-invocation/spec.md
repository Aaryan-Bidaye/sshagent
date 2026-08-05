## Purpose

Defines the terminal command contract for launching sshagent directly, so users can run the application and its subcommands without spelling out the Bun source entrypoint.

## ADDED Requirements

### Requirement: Direct sshagent command invocation
The system SHALL provide an executable `sshagent` command for package-linked or installed usage.

#### Scenario: Launching the TUI through the command
- **WHEN** a user runs `sshagent user@example.com`
- **THEN** the system launches the same TUI connection flow as `bun run src/index.tsx user@example.com`

#### Scenario: Running the login subcommand through the command
- **WHEN** a user runs `sshagent login`
- **THEN** the system starts the existing GitHub Copilot login flow

#### Scenario: Running the models subcommand through the command
- **WHEN** a user runs `sshagent models`
- **THEN** the system lists models using the existing models command behavior

### Requirement: CLI argument compatibility
The `sshagent` command SHALL preserve the existing positional target and flag semantics exposed by the current source entrypoint.

#### Scenario: Connection flags are forwarded
- **WHEN** a user runs `sshagent --host example.com --user root --key ~/.ssh/id_ed25519`
- **THEN** the system resolves the SSH connection using those flag values with the existing precedence rules

#### Scenario: Model flag is forwarded
- **WHEN** a user runs `sshagent --model claude-opus-4.8 user@example.com`
- **THEN** the system selects that model using the existing model precedence rules

### Requirement: Documented command setup
The system SHALL document how a development user can make the `sshagent` command available on their terminal path.

#### Scenario: User follows local setup documentation
- **WHEN** a user follows the documented local command setup steps
- **THEN** they can run `sshagent login`, `sshagent models`, and `sshagent <target>` without invoking `bun run src/index.tsx`
