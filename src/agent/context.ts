import { homedir } from "node:os"
import { join, resolve, dirname } from "node:path"
import { mkdir } from "node:fs/promises"
import { CONTEXT_TEMPLATE } from "./contextTemplate.ts"

/** A loaded operator-context file. */
export interface OperatorContext {
  path: string
  content: string
}

/** The machine-wide default context path. */
export function globalContextPath(): string {
  const xdg = process.env.XDG_CONFIG_HOME || join(homedir(), ".config")
  return join(xdg, "sshagent", "SSHAGENT.md")
}

/**
 * On first run, seed the machine-wide default context file from the embedded
 * starter template if it does not already exist. Never overwrites. Returns the
 * path when a file was written, otherwise undefined.
 */
export async function ensureSeedContext(): Promise<string | undefined> {
  const path = globalContextPath()
  if (await Bun.file(path).exists()) return undefined
  await mkdir(dirname(path), { recursive: true })
  await Bun.write(path, CONTEXT_TEMPLATE)
  return path
}

/** Default context file locations, in order of preference. */
function defaultContextPaths(cwd = process.cwd()): string[] {
  return [join(cwd, "SSHAGENT.md"), globalContextPath()]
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
