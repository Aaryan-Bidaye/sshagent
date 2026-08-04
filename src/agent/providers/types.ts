import type { LanguageModel } from "ai"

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
}
