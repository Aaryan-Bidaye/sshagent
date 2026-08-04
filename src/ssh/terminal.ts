import { Terminal } from "@xterm/headless"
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

  constructor(session: SshSession, rows: number, cols: number) {
    this.term = new Terminal({ rows, cols, allowProposedApi: true, scrollback: 1000 })
    this.unsubscribe = session.onData((chunk) => {
      this.term.write(chunk)
      this.version++
    })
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

  /** Cursor position within the viewport (0-based). */
  cursor(): { x: number; y: number } {
    const buf = this.term.buffer.active
    return { x: buf.cursorX, y: buf.cursorY }
  }

  /** Full screen text (viewport joined), for the agent's ssh_read tool. */
  screenText(lastLines?: number): string {
    const lines = this.viewport()
    const trimmed = lines.map((l) => l.replace(/\s+$/, ""))
    const sliced = lastLines ? trimmed.slice(-lastLines) : trimmed
    return sliced.join("\n").replace(/\n+$/, "")
  }

  resize(rows: number, cols: number): void {
    if (rows === this.term.rows && cols === this.term.cols) return
    this.term.resize(cols, rows)
    this.version++
  }

  dispose(): void {
    this.unsubscribe()
    this.term.dispose()
  }
}
