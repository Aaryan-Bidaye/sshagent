import type { ModelProvider } from "./types.ts"
import { CopilotProvider } from "./copilot/index.ts"

/**
 * Registry of available providers. GitHub Copilot is the default; additional
 * providers (e.g. Anthropic) can be registered here later without touching the
 * agent loop.
 */
const providers: Record<string, () => ModelProvider> = {
  copilot: () => new CopilotProvider(),
}

export const DEFAULT_PROVIDER = "copilot"

export function getProvider(id: string = DEFAULT_PROVIDER): ModelProvider {
  const factory = providers[id]
  if (!factory) {
    throw new Error(`Unknown provider "${id}". Available: ${Object.keys(providers).join(", ")}`)
  }
  return factory()
}
