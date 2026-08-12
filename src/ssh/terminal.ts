import { Terminal, type IMarker } from "@xterm/headless"
import type { SshSession } from "./session.ts"

/**
 * Full VT emulation of the remote terminal using @xterm/headless.
 *
 * Raw session output (with escape sequences) is fed into an off-screen xterm
 * terminal that maintains a real screen buffer, so full-screen programs (vim,
 * htop, less) render correctly. The TUI paints {@link viewport} into the SSH
 * pane each frame, updating in place rather than scrolling (see spec:
 * tui-shell / "Full-screen program rendered").
 */
export class TerminalEmulator {
  private readonly term: Terminal
  private readonly unsubscribe: () => void
  private version = 0
  private pending = 0
  private flushWaiters: (() => void)[] = []
  // Markers tracking the lines where the agent typed a command. Markers follow
  // their line across scrolling, scrollback trimming, and resize/reflow, and
  // dispose themselves when the line is evicted — unlike raw row indices.
  private agentMarkers: IMarker[] = []

  constructor(session: SshSession, rows: number, cols: number, onUpdate?: () => void) {
    this.term = new Terminal({ rows, cols, allowProposedApi: true, scrollback: 1000 })
    this.unsubscribe = session.onData((chunk) => {
      // xterm parses writes asynchronously; only mark updated (and notify the
      // UI) once parsing completes so viewport()/screenText() are current.
      this.pending++
      this.term.write(chunk, () => {
        this.pending--
        this.version++
        if (this.pending === 0) {
          const waiters = this.flushWaiters
          this.flushWaiters = []
          for (const w of waiters) w()
        }
        onUpdate?.()
      })
    })
  }

  /** Resolve once all queued writes have been parsed into the screen buffer. */
  flush(): Promise<void> {
    if (this.pending === 0) return Promise.resolve()
    return new Promise((resolve) => this.flushWaiters.push(resolve))
  }

  /** Monotonic counter that changes whenever the screen updates. */
  get revision(): number {
    return this.version
  }

  get rows(): number {
    return this.term.rows
  }

  get cols(): number {
    return this.term.cols
  }

  /** Visible viewport as an array of plain-text lines (length === rows). */
  viewport(): string[] {
    const buf = this.term.buffer.active
    const base = buf.baseY
    const lines: string[] = []
    for (let i = 0; i < this.term.rows; i++) {
      const line = buf.getLine(base + i)
      lines.push(line ? line.translateToString(true) : "")
    }
    return lines
  }

  /** Whether the terminal is on the alternate screen (full-screen program). */
  get isAltScreen(): boolean {
    return this.term.buffer.active.type === "alternate"
  }

  /**
   * The full buffer (scrollback + screen) as plain-text lines. On the alternate
   * screen there is no scrollback, so this is just the visible screen.
   */
  bufferLines(): string[] {
    const buf = this.term.buffer.active
    const total = buf.length // scrollback + rows
    const lines: string[] = []
    for (let i = 0; i < total; i++) {
      const line = buf.getLine(i)
      lines.push(line ? line.translateToString(true) : "")
    }
    return lines
  }

  /** Cursor position as an absolute buffer row (y = baseY + cursorY). */
  cursorAbsolute(): { x: number; y: number } {
    const buf = this.term.buffer.active
    return { x: buf.cursorX, y: buf.baseY + buf.cursorY }
  }

  /** Cursor position within the viewport (0-based). */
  cursor(): { x: number; y: number } {
    const buf = this.term.buffer.active
    return { x: buf.cursorX, y: buf.cursorY }
  }

  /**
   * Mark the current cursor line as one where the agent is typing a command,
   * so the SSH pane can color exactly that line (not human-typed duplicates).
   * Call this immediately before the agent writes the command.
   */
  markAgentLine(): void {
    // A marker at the cursor's current line tracks that content across scroll,
    // trim, and reflow, and disposes itself when the line is evicted.
    const marker = this.term.registerMarker(0)
    if (marker) this.agentMarkers.push(marker)
    // Drop disposed markers so the list stays bounded.
    this.agentMarkers = this.agentMarkers.filter((m) => !m.isDisposed)
  }

  /** Current set of absolute buffer rows the agent typed on (from live markers). */
  private agentLineSet(): Set<number> {
    const set = new Set<number>()
    for (const m of this.agentMarkers) {
      if (!m.isDisposed && m.line >= 0) set.add(m.line)
    }
    return set
  }

  /** Per-visible-row flags: true where the agent typed the command. */
  agentRowFlags(): boolean[] {
    const set = this.agentLineSet()
    const base = this.term.buffer.active.baseY
    const flags: boolean[] = []
    for (let i = 0; i < this.term.rows; i++) flags.push(set.has(base + i))
    return flags
  }

  /** Per-buffer-line flags (absolute), aligned with {@link bufferLines}. */
  agentRowFlagsAbsolute(): boolean[] {
    // Markers only apply to the normal buffer; on the alt screen there is no
    // agent-command highlighting.
    if (this.isAltScreen) return new Array(this.term.buffer.active.length).fill(false)
    const set = this.agentLineSet()
    const total = this.term.buffer.active.length
    const flags: boolean[] = []
    for (let i = 0; i < total; i++) flags.push(set.has(i))
    return flags
  }

  /** Full screen text (viewport joined), for the agent's ssh_read tool. */
  screenText(lastLines?: number): string {
    const trimmed = this.viewport().map((l) => l.replace(/\s+$/, ""))
    // Drop trailing blank rows so `lastLines` counts real content, not the
    // empty bottom of the screen buffer.
    let end = trimmed.length
    while (end > 0 && trimmed[end - 1] === "") end--
    const content = trimmed.slice(0, end)
    const sliced = lastLines ? content.slice(-lastLines) : content
    return sliced.join("\n")
  }

  resize(rows: number, cols: number): void {
    if (rows === this.term.rows && cols === this.term.cols) return
    this.term.resize(cols, rows)
    this.version++
  }

  dispose(): void {
    this.unsubscribe()
    for (const m of this.agentMarkers) if (!m.isDisposed) m.dispose()
    this.agentMarkers = []
    this.term.dispose()
  }
}
