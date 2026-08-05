import { createOpenAICompatible } from "@ai-sdk/openai-compatible"
import type { LanguageModel } from "ai"
import type { ModelInfo, ModelProvider } from "../types.ts"
import { getCopilotToken, isLoggedIn } from "./auth.ts"

const COPILOT_BASE_URL = "https://api.githubcopilot.com"

const COPILOT_HEADERS = {
  "Copilot-Integration-Id": "vscode-chat",
  "Editor-Version": "sshagent/0.1.0",
  "Editor-Plugin-Version": "sshagent/0.1.0",
}

/**
 * GitHub Copilot provider. Copilot exposes an OpenAI-compatible chat API, so we
 * drive it through `@ai-sdk/openai-compatible`. A fresh Copilot token is fetched
 * per model construction (the auth layer caches/refreshes it), and Copilot's
 * required integration headers are attached to every request.
 */
export class CopilotProvider implements ModelProvider {
  readonly id = "copilot"
  readonly defaultModel = "gpt-4o"

  private modelCache?: ModelInfo[]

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
      headers: COPILOT_HEADERS,
      fetch: copilotFetch as typeof fetch,
    })

    return client(modelId ?? this.defaultModel)
  }

  /** List available Copilot models (chat-capable), deduped by id. */
  async listModels(force = false): Promise<ModelInfo[]> {
    if (this.modelCache && !force) return this.modelCache
    const token = await getCopilotToken()
    const res = await fetch(`${COPILOT_BASE_URL}/models`, {
      headers: { ...COPILOT_HEADERS, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    })
    if (!res.ok) throw new Error(`Failed to list models: ${res.status}`)
    const data = (await res.json()) as { data?: RawModel[] } | RawModel[]
    const list = Array.isArray(data) ? data : (data.data ?? [])

    const seen = new Set<string>()
    const models: ModelInfo[] = []
    for (const m of list) {
      if (!m.id || seen.has(m.id)) continue
      // Skip embedding models — only chat models are usable by the agent.
      const type = m.capabilities?.type
      if (type && type !== "chat") continue
      seen.add(m.id)
      models.push({
        id: m.id,
        name: m.name ?? m.id,
        toolCalls: Boolean(m.capabilities?.supports?.tool_calls),
      })
    }
    this.modelCache = models
    return models
  }

  /** Whether the given model id is offered by the provider. */
  async isKnownModel(id: string): Promise<boolean> {
    const models = await this.listModels()
    return models.some((m) => m.id === id)
  }
}

interface RawModel {
  id: string
  name?: string
  capabilities?: {
    type?: string
    supports?: { tool_calls?: boolean }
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
  const res = await fetch(input, { ...init, headers })

  // Copilot's Claude models stream the first tool call at index 1 (not 0),
  // which breaks the OpenAI-compatible stream parser. Normalize tool_call
  // indices to be contiguous from 0 for streaming (SSE) responses.
  const contentType = res.headers.get("content-type") ?? ""
  if (res.body && contentType.includes("event-stream")) {
    return new Response(res.body.pipeThrough(normalizeToolCallIndices()), {
      status: res.status,
      statusText: res.statusText,
      headers: res.headers,
    })
  }
  return res
}

/**
 * Transform an SSE stream, rewriting `tool_calls[].index` so indices appear
 * contiguously from 0 in first-seen order. This is an identity transform for
 * providers that already use 0-based indices (e.g. GPT), and fixes Copilot's
 * Claude models which start at 1.
 */
function normalizeToolCallIndices(): TransformStream<Uint8Array, Uint8Array> {
  const decoder = new TextDecoder()
  const encoder = new TextEncoder()
  const indexMap = new Map<number, number>()
  let buffer = ""

  const remapLine = (line: string): string => {
    const prefix = "data: "
    if (!line.startsWith(prefix)) return line
    const payload = line.slice(prefix.length)
    if (payload === "[DONE]") return line
    try {
      const obj = JSON.parse(payload)
      const calls = obj?.choices?.[0]?.delta?.tool_calls
      if (Array.isArray(calls)) {
        for (const call of calls) {
          if (typeof call.index === "number") {
            if (!indexMap.has(call.index)) indexMap.set(call.index, indexMap.size)
            call.index = indexMap.get(call.index)
          }
        }
        return prefix + JSON.stringify(obj)
      }
    } catch {
      /* not JSON we care about — pass through unchanged */
    }
    return line
  }

  return new TransformStream({
    transform(chunk, controller) {
      buffer += decoder.decode(chunk, { stream: true })
      const lines = buffer.split("\n")
      buffer = lines.pop() ?? "" // keep the trailing partial line
      const out = lines.map(remapLine).join("\n") + "\n"
      controller.enqueue(encoder.encode(out))
    },
    flush(controller) {
      if (buffer) controller.enqueue(encoder.encode(remapLine(buffer)))
    },
  })
}
