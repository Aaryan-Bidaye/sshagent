import type { LanguageModel } from "ai"

/** Metadata about a model offered by a provider. */
export interface ModelInfo {
  id: string
  name: string
  /** Whether the model supports tool/function calling (required by the agent). */
  toolCalls: boolean
}

/**
 * A provider yields a concrete AI SDK language model plus metadata the agent
 * loop needs. Adding a new backend (e.g. Anthropic later) means implementing
 * this interface — the loop and tools never change.
 */
export interface ModelProvider {
  readonly id: string
  /** Human-readable default model id used when none is configured. */
  readonly defaultModel: string
  /**
   * Return a ready-to-use language model for the given model id. May perform
   * auth/token refresh internally. Throws if the provider is not authenticated.
   */
  getModel(modelId?: string): Promise<LanguageModel>
  /** Whether the provider currently has usable credentials. */
  isReady(): Promise<boolean>
  /** List the models available from this provider. Throws if not authenticated. */
  listModels(): Promise<ModelInfo[]>
  /** Whether the given model id is offered by this provider. */
  isKnownModel(id: string): Promise<boolean>
}
