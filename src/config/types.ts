/** Authentication method for an SSH connection. */
export type AuthMethod =
  | { kind: "key"; path: string; passphrase?: string }
  | { kind: "agent"; socket: string }
  | { kind: "password"; password: string }

/** A fully resolved connection target, ready to hand to the SSH layer. */
export interface ResolvedConnection {
  host: string
  port: number
  user: string
  auth: AuthMethod
}

/** A partial connection as produced by any single source (flags, file, ssh_config). */
export interface PartialConnection {
  host?: string
  port?: number
  user?: string
  identityFile?: string
  passphrase?: string
  password?: string
}

/** Where a resolved field came from, for diagnostics. */
export type SourceName = "flags" | "config" | "ssh_config" | "prompt" | "default"

export const DEFAULT_PORT = 22
