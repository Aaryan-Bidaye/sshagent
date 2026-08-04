import type { SshSession } from "./session.ts"

/** Strip common ANSI escape / control sequences for readable text snapshots. */
function stripAnsi(input: string): string {
  // CSI sequences, OSC sequences, and lone escape chars.
  return input
    // eslint-disable-next-line no-control-regex
    .replace(/\u001b\][^\u0007]*(?:\u0007|\u001b\\)/g, "")
    // eslint-disable-next-line no-control-regex
    .replace(/\u001b[@-Z\\-_]|\u001b\[[0-?]*[ -/]*[@-~]/g, "")
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
}

/**
 * A rolling capture of raw terminal output from an {@link SshSession}.
 *
 * Before full VT emulation (Phase 5) this gives the agent a text view of what
 * has scrolled by, and lets tools wait for output to settle after a command.
 */
export class OutputBuffer {
  private raw = ""
  private readonly maxChars: number
  private lastDataAt = 0
  private readonly unsubscribe: () => void

  constructor(session: SshSession, maxChars = 200_000) {
    this.maxChars = maxChars
    this.unsubscribe = session.onData((chunk) => this.append(chunk))
  }

  private append(chunk: Buffer): void {
    this.raw += chunk.toString("utf8")
    if (this.raw.length > this.maxChars) {
      this.raw = this.raw.slice(this.raw.length - this.maxChars)
    }
    this.lastDataAt = Date.now()
  }

  /** Raw captured bytes as a string (includes escape sequences). */
  rawText(): string {
    return this.raw
  }

  /** Human/agent-readable snapshot with ANSI sequences stripped. */
  snapshot(lastLines?: number): string {
    const clean = stripAnsi(this.raw)
    if (!lastLines) return clean
    return clean.split("\n").slice(-lastLines).join("\n")
  }

  /** Current length marker, so callers can diff output produced since a point. */
  mark(): number {
    return this.raw.length
  }

  /** Text captured since a previous {@link mark}, ANSI-stripped. */
  since(mark: number): string {
    return stripAnsi(this.raw.slice(Math.max(0, mark)))
  }

  /**
   * Resolve once no new output has arrived for `quietMs`, or after `timeoutMs`.
   * Used to approximate "command finished" without a real prompt detector.
   */
  async waitForQuiet(quietMs = 400, timeoutMs = 10_000): Promise<void> {
    const start = Date.now()
    // Ensure at least one quiet-window check even if no data ever comes.
    if (this.lastDataAt === 0) this.lastDataAt = start
    while (Date.now() - start < timeoutMs) {
      const idle = Date.now() - this.lastDataAt
      if (idle >= quietMs) return
      await new Promise((r) => setTimeout(r, Math.min(quietMs - idle, quietMs)))
    }
  }

  dispose(): void {
    this.unsubscribe()
  }
}
