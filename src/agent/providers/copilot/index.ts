import { createOpenAICompatible } from "@ai-sdk/openai-compatible"
import type { LanguageModel } from "ai"
import type { ModelProvider } from "../types.ts"
import { getCopilotToken, isLoggedIn } from "./auth.ts"

const COPILOT_BASE_URL = "https://api.githubcopilot.com"

/**
 * GitHub Copilot provider. Copilot exposes an OpenAI-compatible chat API, so we
 * drive it through `@ai-sdk/openai-compatible`. A fresh Copilot token is fetched
 * per model construction (the auth layer caches/refreshes it), and Copilot's
 * required integration headers are attached to every request.
 */
export class CopilotProvider implements ModelProvider {
  readonly id = "copilot"
  readonly defaultModel = "gpt-4o"

  async isReady(): Promise<boolean> {
    return isLoggedIn()
  }

  async getModel(modelId?: string): Promise<LanguageModel> {
    // Ensure we have (and cache) a valid token before building the client.
    await getCopilotToken()

    const client = createOpenAICompatible({
      name: "copilot",
      baseURL: COPILOT_BASE_URL,
      // Resolve a fresh token for every request via the async header hook.
      headers: {
        "Copilot-Integration-Id": "vscode-chat",
        "Editor-Version": "sshagent/0.1.0",
        "Editor-Plugin-Version": "sshagent/0.1.0",
      },
      fetch: copilotFetch as typeof fetch,
    })

    return client(modelId ?? this.defaultModel)
  }
}

/**
 * Custom fetch that injects a fresh bearer token on each call, so long-running
 * sessions transparently survive token expiry/refresh.
 */
const copilotFetch = async (
  input: Parameters<typeof fetch>[0],
  init?: Parameters<typeof fetch>[1],
): Promise<Response> => {
  const token = await getCopilotToken()
  const headers = new Headers(init?.headers)
  headers.set("Authorization", `Bearer ${token}`)
  return fetch(input, { ...init, headers })
}
