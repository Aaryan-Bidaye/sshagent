import { homedir } from "node:os"
import { join } from "node:path"
import type { PartialConnection } from "./types.ts"

/**
 * Shape of the optional application config file. A single default connection
 * plus an optional named-hosts map. Kept intentionally small for v1.
 */
export interface AppConfig {
  connection?: PartialConnection
  hosts?: Record<string, PartialConnection>
  /** Preferred model provider, e.g. "anthropic". */
  provider?: string
  model?: string
  /** Path to a markdown operator-context file injected into the agent prompt. */
  contextFile?: string
}

/** Candidate config file locations, in order of preference. */
export function configPaths(cwd = process.cwd()): string[] {
  const xdg = process.env.XDG_CONFIG_HOME || join(homedir(), ".config")
  return [
    join(cwd, "sshagent.config.json"),
    join(xdg, "sshagent", "config.json"),
  ]
}

/** Load the first existing config file, or an empty config if none found. */
export async function loadAppConfig(cwd = process.cwd()): Promise<AppConfig> {
  for (const path of configPaths(cwd)) {
    const file = Bun.file(path)
    if (await file.exists()) {
      try {
        return (await file.json()) as AppConfig
      } catch (err) {
        throw new Error(`Failed to parse config file at ${path}: ${(err as Error).message}`)
      }
    }
  }
  return {}
}

/**
 * Pick the connection defined by the config file for a given target alias.
 * Falls back to the top-level `connection` default when no alias matches.
 */
export function connectionFromAppConfig(
  cfg: AppConfig,
  target?: string,
): PartialConnection | undefined {
  if (target && cfg.hosts?.[target]) return cfg.hosts[target]
  return cfg.connection
}
