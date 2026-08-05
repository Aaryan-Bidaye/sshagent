# agent-loop Specification

## Purpose
Runs the AI agent that drives the shared SSH session, exposing tools the model can call to run commands and read terminal state, while coordinating turn-taking so the agent and human do not corrupt the shared terminal.
## Requirements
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

### Requirement: GitHub Copilot authentication

The system SHALL authenticate to GitHub Copilot using the GitHub OAuth device flow, SHALL exchange the resulting GitHub token for a short-lived Copilot API token, and SHALL refresh that token before it expires.

#### Scenario: First-time login

- **WHEN** the user starts a Copilot login and no valid credentials are stored
- **THEN** the system SHALL present a device code and verification URL, poll for authorization, and persist the GitHub OAuth token on success

#### Scenario: Token refresh

- **WHEN** a stored Copilot API token is expired or near expiry
- **THEN** the system SHALL obtain a fresh Copilot API token from the stored GitHub OAuth token without requiring the user to log in again

#### Scenario: Not authenticated

- **WHEN** the agent is invoked without valid stored credentials and login has not been completed
- **THEN** the system SHALL report that authentication is required and SHALL NOT attempt model requests

### Requirement: SSH tool set

The agent SHALL be able to interact with the shared SSH session through tools, including running a command, injecting raw keystrokes, and reading current terminal output.

#### Scenario: Agent runs a command

- **WHEN** the model calls the run-command tool with a command string
- **THEN** the command is written to the shared session followed by a newline, and the resulting output is captured

#### Scenario: Agent injects keystrokes

- **WHEN** the model calls the type tool with raw input
- **THEN** the raw input is written to the shared session without an implied newline

#### Scenario: Agent reads terminal state

- **WHEN** the model calls the read tool
- **THEN** it receives the current terminal output or screen buffer contents

### Requirement: Tool-calling loop

The agent SHALL run an iterative loop that sends model requests, executes any requested tool calls, feeds results back to the model, and continues until the model produces a final response.

#### Scenario: Multi-step task

- **WHEN** the model requests one or more tool calls in response to a user instruction
- **THEN** the loop executes each tool, returns results to the model, and repeats until the model returns a final answer

### Requirement: Shared-terminal turn coordination

The system SHALL coordinate access to the shared session so that agent-issued input and human input do not interleave destructively, and the human SHALL be able to interrupt an in-progress agent action.

#### Scenario: Human interrupts the agent

- **WHEN** the agent is executing a command and the human takes over input
- **THEN** the system SHALL let the human's input reach the shell and SHALL allow halting the agent's current action

#### Scenario: No destructive interleave

- **WHEN** the agent is mid-write to the shared session
- **THEN** the system SHALL prevent human and agent bytes from being interleaved within the same atomic write

