# agent-context Specification

## Purpose
Lets the operator define the agent's task and supply learned knowledge by loading an optional markdown context file into the agent's system prompt.
## Requirements
### Requirement: Context file resolution

The system SHALL resolve an optional markdown context file using the precedence, highest first: a CLI flag, then a config-file field, then default file locations. When none is found, the agent SHALL run with only its base prompt.

#### Scenario: Context from CLI flag

- **WHEN** the user provides a context-file flag pointing to an existing markdown file
- **THEN** that file is used as the operator context, overriding any config-file value

#### Scenario: Context from config file

- **WHEN** no flag is given but the config file specifies a context file that exists
- **THEN** that file is used as the operator context

#### Scenario: Default context file

- **WHEN** neither a flag nor config specifies a context file, but a default context file exists in a known location
- **THEN** that file is used as the operator context

#### Scenario: No context file

- **WHEN** no context file is provided or found
- **THEN** the agent runs with only its base prompt and reports no error

#### Scenario: Missing specified file

- **WHEN** a context file is explicitly specified but does not exist
- **THEN** the system SHALL report that the specified context file was not found

### Requirement: Context injection into the agent

When an operator context file is loaded, the system SHALL include its contents in the agent's system prompt, in addition to the base prompt.

#### Scenario: Context reaches the model

- **WHEN** an operator context file is loaded and the agent runs a turn
- **THEN** the model's system prompt includes the context file's contents alongside the base prompt

#### Scenario: Operational guidance honored on the fly

- **WHEN** the operator context states timing or behavior guidance (e.g. a host needs longer waits before commands)
- **THEN** the agent is instructed to honor that guidance using existing tool parameters (e.g. a larger settle window on the run tool)

### Requirement: Loaded-context feedback

The system SHALL make it discoverable which context file, if any, was loaded for the session.

#### Scenario: Report loaded context

- **WHEN** a context file is loaded at startup
- **THEN** the interface indicates that the context was loaded and from where

### Requirement: First-run context seeding

On startup, when no machine-wide default context file exists, the system SHALL create it from an embedded starter template, without overwriting any existing file.

#### Scenario: Seed on first run

- **WHEN** the application starts and the machine-wide default context file does not exist
- **THEN** the system SHALL create the directory if needed and write the embedded starter template to the machine-wide default context path

#### Scenario: Existing file preserved

- **WHEN** the application starts and a context file already exists at the machine-wide default path
- **THEN** the system SHALL leave it unchanged

#### Scenario: Seeded file participates in resolution

- **WHEN** a context file has been seeded and no higher-precedence context (flag, config, or local file) is provided
- **THEN** the agent loads the seeded file as its operator context

