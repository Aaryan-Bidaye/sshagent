# model-selection Specification

## Purpose
Lets the user discover, choose, and switch the AI model that drives the agent — via CLI flag, config file, or an in-session picker — without changing code or reconnecting.
## Requirements
### Requirement: List available models

The system SHALL provide a way to list the models available from the active provider, indicating for each whether it supports tool calls.

#### Scenario: List models command

- **WHEN** the user runs the models-listing command with valid provider credentials
- **THEN** the system SHALL output the available model identifiers, and SHALL indicate which support tool calls

#### Scenario: Not authenticated

- **WHEN** the user requests the model list without valid provider credentials
- **THEN** the system SHALL report that authentication is required and SHALL NOT list models

### Requirement: Select model at launch

The system SHALL let the user select the active model and provider at launch, resolving the value with the precedence: CLI flag, then config file, then a provider default.

#### Scenario: Model from CLI flag

- **WHEN** the user passes a model selection flag at launch
- **THEN** the agent uses that model for the session, overriding any config-file value

#### Scenario: Model from config file

- **WHEN** no model flag is provided but the config file specifies a model
- **THEN** the agent uses the config-file model

#### Scenario: Falls back to provider default

- **WHEN** neither a flag nor a config-file value specifies a model
- **THEN** the agent uses the provider's default model

#### Scenario: Unknown model

- **WHEN** the selected model is not among the provider's available models
- **THEN** the system SHALL report the invalid selection rather than sending requests to a nonexistent model

### Requirement: Switch model during a session

The system SHALL let the user change the active model mid-session through an in-TUI picker, and subsequent agent turns SHALL use the newly selected model without reconnecting the SSH session.

#### Scenario: Open picker and switch

- **WHEN** the user opens the model picker and selects a different available model
- **THEN** the active model changes and the next agent turn uses it, while the SSH session remains connected

#### Scenario: Cancel picker

- **WHEN** the user opens the model picker and cancels without choosing
- **THEN** the active model is unchanged

### Requirement: Show active model

The system SHALL display the currently active model in the interface.

#### Scenario: Active model visible

- **WHEN** a session is running
- **THEN** the interface shows the identifier of the model currently in use

