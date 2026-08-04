import { homedir } from "node:os"
import { parseCliArgs } from "./cli.ts"
import { connectionFromAppConfig, loadAppConfig } from "./file.ts"
import { parseSshConfig } from "./sshConfig.ts"
import { DEFAULT_PORT, type AuthMethod, type PartialConnection, type ResolvedConnection } from "./types.ts"

/** Callback the TUI supplies to fill in missing required fields interactively. */
export type PromptFn = (missing: MissingField[]) => Promise<Partial<PromptResult>>

export interface PromptResult {
  host: string
  user: string
  port: number
  identityFile: string
  password: string
}

export type MissingField = "host" | "user" | "auth"

export interface ResolveResult {
  connection?: ResolvedConnection
  missing: MissingField[]
}

/** Merge partials with left-to-right precedence (earlier wins). */
function merge(...parts: (PartialConnection | undefined)[]): PartialConnection {
  const out: PartialConnection = {}
  for (const p of parts) {
    if (!p) continue
    out.host ??= p.host
    out.user ??= p.user
    out.port ??= p.port
    out.identityFile ??= p.identityFile
    out.passphrase ??= p.passphrase
    out.password ??= p.password
  }
  return out
}

function toAuth(p: PartialConnection): AuthMethod | undefined {
  if (p.identityFile) return { kind: "key", path: p.identityFile, passphrase: p.passphrase }
  if (p.password) return { kind: "password", password: p.password }
  const sock = process.env.SSH_AUTH_SOCK
  if (sock) return { kind: "agent", socket: sock }
  return undefined
}

function missingFields(p: PartialConnection): MissingField[] {
  const missing: MissingField[] = []
  if (!p.host) missing.push("host")
  if (!p.user) missing.push("user")
  if (!toAuth(p)) missing.push("auth")
  return missing
}

/**
 * Resolve a connection using the precedence:
 *   CLI flags > app config > ~/.ssh/config > interactive prompt > defaults.
 *
 * `prompt` is only invoked for fields still missing after the file-based
 * sources are exhausted. If no prompt is supplied and fields remain missing,
 * the result reports them in `missing` and `connection` is undefined.
 */
export async function resolveConnection(
  argv: string[] = Bun.argv.slice(2),
  opts: { cwd?: string; prompt?: PromptFn } = {},
): Promise<ResolveResult> {
  const { connection: flags, target } = parseCliArgs(argv)

  const appConfig = await loadAppConfig(opts.cwd)
  const fromFile = connectionFromAppConfig(appConfig, target ?? flags.host)

  const alias = flags.host ?? fromFile?.host ?? target
  const fromSsh = alias ? await parseSshConfig(alias) : undefined

  let merged = merge(flags, fromFile, fromSsh)

  // Prompt only for what is still missing.
  let missing = missingFields(merged)
  if (missing.length > 0 && opts.prompt) {
    const answers = await opts.prompt(missing)
    merged = merge(
      merged,
      {
        host: answers.host,
        user: answers.user,
        port: answers.port,
        identityFile: answers.identityFile,
        password: answers.password,
      },
    )
    missing = missingFields(merged)
  }

  if (missing.length > 0) return { missing }

  const auth = toAuth(merged)!
  return {
    connection: {
      host: merged.host!,
      user: merged.user!,
      port: merged.port ?? DEFAULT_PORT,
      auth,
    },
    missing: [],
  }
}

/** Default identity file guess, used by callers that want a sensible prompt default. */
export function defaultIdentityFile(): string {
  return `${homedir()}/.ssh/id_ed25519`
}
