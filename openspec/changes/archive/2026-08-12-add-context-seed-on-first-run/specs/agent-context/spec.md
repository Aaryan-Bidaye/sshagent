## ADDED Requirements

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
