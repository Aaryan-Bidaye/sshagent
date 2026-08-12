import { SshSession } from "../ssh/session.ts"
import { OutputBuffer } from "../ssh/buffer.ts"
import { TerminalEmulator } from "../ssh/terminal.ts"
import { Agent } from "../agent/loop.ts"
import { TurnController } from "../agent/turn.ts"
import { getProvider } from "../agent/providers/index.ts"
import type { ModelInfo } from "../agent/providers/types.ts"
import { loadAppConfig } from "../config/file.ts"
import { parseCliArgs } from "../config/cli.ts"
import { loadOperatorContext } from "../agent/context.ts"
import { resolveConnection, type MissingField, type PromptFn } from "../config/resolve.ts"
import type { ResolvedConnection } from "../config/types.ts"

export type ChatRole = "user" | "assistant" | "tool" | "command"

export interface ChatEntry {
  role: ChatRole
  text: string
}

/** Reactive setters the TUI provides so the store can push updates into signals. */
export interface StoreSinks {
  setPhase: (p: Phase) => void
  setError: (msg: string) => void
  setSshText: (text: string) => void
  /** Report the terminal cursor position within the viewport. */
  setSshCursor: (pos: { x: number; y: number }) => void
  /** Per-visible-row flags marking lines where the agent typed the command. */
  setSshAgentRows: (flags: boolean[]) => void
  appendChat: (entry: ChatEntry) => void
  setConnection: (c: ResolvedConnection) => void
  setAgentBusy: (busy: boolean) => void
  /** Report the currently active model id. */
  setActiveModel: (id: string) => void
  /** Force the TUI to repaint (async terminal output does not auto-render). */
  requestRender: () => void
}

export type Phase = "resolving" | "prompt" | "connecting" | "ready" | "error"

/**
 * Owns the live session, buffer, turn controller, and agent, and bridges their
 * events into the TUI's reactive signals. One instance per app run.
 */
export class SessionStore {
  session?: SshSession
  buffer?: OutputBuffer
  emulator?: TerminalEmulator
  agent?: Agent
  readonly turn = new TurnController()

  private providerId?: string
  private cachedModels?: ModelInfo[]

  private promptResolve?: (v: Partial<Record<string, unknown>>) => void
  private pendingMissing: MissingField[] = []

  constructor(
    private readonly sinks: StoreSinks,
    private readonly size: { rows: number; cols: number },
  ) {}

  /** Fields the connect form should ask for, when in the "prompt" phase. */
  get missing(): MissingField[] {
    return this.pendingMissing
  }

  /** The prompt hook handed to the resolver; suspends until the form submits. */
  private prompt: PromptFn = (missing) => {
    this.pendingMissing = missing
    this.sinks.setPhase("prompt")
    return new Promise((resolve) => {
      this.promptResolve = (v) => resolve(v as never)
    })
  }

  /** Called by the connect form on submit to satisfy the pending prompt. */
  submitPrompt(values: { host?: string; user?: string; identityFile?: string; password?: string }): void {
    this.sinks.setPhase("connecting")
    this.promptResolve?.(values)
    this.promptResolve = undefined
  }

  /** Resolve connection (possibly prompting), then connect and start streaming. */
  async start(): Promise<void> {
    try {
      this.sinks.setPhase("resolving")
      const argv = Bun.argv.slice(2)
      const flags = parseCliArgs(argv)
      const result = await resolveConnection(argv, { prompt: this.prompt })
      if (!result.connection) {
        this.fail(`Missing connection parameters: ${result.missing.join(", ")}`)
        return
      }
      this.sinks.setConnection(result.connection)
      this.sinks.setPhase("connecting")

      // Resolve active model+provider: flag > config > provider default.
      const cfg = await loadAppConfig()
      this.providerId = flags.provider ?? cfg.provider
      const provider = getProvider(this.providerId)
      const activeModel = flags.model ?? cfg.model ?? provider.defaultModel
      // Validate against the provider's catalog (skip if not authenticated).
      if (await provider.isReady()) {
        if (!(await provider.isKnownModel(activeModel))) {
          this.fail(`Unknown model "${activeModel}" for provider "${provider.id}". Run \`sshagent models\` to list options.`)
          return
        }
      }

      const session = await SshSession.connect(result.connection, this.size)
      this.session = session
      this.buffer = new OutputBuffer(session)
      // Emulator repaints the SSH pane whenever the parsed screen changes.
      this.emulator = new TerminalEmulator(session, this.size.rows, this.size.cols, () => {
        const em = this.emulator!
        this.sinks.setSshText(em.bufferLines().join("\n"))
        this.sinks.setSshCursor(em.cursorAbsolute())
        this.sinks.setSshAgentRows(em.agentRowFlagsAbsolute())
        this.sinks.requestRender()
      })

      session.onClose(() => {
        this.sinks.setError("SSH session closed.")
        this.sinks.requestRender()
      })
      session.onError((err) => {
        this.sinks.setError(`SSH error: ${err.message}`)
        this.sinks.requestRender()
      })

      // Load optional operator context (flag > config > default files).
      const operatorContext = await loadOperatorContext(flags.context, cfg.contextFile)

      this.agent = new Agent(
        { session, buffer: this.buffer, emulator: this.emulator, turn: this.turn },
        { providerId: this.providerId, model: activeModel, context: operatorContext?.content },
        {
          onAssistant: (text) => text.trim() && this.sinks.appendChat({ role: "assistant", text }),
          onToolCall: (name, input) => {
            // Show the command the agent ran in the assistant color; other
            // tools stay in the generic tool color.
            if (name === "ssh_run") {
              const cmd = (input as { command?: string })?.command ?? compact(input)
              this.sinks.appendChat({ role: "command", text: `$ ${cmd}` })
            } else {
              this.sinks.appendChat({ role: "tool", text: `→ ${name}(${compact(input)})` })
            }
          },
          onToolResult: (name, output) =>
            this.sinks.appendChat({ role: "tool", text: `← ${name}: ${preview(output)}` }),
        },
      )
      this.sinks.setActiveModel(activeModel)
      if (operatorContext) {
        this.sinks.appendChat({ role: "tool", text: `loaded context: ${operatorContext.path}` })
      }

      this.sinks.setPhase("ready")
    } catch (err) {
      this.fail((err as Error).message)
    }
  }

  /** Send raw human keystrokes to the shared PTY (marks human takeover). */
  humanInput(data: string): void {
    if (!this.session) return
    if (this.turn.agentActive) this.turn.humanTakeover()
    void this.session.write(data, "human")
  }

  /** Models available from the active provider (cached after first fetch). */
  async availableModels(): Promise<ModelInfo[]> {
    if (this.cachedModels) return this.cachedModels
    this.cachedModels = await getProvider(this.providerId).listModels()
    return this.cachedModels
  }

  /** Switch the active model for subsequent agent turns (no reconnect). */
  setModel(id: string): void {
    this.agent?.setModel(id)
    this.sinks.setActiveModel(id)
  }

  /** Send a chat message to the agent. */
  async sendToAgent(text: string): Promise<void> {
    if (!this.agent) return
    this.sinks.appendChat({ role: "user", text })
    if (!(await this.agent.isReady())) {
      this.sinks.appendChat({
        role: "assistant",
        text: "Not authenticated with GitHub Copilot. Exit and run `sshagent login`.",
      })
      return
    }
    this.sinks.setAgentBusy(true)
    try {
      await this.agent.send(text)
    } catch (err) {
      this.sinks.appendChat({ role: "assistant", text: `[error] ${(err as Error).message}` })
    } finally {
      this.sinks.setAgentBusy(false)
    }
  }

  resize(rows: number, cols: number): void {
    this.emulator?.resize(rows, cols)
    this.session?.resize(rows, cols)
  }

  /** Signal the agent to stop its current action (human interrupt). */
  interruptAgent(): void {
    if (this.turn.agentActive) this.turn.humanTakeover()
  }

  /** Tear down the current session and start a fresh connection. */
  async reconnect(): Promise<void> {
    this.emulator?.dispose()
    this.buffer?.dispose()
    this.session?.close()
    this.emulator = undefined
    this.buffer = undefined
    this.session = undefined
    this.agent = undefined
    this.sinks.setSshText("")
    await this.start()
  }

  dispose(): void {
    this.emulator?.dispose()
    this.buffer?.dispose()
    this.session?.close()
  }

  private fail(msg: string): void {
    this.sinks.setError(msg)
    this.sinks.setPhase("error")
  }
}

function compact(v: unknown): string {
  try {
    const s = JSON.stringify(v)
    return s.length > 60 ? s.slice(0, 57) + "..." : s
  } catch {
    return String(v)
  }
}

function preview(v: unknown): string {
  const s = typeof v === "string" ? v : compact(v)
  const oneLine = s.replace(/\s+/g, " ").trim()
  return oneLine.length > 80 ? oneLine.slice(0, 77) + "..." : oneLine
}
