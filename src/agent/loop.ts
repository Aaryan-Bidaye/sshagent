import { streamText, stepCountIs, type ModelMessage } from "ai"
import { getProvider } from "./providers/index.ts"
import { createSshTools, type ToolContext } from "./tools.ts"
import { AgentInterrupted } from "./turn.ts"

export interface AgentEvents {
  /** A new assistant text chunk / final message is available. */
  onAssistant?: (text: string) => void
  /** A tool was invoked. */
  onToolCall?: (name: string, input: unknown) => void
  /** A tool returned. */
  onToolResult?: (name: string, output: unknown) => void
}

const SYSTEM_PROMPT = `You are sshagent, an AI operator sharing a single live SSH
session with a human. You and the human type into the SAME shell, so state
(working directory, environment, running programs) is shared.

Guidelines:
- Use ssh_run for normal commands. Use ssh_type for interactive prompts or
  control characters. Use ssh_read to inspect the screen without acting.
- Prefer small, verifiable steps. Explain what you observe.
- The human may take over at any time; if interrupted, stop and summarize.
- Never assume a command succeeded — read the output.
- Honor any operational guidance in the operator context below, including
  timing: if the context says a host is slow or needs waits before/after
  commands, pass a larger quietMs to ssh_run/ssh_type accordingly.`

export interface AgentConfig {
  providerId?: string
  model?: string
  maxSteps?: number
  /** Operator-provided markdown context, appended to the system prompt. */
  context?: string
}

/** Compose the effective system prompt from the base prompt plus operator context. */
function composeSystemPrompt(context?: string): string {
  const trimmed = context?.trim()
  if (!trimmed) return SYSTEM_PROMPT
  return `${SYSTEM_PROMPT}\n\n## Operator context\n\n${trimmed}`
}

/**
 * The iterative tool-calling agent loop, built on the AI SDK. Sends the
 * conversation to the model, executes any requested SSH tools, feeds results
 * back, and repeats until the model produces a final answer.
 */
export class Agent {
  private readonly messages: ModelMessage[] = []
  private activeModel?: string
  private readonly systemPrompt: string

  constructor(
    private readonly ctx: ToolContext,
    private readonly config: AgentConfig = {},
    private readonly events: AgentEvents = {},
  ) {
    this.activeModel = config.model
    this.systemPrompt = composeSystemPrompt(config.context)
  }

  /** The model used for subsequent turns (undefined => provider default). */
  get model(): string | undefined {
    return this.activeModel
  }

  /** Change the model for subsequent turns (takes effect on the next send). */
  setModel(modelId: string): void {
    this.activeModel = modelId
  }

  /** Whether the selected provider is authenticated and ready. */
  async isReady(): Promise<boolean> {
    return getProvider(this.config.providerId).isReady()
  }

  /**
   * Run one user turn to completion (possibly many tool steps). Returns the
   * final assistant text. Honors human interruption via the turn controller.
   */
  async send(userInput: string): Promise<string> {
    const provider = getProvider(this.config.providerId)
    const model = await provider.getModel(this.activeModel)
    const tools = createSshTools(this.ctx)

    this.messages.push({ role: "user", content: userInput })
    this.ctx.turn.beginAgentTurn()

    try {
      const result = streamText({
        model,
        system: this.systemPrompt,
        tools,
        messages: this.messages,
        stopWhen: stepCountIs(this.config.maxSteps ?? 24),
        onStepFinish: (step) => {
          for (const call of step.toolCalls ?? []) {
            this.events.onToolCall?.(call.toolName, call.input)
          }
          for (const res of step.toolResults ?? []) {
            this.events.onToolResult?.(res.toolName, res.output)
          }
          if (step.text) this.events.onAssistant?.(step.text)
        },
      })

      // Drain the stream to completion (tool steps execute as it flows).
      await result.consumeStream()
      const response = await result.response
      this.messages.push(...response.messages)
      return await result.text
    } catch (err) {
      if (err instanceof AgentInterrupted) {
        const note = "[interrupted by human takeover]"
        this.messages.push({ role: "assistant", content: note })
        return note
      }
      throw err
    } finally {
      this.ctx.turn.endAgentTurn()
    }
  }
}
