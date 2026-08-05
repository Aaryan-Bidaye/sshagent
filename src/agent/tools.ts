import { tool } from "ai"
import { z } from "zod"
import type { SshSession } from "../ssh/session.ts"
import type { OutputBuffer } from "../ssh/buffer.ts"
import type { TerminalEmulator } from "../ssh/terminal.ts"
import type { TurnController } from "./turn.ts"

export interface ToolContext {
  session: SshSession
  buffer: OutputBuffer
  turn: TurnController
  /** Optional VT emulator; when present, ssh_read reports the rendered screen. */
  emulator?: TerminalEmulator
}

/**
 * Build the SSH tool set the model can call. Each tool is a thin wrapper over
 * the shared session, tagged as an "agent" writer and guarded by the turn
 * controller so a human takeover halts them cleanly.
 */
export function createSshTools(ctx: ToolContext) {
  const { session, buffer, turn, emulator } = ctx

  const ssh_run = tool({
    description:
      "Run a shell command in the shared SSH session (appends a newline) and " +
      "return the output produced. Use for normal, non-interactive commands.",
    inputSchema: z.object({
      command: z.string().describe("The command line to execute remotely."),
      quietMs: z
        .number()
        .optional()
        .describe("Idle window in ms used to detect the command finished (default 500)."),
    }),
    execute: async ({ command, quietMs }) => {
      turn.throwIfInterrupted()
      const mark = buffer.mark()
      const before = buffer.lastData
      // Flag the current prompt line as agent-typed before writing, so the SSH
      // pane colors exactly this command line (not human duplicates).
      await emulator?.flush()
      emulator?.markAgentLine()
      await session.run(command, "agent")
      await buffer.settle(before, { quietMs: quietMs ?? 400 })
      await emulator?.flush()
      turn.throwIfInterrupted()
      return { output: buffer.since(mark) }
    },
  })

  const ssh_type = tool({
    description:
      "Send raw keystrokes to the shared SSH session WITHOUT an implied newline. " +
      "Use for interactive prompts, control characters, or partial input " +
      "(e.g. 'q' to quit a pager, '\\u0003' for Ctrl-C).",
    inputSchema: z.object({
      input: z.string().describe("Raw bytes/keystrokes to send verbatim."),
      quietMs: z.number().optional().describe("Idle window in ms to wait for output (default 300)."),
    }),
    execute: async ({ input, quietMs }) => {
      turn.throwIfInterrupted()
      const mark = buffer.mark()
      const before = buffer.lastData
      await session.write(input, "agent")
      await buffer.settle(before, { quietMs: quietMs ?? 300, graceMs: 500 })
      await emulator?.flush()
      turn.throwIfInterrupted()
      return { output: buffer.since(mark) }
    },
  })

  const ssh_read = tool({
    description:
      "Read the current terminal output (ANSI-stripped). Use to inspect the " +
      "screen state without sending any input.",
    inputSchema: z.object({
      lastLines: z
        .number()
        .optional()
        .describe("If set, return only the last N lines of output."),
    }),
    execute: async ({ lastLines }) => {
      // Let any in-flight output arrive and the emulator finish parsing so we
      // never report a stale screen.
      await buffer.settle(buffer.lastData, { quietMs: 250, graceMs: 400 })
      await emulator?.flush()
      const screen = emulator ? emulator.screenText(lastLines) : buffer.snapshot(lastLines)
      return { screen }
    },
  })

  return { ssh_run, ssh_type, ssh_read }
}
