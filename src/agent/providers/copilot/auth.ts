import { homedir } from "node:os"
import { join } from "node:path"
import { mkdir } from "node:fs/promises"

/**
 * GitHub Copilot authentication, mirroring how OpenCode obtains access:
 *
 *  1. OAuth *device flow* against github.com to get a long-lived GitHub token.
 *  2. Exchange that token at api.github.com/copilot_internal/v2/token for a
 *     short-lived Copilot API token (used as the bearer for model requests).
 *
 * NOTE: the client id and the copilot_internal endpoint are undocumented /
 * reverse-engineered. They are not an official public API and may change.
 */

// The client id used by the GitHub Copilot editor integrations.
const CLIENT_ID = "Iv1.b507a08c87ecfe98"
const DEVICE_CODE_URL = "https://github.com/login/device/code"
const ACCESS_TOKEN_URL = "https://github.com/login/oauth/access_token"
const COPILOT_TOKEN_URL = "https://api.github.com/copilot_internal/v2/token"

const AUTH_FILE = join(
  process.env.XDG_CONFIG_HOME || join(homedir(), ".config"),
  "sshagent",
  "auth.json",
)

interface StoredAuth {
  githubToken: string
}

export interface DeviceCode {
  device_code: string
  user_code: string
  verification_uri: string
  expires_in: number
  interval: number
}

export interface CopilotToken {
  token: string
  /** Unix seconds at which the token expires. */
  expiresAt: number
}

/** Cached Copilot API token (in-memory) so we don't re-exchange every request. */
let cached: CopilotToken | undefined

const jsonHeaders = {
  Accept: "application/json",
  "Content-Type": "application/json",
  "User-Agent": "sshagent/0.1.0",
}

/** Step 1: request a device code the user enters at the verification URL. */
export async function requestDeviceCode(): Promise<DeviceCode> {
  const res = await fetch(DEVICE_CODE_URL, {
    method: "POST",
    headers: jsonHeaders,
    body: JSON.stringify({ client_id: CLIENT_ID, scope: "read:user" }),
  })
  if (!res.ok) throw new Error(`Device code request failed: ${res.status}`)
  return (await res.json()) as DeviceCode
}

/**
 * Step 2: poll until the user authorizes. Resolves with the GitHub OAuth token
 * and persists it. Rejects on expiry or denial.
 */
export async function pollForToken(device: DeviceCode): Promise<string> {
  const deadline = Date.now() + device.expires_in * 1000
  let interval = device.interval

  while (Date.now() < deadline) {
    await sleep(interval * 1000)
    const res = await fetch(ACCESS_TOKEN_URL, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({
        client_id: CLIENT_ID,
        device_code: device.device_code,
        grant_type: "urn:ietf:params:oauth:grant-type:device_code",
      }),
    })
    const data = (await res.json()) as {
      access_token?: string
      error?: string
      interval?: number
    }
    if (data.access_token) {
      await storeGithubToken(data.access_token)
      return data.access_token
    }
    if (data.error === "authorization_pending") continue
    if (data.error === "slow_down") {
      interval += 5
      continue
    }
    throw new Error(`Authorization failed: ${data.error ?? "unknown"}`)
  }
  throw new Error("Device authorization timed out")
}

/** Full interactive login: prints instructions via `onPrompt`, then waits. */
export async function login(
  onPrompt: (device: DeviceCode) => void,
): Promise<void> {
  const device = await requestDeviceCode()
  onPrompt(device)
  await pollForToken(device)
}

/** Whether a stored GitHub token exists (i.e. the user has logged in). */
export async function isLoggedIn(): Promise<boolean> {
  return (await readGithubToken()) !== undefined
}

/**
 * Return a valid Copilot API token, exchanging/refreshing as needed.
 * Throws a clear error if the user has not logged in.
 */
export async function getCopilotToken(): Promise<string> {
  const now = Math.floor(Date.now() / 1000)
  // Refresh a minute before actual expiry.
  if (cached && cached.expiresAt - 60 > now) return cached.token

  const githubToken = await readGithubToken()
  if (!githubToken) {
    throw new Error("Not authenticated with GitHub Copilot. Run login first.")
  }

  const res = await fetch(COPILOT_TOKEN_URL, {
    headers: {
      Authorization: `token ${githubToken}`,
      Accept: "application/json",
      "User-Agent": "sshagent/0.1.0",
    },
  })
  if (!res.ok) {
    throw new Error(`Failed to obtain Copilot token: ${res.status}`)
  }
  const data = (await res.json()) as { token: string; expires_at: number }
  cached = { token: data.token, expiresAt: data.expires_at }
  return cached.token
}

async function storeGithubToken(token: string): Promise<void> {
  await mkdir(join(AUTH_FILE, ".."), { recursive: true })
  const payload: StoredAuth = { githubToken: token }
  await Bun.write(AUTH_FILE, JSON.stringify(payload, null, 2))
}

async function readGithubToken(): Promise<string | undefined> {
  const file = Bun.file(AUTH_FILE)
  if (!(await file.exists())) return undefined
  try {
    const data = (await file.json()) as StoredAuth
    return data.githubToken
  } catch {
    return undefined
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}
