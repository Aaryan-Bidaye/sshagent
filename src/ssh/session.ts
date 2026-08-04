import { EventEmitter } from "node:events"
import { Client, type ClientChannel } from "ssh2"
import type { ResolvedConnection } from "../config/types.ts"

export interface SessionSize {
  rows: number
  cols: number
}

export type DataListener = (chunk: Buffer) => void

/**
 * Identifies who is writing to the shared PTY, so the turn coordinator (and
 * logs) can distinguish agent-issued input from human keystrokes.
 */
export type Writer = "human" | "agent"

/**
 * A single interactive SSH shell session backed by one PTY channel.
 *
 * Both the human and the agent write through {@link write}, which serializes
 * writes so bytes from different writers are never interleaved mid-write
 * (see spec: ssh-session / "Shared concurrent input").
 */
export class SshSession {
  private readonly emitter = new EventEmitter()
  private client?: Client
  private channel?: ClientChannel
  private size: SessionSize = { rows: 24, cols: 80 }

  // Serialized write queue -> guarantees atomic writes per caller.
  private writeChain: Promise<void> = Promise.resolve()

  // Rolling backlog of received output, replayed to late subscribers so early
  // shell output (e.g. the initial screen paint) is never lost.
  private backlog: Buffer[] = []
  private backlogBytes = 0
  private readonly maxBacklog = 256 * 1024

  private constructor(private readonly conn: ResolvedConnection) {}

  /**
   * Connect and open a PTY-backed shell. Rejects (and tears down) on any
   * failure so no partially-open session is left behind.
   */
  static async connect(
    conn: ResolvedConnection,
    size?: SessionSize,
  ): Promise<SshSession> {
    const session = new SshSession(conn)
    if (size) session.size = size
    await session.open()
    return session
  }

  private async authConfig(): Promise<Record<string, unknown>> {
    const base = {
      host: this.conn.host,
      port: this.conn.port,
      username: this.conn.user,
    }
    switch (this.conn.auth.kind) {
      case "key": {
        // Read the private key ONLY from the resolved path, at connect time.
        const file = Bun.file(this.conn.auth.path)
        if (!(await file.exists())) {
          throw new Error(`Identity file not found: ${this.conn.auth.path}`)
        }
        return {
          ...base,
          privateKey: Buffer.from(await file.arrayBuffer()),
          passphrase: this.conn.auth.passphrase,
        }
      }
      case "password":
        return { ...base, password: this.conn.auth.password }
      case "agent":
        return { ...base, agent: this.conn.auth.socket }
    }
  }

  private async open(): Promise<void> {
    const config = await this.authConfig()
    const client = new Client()
    this.client = client

    await new Promise<void>((resolve, reject) => {
      const onError = (err: Error) => {
        this.teardown()
        reject(new Error(`SSH connection failed: ${err.message}`))
      }
      client.once("error", onError)
      client.once("ready", () => {
        client.removeListener("error", onError)
        client.shell(
          { term: "xterm-256color", rows: this.size.rows, cols: this.size.cols },
          (err, channel) => {
            if (err || !channel) {
              this.teardown()
              reject(new Error(`Failed to open shell: ${err?.message ?? "unknown"}`))
              return
            }
            this.channel = channel
            const onChunk = (data: Buffer) => {
              this.pushBacklog(data)
              this.emitter.emit("data", data)
            }
            channel.on("data", onChunk)
            channel.stderr?.on("data", onChunk)
            channel.once("close", () => {
              this.emitter.emit("close")
              this.teardown()
            })
            // Forward connection-level errors after ready too.
            client.on("error", (e: Error) => this.emitter.emit("error", e))
            resolve()
          },
        )
      })
      client.connect(config as never)
    })
  }

  /** Subscribe to streamed terminal output (stdout + stderr, incremental). */
  onData(listener: DataListener): () => void {
    // Replay backlog so subscribers attaching after connect see prior output.
    if (this.backlog.length > 0) {
      listener(Buffer.concat(this.backlog))
    }
    this.emitter.on("data", listener)
    return () => this.emitter.off("data", listener)
  }

  private pushBacklog(data: Buffer): void {
    this.backlog.push(data)
    this.backlogBytes += data.length
    while (this.backlogBytes > this.maxBacklog && this.backlog.length > 1) {
      const dropped = this.backlog.shift()!
      this.backlogBytes -= dropped.length
    }
  }

  onClose(listener: () => void): () => void {
    this.emitter.on("close", listener)
    return () => this.emitter.off("close", listener)
  }

  onError(listener: (err: Error) => void): () => void {
    this.emitter.on("error", listener)
    return () => this.emitter.off("error", listener)
  }

  /**
   * Write input to the shared PTY. Writes are serialized so a single call's
   * bytes are flushed atomically before the next writer's bytes begin.
   */
  write(data: string | Buffer, _writer: Writer = "human"): Promise<void> {
    const run = this.writeChain.then(
      () =>
        new Promise<void>((resolve, reject) => {
          if (!this.channel) return reject(new Error("Session is not open"))
          this.channel.write(data, (err?: Error | null) => (err ? reject(err) : resolve()))
        }),
    )
    // Keep the chain alive even if a write rejects.
    this.writeChain = run.catch(() => {})
    return run
  }

  /** Convenience: send a command followed by a newline. */
  run(command: string, writer: Writer = "agent"): Promise<void> {
    return this.write(command + "\n", writer)
  }

  /** Propagate terminal dimensions to the remote PTY. */
  resize(rows: number, cols: number): void {
    this.size = { rows, cols }
    this.channel?.setWindow(rows, cols, 0, 0)
  }

  get dimensions(): SessionSize {
    return this.size
  }

  get isOpen(): boolean {
    return this.channel !== undefined
  }

  /** Close the shell channel and the underlying connection. */
  close(): void {
    this.channel?.end()
    this.teardown()
  }

  private teardown(): void {
    try {
      this.channel?.removeAllListeners()
      this.channel = undefined
      this.client?.end()
    } catch {
      /* ignore */
    } finally {
      this.client = undefined
    }
  }
}
