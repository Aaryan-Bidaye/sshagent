# connection-config Specification

## Purpose
Resolves which host, user, and credentials to connect to by combining CLI flags, a config file, the user's SSH config, and an interactive prompt, giving a predictable precedence order.
## Requirements
### Requirement: Resolution precedence

The system SHALL resolve connection parameters using the following precedence, highest first: CLI flags, then the application config file, then `~/.ssh/config`, then an interactive prompt.

#### Scenario: CLI flags override config

- **WHEN** the user supplies `--host` on the command line and a different host exists in the config file
- **THEN** the host from the CLI flag is used

#### Scenario: Config file used when no flags

- **WHEN** no connection flags are provided but the config file defines a target
- **THEN** the target from the config file is used

#### Scenario: SSH config fallback

- **WHEN** no flags and no application config define the host, but a matching entry exists in `~/.ssh/config`
- **THEN** the system SHALL derive connection parameters (hostname, user, port, identity file) from that entry

#### Scenario: Interactive prompt as last resort

- **WHEN** no flags, application config, or `~/.ssh/config` entry supply a required parameter
- **THEN** the system SHALL prompt the user in the TUI for the missing parameters before connecting

### Requirement: Connection parameters

The resolved configuration SHALL provide at minimum a hostname, a username, a port, and an authentication method (private key path or agent).

#### Scenario: Missing required parameter

- **WHEN** resolution completes without a required parameter and it cannot be prompted for
- **THEN** the system SHALL report which parameter is missing and SHALL NOT attempt to connect

### Requirement: Credential handling

The system SHALL NOT persist secrets it did not create, and SHALL read private keys only from paths the user configured or provided.

#### Scenario: Key read from configured path

- **WHEN** an identity file path is resolved from flags, config, or `~/.ssh/config`
- **THEN** the private key is read from that path at connect time and is not copied elsewhere

