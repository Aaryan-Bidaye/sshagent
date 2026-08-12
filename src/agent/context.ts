import { homedir } from "node:os"
import { join, resolve } from "node:path"

/** A loaded operator-context file. */
export interface OperatorContext {
  path: string
  content: string
}

/** Default context file locations, in order of preference. */
function defaultContextPaths(cwd = process.cwd()): string[] {
  const xdg = process.env.XDG_CONFIG_HOME || join(homedir(), ".config")
  return [join(cwd, "SSHAGENT.md"), join(xdg, "sshagent", "SSHAGENT.md")]
}

function expandHome(p: string): string {
  if (p === "~") return homedir()
  if (p.startsWith("~/")) return join(homedir(), p.slice(2))
  return p
}

/**
 * Resolve and load the operator-context markdown file.
 *
 * Precedence (highest first): explicit path (CLI flag), config value, then the
 * default file locations. An explicitly requested file that does not exist is
 * an error; a missing default is simply "no context".
 *
 * @param explicit path from the `--context` flag (highest precedence)
 * @param configured path from the app config's `contextFile`
 */
export async function loadOperatorContext(
  explicit?: string,
  configured?: string,
  cwd = process.cwd(),
): Promise<OperatorContext | undefined> {
  // An explicitly requested file (flag or config) must exist.
  for (const requested of [explicit, configured]) {
    if (requested) {
      const path = resolve(cwd, expandHome(requested))
      const file = Bun.file(path)
      if (!(await file.exists())) {
        throw new Error(`Context file not found: ${path}`)
      }
      return { path, content: await file.text() }
    }
  }

  // Otherwise try the defaults silently.
  for (const path of defaultContextPaths(cwd)) {
    const file = Bun.file(path)
    if (await file.exists()) {
      return { path, content: await file.text() }
    }
  }

  return undefined
}
