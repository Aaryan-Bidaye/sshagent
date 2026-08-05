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

  /** Timestamp (ms) of the most recent output chunk. */
  get lastData(): number {
    return this.lastDataAt
  }

  /**
   * Wait for a command's output to arrive and then settle.
   *
   * Naively "waiting for quiet" is wrong: if any idle time already passed since
   * the previous output, the terminal is already quiet and we'd return before
   * the command produces anything. So we:
   *   1. wait for NEW output (arriving after `afterTs`), for up to `graceMs`,
   *   2. then wait until output has been quiet for `quietMs`,
   *   3. bounded by `timeoutMs`.
   *
   * Commands that legitimately produce no output fall through after `graceMs`.
   */
  async settle(
    afterTs: number,
    { quietMs = 400, graceMs = 700, timeoutMs = 15_000 }: SettleOpts = {},
  ): Promise<void> {
    const start = Date.now()
    while (Date.now() - start < timeoutMs) {
      const sawNew = this.lastDataAt > afterTs
      const idle = Date.now() - this.lastDataAt
      const graceElapsed = Date.now() - start >= graceMs
      // Settle once we've seen new output that then went quiet, or the grace
      // period elapsed with no (further) output.
      if (sawNew && idle >= quietMs) return
      if (!sawNew && graceElapsed) return
      await new Promise((r) => setTimeout(r, 40))
    }
  }

  dispose(): void {
    this.unsubscribe()
  }
}

export interface SettleOpts {
  quietMs?: number
  graceMs?: number
  timeoutMs?: number
}
