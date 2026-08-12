import type { PartialConnection } from "./types.ts"

export interface CliArgs {
  connection: PartialConnection
  /** Positional target, e.g. `user@host` or an ssh_config host alias. */
  target?: string
  /** Selected model id (`--model`). */
  model?: string
  /** Selected provider id (`--provider`). */
  provider?: string
  /** Path to a markdown operator-context file (`--context`). */
  context?: string
  help: boolean
}

/**
 * Parse process argv into connection + model flags.
 *
 * Supported: --host, --user, --port, --key (identity file), --password,
 * --model, --provider, a positional `[user@]host` target, and -h/--help.
 */
export function parseCliArgs(argv: string[]): CliArgs {
  const connection: PartialConnection = {}
  let target: string | undefined
  let model: string | undefined
  let provider: string | undefined
  let context: string | undefined
  let help = false

  const take = (i: number): [string, number] => {
    const eq = argv[i].indexOf("=")
    if (eq !== -1) return [argv[i].slice(eq + 1), i]
    return [argv[i + 1] ?? "", i + 1]
  }

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    const name = arg.startsWith("--") ? arg.slice(2).split("=")[0] : arg
    switch (name) {
      case "host": {
        const [v, ni] = take(i); connection.host = v; i = ni; break
      }
      case "user":
      case "login": {
        const [v, ni] = take(i); connection.user = v; i = ni; break
      }
      case "port": {
        const [v, ni] = take(i); connection.port = Number(v) || undefined; i = ni; break
      }
      case "key":
      case "identity": {
        const [v, ni] = take(i); connection.identityFile = v; i = ni; break
      }
      case "password": {
        const [v, ni] = take(i); connection.password = v; i = ni; break
      }
      case "model": {
        const [v, ni] = take(i); model = v || undefined; i = ni; break
      }
      case "provider": {
        const [v, ni] = take(i); provider = v || undefined; i = ni; break
      }
      case "context": {
        const [v, ni] = take(i); context = v || undefined; i = ni; break
      }
      case "-h":
      case "help": {
        help = true; break
      }
      default: {
        if (!arg.startsWith("-") && !target) target = arg
      }
    }
  }

  // Split `user@host` positional target into fields (flags still win later).
  if (target) {
    const at = target.indexOf("@")
    if (at !== -1) {
      connection.user ??= target.slice(0, at)
      connection.host ??= target.slice(at + 1)
    } else {
      connection.host ??= target
    }
  }

  return { connection, target, model, provider, context, help }
}
