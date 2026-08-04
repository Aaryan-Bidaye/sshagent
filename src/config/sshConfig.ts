import { homedir } from "node:os"
import { join } from "node:path"
import type { PartialConnection } from "./types.ts"

/**
 * Minimal `~/.ssh/config` parser. Supports the directives we need:
 * Host (with simple glob patterns), HostName, User, Port, IdentityFile.
 *
 * This is deliberately small: it is a fallback source, not a full ssh_config
 * implementation. It resolves the first matching block's values.
 */
export async function parseSshConfig(
  alias: string,
  path = join(homedir(), ".ssh", "config"),
): Promise<PartialConnection | undefined> {
  const file = Bun.file(path)
  if (!(await file.exists())) return undefined

  const text = await file.text()
  const lines = text.split("\n")

  let matching = false
  const result: PartialConnection = {}
  let matchedAny = false

  for (const raw of lines) {
    const line = raw.trim()
    if (!line || line.startsWith("#")) continue

    const sep = line.search(/\s|=/)
    if (sep === -1) continue
    const keyword = line.slice(0, sep).toLowerCase()
    const value = line.slice(sep).replace(/^[\s=]+/, "").trim()

    if (keyword === "host") {
      // A new Host block. Determine whether it matches our alias.
      matching = value.split(/\s+/).some((pat) => matchesHostPattern(pat, alias))
      if (matching) matchedAny = true
      continue
    }

    if (!matching) continue

    switch (keyword) {
      case "hostname":
        result.host ??= value
        break
      case "user":
        result.user ??= value
        break
      case "port":
        result.port ??= Number(value) || undefined
        break
      case "identityfile":
        result.identityFile ??= expandHome(value)
        break
    }
  }

  if (!matchedAny) return undefined
  result.host ??= alias
  return result
}

function matchesHostPattern(pattern: string, alias: string): boolean {
  if (pattern === alias) return true
  if (pattern === "*") return true
  // Translate ssh glob (* and ?) into a RegExp.
  const re = new RegExp(
    "^" + pattern.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$",
  )
  return re.test(alias)
}

function expandHome(p: string): string {
  if (p === "~") return homedir()
  if (p.startsWith("~/")) return join(homedir(), p.slice(2))
  return p
}
