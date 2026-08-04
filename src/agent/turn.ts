import { EventEmitter } from "node:events"

/**
 * Coordinates who currently controls the shared PTY so agent-issued input and
 * human input do not interleave destructively, and so the human can interrupt
 * an in-progress agent action (see spec: agent-loop / turn coordination).
 *
 * The model is intentionally simple: the agent "holds" the pane while running
 * a step; a human takeover raises an interrupt that the loop observes between
 * steps and that tool executions check before writing.
 */
export class TurnController {
  private readonly emitter = new EventEmitter()
  private holder: "human" | "agent" | null = null
  private interrupted = false

  /** True while the agent is actively holding the pane. */
  get agentActive(): boolean {
    return this.holder === "agent"
  }

  /** Agent begins a run of work. Clears any prior interrupt flag. */
  beginAgentTurn(): void {
    this.holder = "agent"
    this.interrupted = false
    this.emitter.emit("change", this.holder)
  }

  endAgentTurn(): void {
    if (this.holder === "agent") this.holder = null
    this.emitter.emit("change", this.holder)
  }

  /**
   * Human takes over. If the agent is active this raises an interrupt that the
   * loop and tools observe to stop cleanly.
   */
  humanTakeover(): void {
    if (this.holder === "agent") this.interrupted = true
    this.holder = "human"
    this.emitter.emit("interrupt")
    this.emitter.emit("change", this.holder)
  }

  humanRelease(): void {
    if (this.holder === "human") this.holder = null
    this.emitter.emit("change", this.holder)
  }

  /** Whether the current agent turn has been interrupted. */
  isInterrupted(): boolean {
    return this.interrupted
  }

  /** Throw if interrupted — call inside tools before writing to the PTY. */
  throwIfInterrupted(): void {
    if (this.interrupted) throw new AgentInterrupted()
  }

  onInterrupt(listener: () => void): () => void {
    this.emitter.on("interrupt", listener)
    return () => this.emitter.off("interrupt", listener)
  }

  onChange(listener: (holder: "human" | "agent" | null) => void): () => void {
    this.emitter.on("change", listener)
    return () => this.emitter.off("change", listener)
  }
}

export class AgentInterrupted extends Error {
  constructor() {
    super("Agent action interrupted by human takeover")
    this.name = "AgentInterrupted"
  }
}
