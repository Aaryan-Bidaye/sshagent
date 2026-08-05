## MODIFIED Requirements

### Requirement: Provider-agnostic model backend

The agent loop SHALL support pluggable LLM providers through an OpenAI-compatible interface and SHALL default to GitHub Copilot when a provider is not otherwise specified. The active model used for each agent turn SHALL be the model chosen through the model-selection capability; when no model has been selected, the agent SHALL use the provider's default model.

#### Scenario: Default provider

- **WHEN** the application starts without an explicit provider selection but with valid GitHub Copilot credentials available
- **THEN** the agent uses GitHub Copilot as the model backend

#### Scenario: Alternate provider selected

- **WHEN** the user configures a different supported provider
- **THEN** the agent uses that provider without other code changes

#### Scenario: Selected model used per turn

- **WHEN** a model has been selected via flag, config, or the in-session picker
- **THEN** each subsequent agent turn issues requests using that model

#### Scenario: Default model when none selected

- **WHEN** no model has been selected by any means
- **THEN** the agent uses the provider's default model
